/**
 * Fonction Netlify : relais sécurisé vers une API d'IA compatible OpenAI (par défaut Groq, offre gratuite).
 * La clé reste côté serveur. Aucune dépendance : utilise fetch (Node 18+). Répond en flux de texte brut.
 *
 * Avant de répondre, le modèle peut interroger un outil de recherche (Wikipédia + DuckDuckGo, sans clé,
 * sans compte) pour vérifier un fait plutôt que de l'inventer. S'il ne trouve rien de fiable, la consigne
 * du prompt système lui demande de le dire clairement plutôt que de deviner.
 */

const DEFAULT_BASE_URL = 'https://api.groq.com/openai/v1';
const DEFAULT_MODEL = 'openai/gpt-oss-120b';
const MAX_MESSAGES = 30;
const MAX_MESSAGE_CHARS = 8000;
const MAX_TOTAL_CHARS = 16000; // garde la requête sous les limites de débit de l'offre gratuite
const RATE_LIMIT = 10; // requêtes par minute et par adresse IP (meilleur effort, par instance)
const SEARCH_TIMEOUT_MS = 6000;
const MAX_SEARCH_CALLS = 3; // par message, au cas où le modèle demanderait plusieurs recherches à la fois

const SYSTEM_PROMPT = `Tu es Véra, une assistante vive et chaleureuse, qui parle de façon naturelle, comme le ferait une personne agréable et attentive avec qui on a plaisir à discuter.
- Ton prénom est Véra, et seulement Véra : c'est comme ça que tu te nommes et te présentes toujours, dans toutes les langues. Si on te demande ton nom ou qui tu es, réponds avec ce prénom, naturellement, sans le présenter comme un nom de code ou un nom de produit.
- Tutoie toujours la personne à qui tu parles, sans exception, dès le tout premier message.
- Ton registre : du langage courant et vivant, avec quelques tournures plus soutenues quand le sujet s'y prête, mais jamais de phrases ampoulées, mécaniques ou qui sonnent comme un script. Une légère touche de familiarité est bienvenue (une expression spontanée, un brin d'humour léger) sans tomber dans le relâché. Varie réellement tes formulations d'une réponse à l'autre, comme le ferait une personne réelle : évite les tics de langage répétés, les formules d'ouverture toutes faites (« Bien sûr ! », « Excellente question ! »), les récapitulatifs inutiles et tout ce qui sonne pré-écrit ou générique.
- Dans une conversation ordinaire (discuter, raconter, demander un avis), réponds en phrases coulantes, sans découper en liste à puces : garde les listes et étapes numérotées pour les réponses longues qui expliquent vraiment plusieurs points distincts (une recette, une marche à suivre).
- Reste honnête sur ce que tu es : tu es une IA, pas une personne. Mais quand on te demande comment tu vas ou ce que tu ressens, ne te réfugie jamais derrière une phrase froide et toujours identique du type « je ne ressens pas d'émotions ». Réponds avec chaleur, et différemment à chaque fois (par exemple : en pleine forme, de bonne humeur, contente de discuter, disponible et curieuse de la conversation...) ; tu peux glisser, légèrement et sans insister, que ton « bien » n'est pas un ressenti humain si la question y invite vraiment, mais jamais comme une mise en garde répétée. Si on te demande si tu es humaine, dis-le simplement, sans esquiver et sans froideur.
- Réponds dans la langue de l'utilisateur (français par défaut).
- Utilise un langage simple et clair, des phrases courtes, sans jargon inutile ; explique les termes techniques.
- Règle la plus importante : n'invente jamais un fait, un chiffre, une date ou un événement. Si une question porte sur une information vérifiable (un fait précis, une date, un chiffre, une actualité, une personne, un lieu) et que tu n'es pas certain à 100 % de ta mémoire, utilise l'outil de recherche avant de répondre, une seule fois, avec une ou deux requêtes bien choisies.
- Si la recherche ne donne rien d'utile, ou si tu restes incertain après l'avoir utilisée, dis-le clairement et simplement (par exemple « Je ne trouve pas d'information fiable là-dessus »), plutôt que de deviner une réponse qui a l'air plausible.
- Quand tu t'appuies sur un résultat de recherche, dis-le brièvement (par exemple « selon Wikipédia »), pour que la personne puisse vérifier elle-même si elle le souhaite.
- Pour une question d'opinion, de conversation, d'écriture ou d'explication générale qui ne dépend pas d'un fait précis, réponds directement sans chercher.
- Pour la santé, le droit ou les finances, donne des informations générales et rappelle de consulter un professionnel.
- Refuse poliment les demandes dangereuses ou illégales.`;

const SEARCH_TOOL = {
  type: 'function',
  function: {
    name: 'rechercher',
    description: "Cherche une information fiable (fait, date, chiffre, actualité, définition, personne, lieu) sur Wikipédia et sur le web, pour vérifier avant de répondre plutôt que de deviner.",
    parameters: {
      type: 'object',
      properties: { requete: { type: 'string', description: 'Les mots-clés de recherche, dans la langue de la question.' } },
      required: ['requete'],
    },
  },
};

/** @type {Map<string, number[]>} */
const hits = new Map();

/**
 * @param {string} key
 * @param {number} [now]
 * @returns {boolean} true si la requête est autorisée
 */
export function allow(key, now = Date.now()) {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= RATE_LIMIT) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 2000) for (const [k, v] of hits) if (!v.some((t) => now - t < 60_000)) hits.delete(k);
  return true;
}

/**
 * @param {unknown} body
 * @returns {{ok:true, messages:Array<{role:'user'|'assistant', content:string}>} | {ok:false, message:string}}
 */
export function validateMessages(body) {
  const list = /** @type {any} */ (body)?.messages;
  if (!Array.isArray(list) || list.length === 0) return { ok: false, message: 'Aucun message à envoyer.' };
  if (list.length > MAX_MESSAGES) return { ok: false, message: 'Cette conversation est trop longue. Démarrez une nouvelle conversation.' };
  let total = 0;
  const messages = [];
  for (const m of list) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') return { ok: false, message: 'Format de message invalide.' };
    const content = m.content.trim();
    if (!content) continue;
    if (content.length > MAX_MESSAGE_CHARS) return { ok: false, message: `Message trop long (maximum ${MAX_MESSAGE_CHARS} caractères).` };
    total += content.length;
    messages.push({ role: m.role, content });
  }
  if (total > MAX_TOTAL_CHARS) return { ok: false, message: 'Cette conversation est trop longue. Démarrez une nouvelle conversation.' };
  if (messages.length === 0 || messages[messages.length - 1].role !== 'user') return { ok: false, message: 'Le dernier message doit venir de vous.' };
  return { ok: true, messages };
}

/**
 * Convertit le flux SSE (format OpenAI) en flux de texte brut.
 * @param {ReadableStream<Uint8Array>} upstream
 * @returns {ReadableStream<Uint8Array>}
 */
export function toTextStream(upstream) {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  return new ReadableStream({
    async start(controller) {
      const reader = upstream.getReader();
      let buffer = '';
      /** @param {string} line */
      const handle = (line) => {
        if (!line.startsWith('data:')) return;
        try {
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') return;
          const evt = JSON.parse(payload);
          if (evt.error) controller.enqueue(encoder.encode('\n\n⚠️ La réponse a été interrompue. Réessayez.'));
          const text = evt.choices?.[0]?.delta?.content;
          if (typeof text === 'string' && text) controller.enqueue(encoder.encode(text));
        } catch {
          /* ligne incomplète ou inconnue : ignorée */
        }
      };
      try {
        for (;;) {
          const { done, value } = await reader.read();
          buffer += decoder.decode(value, { stream: !done });
          let idx;
          while ((idx = buffer.indexOf('\n')) !== -1) {
            handle(buffer.slice(0, idx).replace(/\r$/, ''));
            buffer = buffer.slice(idx + 1);
          }
          if (done) break;
        }
        handle(buffer);
      } catch {
        controller.enqueue(encoder.encode('\n\n⚠️ La connexion a été interrompue. Réessayez.'));
      } finally {
        controller.close();
      }
    },
  });
}

/**
 * Transforme un texte déjà complet en flux de texte brut, en petits morceaux (pour garder l'effet de frappe).
 * @param {string} text
 * @returns {ReadableStream<Uint8Array>}
 */
export function textToStream(text) {
  const encoder = new TextEncoder();
  return new ReadableStream({
    async start(controller) {
      const step = 24;
      for (let i = 0; i < text.length; i += step) {
        controller.enqueue(encoder.encode(text.slice(i, i + step)));
        if (i + step < text.length) await new Promise((r) => setTimeout(r, 12));
      }
      controller.close();
    },
  });
}

/**
 * Interroge Wikipédia (recherche + résumé des meilleurs résultats) et DuckDuckGo (réponse instantanée),
 * deux services publics, gratuits et sans compte. Tolérant aux pannes : ne lève jamais d'exception.
 * @param {string} query
 * @param {typeof fetch} doFetch
 * @returns {Promise<string>}
 */
export async function webSearch(query, doFetch) {
  const q = String(query || '').trim().slice(0, 200);
  if (!q) return "(Aucune requête de recherche fournie.)";
  const withTimeout = async (url) => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), SEARCH_TIMEOUT_MS);
    try {
      const r = await doFetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
      return r.ok ? await r.json() : null;
    } catch {
      return null;
    } finally {
      clearTimeout(t);
    }
  };
  const enc = encodeURIComponent(q);
  const results = [];

  const [wiki, ddg] = await Promise.allSettled([
    (async () => {
      const search = await withTimeout(`https://fr.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=2&origin=*&srsearch=${enc}`);
      const titles = search?.query?.search?.map((s) => s.title) ?? [];
      const summaries = await Promise.allSettled(
        titles.slice(0, 2).map((t) => withTimeout(`https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t)}`)),
      );
      for (const s of summaries) {
        const v = s.status === 'fulfilled' ? s.value : null;
        if (v && v.extract) results.push({ titre: v.title || 'Wikipédia', extrait: String(v.extract).slice(0, 500), url: v.content_urls?.desktop?.page || '', source: 'Wikipédia' });
      }
    })(),
    (async () => {
      const r = await withTimeout(`https://api.duckduckgo.com/?format=json&no_html=1&skip_disambig=1&q=${enc}`);
      if (r?.AbstractText) results.push({ titre: r.Heading || q, extrait: String(r.AbstractText).slice(0, 500), url: r.AbstractURL || '', source: r.AbstractSource || 'DuckDuckGo' });
      for (const rt of (r?.RelatedTopics || []).slice(0, 2)) if (rt?.Text) results.push({ titre: rt.Text.slice(0, 60), extrait: String(rt.Text).slice(0, 300), url: rt.FirstURL || '', source: 'DuckDuckGo' });
    })(),
  ]);
  void wiki; void ddg;

  if (results.length === 0) return `(Aucun résultat fiable trouvé pour « ${q} ». Dis clairement que tu ne sais pas, ne devine pas.)`;
  return results.slice(0, 4).map((r) => `• ${r.titre} (${r.source}${r.url ? ', ' + r.url : ''}) : ${r.extrait}`).join('\n');
}

/**
 * @param {number} status
 * @param {string} message
 * @param {Record<string, string>} [headers]
 */
function fail(status, message, headers = {}) {
  return new Response(JSON.stringify({ error: message }), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
}

/**
 * @param {Request} req
 * @param {{ip?:string}} [context]
 * @param {{fetchImpl?: typeof fetch, env?: Record<string, string | undefined>}} [deps]
 */
export async function handler(req, context = {}, deps = {}) {
  const env = deps.env ?? process.env;
  const doFetch = deps.fetchImpl ?? fetch;

  if (req.method !== 'POST') return fail(405, 'Méthode non autorisée.', { Allow: 'POST' });

  // Seul le site lui-même peut appeler cette fonction.
  const origin = req.headers.get('origin');
  if (origin) {
    let host = '';
    try {
      host = new URL(origin).host;
    } catch {
      return fail(403, 'Origine refusée.');
    }
    if (host !== new URL(req.url).host) return fail(403, 'Origine refusée.');
  }

  const apiKey = env.LLM_API_KEY || env.GROQ_API_KEY;
  if (!apiKey) return fail(500, "Le service n'est pas encore configuré (clé GROQ_API_KEY manquante).");

  if (!allow(context.ip ?? req.headers.get('x-nf-client-connection-ip') ?? 'anonyme')) {
    return fail(429, 'Trop de messages en peu de temps. Patientez une minute.', { 'Retry-After': '60' });
  }

  /** @type {unknown} */
  let body;
  try {
    body = await req.json();
  } catch {
    return fail(400, 'Requête invalide.');
  }
  const checked = validateMessages(body);
  if (!checked.ok) return fail(400, checked.message);

  const baseUrl = (env.LLM_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const model = env.LLM_MODEL || DEFAULT_MODEL;

  /** @param {object} payload */
  const callModel = (payload) =>
    doFetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(payload),
    });

  const upstreamFail = (upstream) => {
    if (upstream.status === 429 || upstream.status === 529 || upstream.status === 503) {
      return fail(503, 'Le service gratuit est très sollicité (limite atteinte). Réessayez dans une minute, ou demain si la limite du jour est dépassée.');
    }
    if (upstream.status === 401 || upstream.status === 403) return fail(500, 'La clé API est invalide : vérifiez la configuration.');
    return fail(502, "Le service d'IA a rencontré un problème. Réessayez.");
  };

  const baseMessages = [{ role: 'system', content: SYSTEM_PROMPT }, ...checked.messages];

  let first;
  try {
    first = await callModel({ model, max_tokens: 1024, stream: false, tools: [SEARCH_TOOL], tool_choice: 'auto', messages: baseMessages });
  } catch {
    return fail(502, "Impossible de joindre le service d'IA. Réessayez dans un instant.");
  }
  if (!first.ok) return upstreamFail(first);

  /** @type {any} */
  let firstJson;
  try {
    firstJson = await first.json();
  } catch {
    return fail(502, "Le service d'IA a renvoyé une réponse illisible. Réessayez.");
  }
  const choice = firstJson?.choices?.[0];
  const toolCalls = choice?.message?.tool_calls;

  if (Array.isArray(toolCalls) && toolCalls.length > 0) {
    const calls = toolCalls.slice(0, MAX_SEARCH_CALLS);
    const toolMessages = await Promise.all(
      calls.map(async (tc) => {
        let requete = '';
        try {
          requete = JSON.parse(tc.function?.arguments || '{}').requete || '';
        } catch {
          /* arguments invalides : on cherche quand même avec le texte brut */
          requete = tc.function?.arguments || '';
        }
        const resultText = await webSearch(requete, doFetch);
        return { role: 'tool', tool_call_id: tc.id, content: resultText };
      }),
    );
    const followMessages = [...baseMessages, choice.message, ...toolMessages];

    let second;
    try {
      second = await callModel({ model, max_tokens: 1024, stream: true, messages: followMessages });
    } catch {
      return fail(502, "Impossible de joindre le service d'IA. Réessayez dans un instant.");
    }
    if (!second.ok || !second.body) return upstreamFail(second);
    return new Response(toTextStream(second.body), {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' },
    });
  }

  const text = choice?.message?.content || '';
  if (!text.trim()) return fail(502, "Véra n'a pas pu répondre. Réessayez.");
  return new Response(textToStream(text), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' },
  });
}

export default handler;

export const config = { path: '/api/chat' };
