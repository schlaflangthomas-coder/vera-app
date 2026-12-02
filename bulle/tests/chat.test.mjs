import assert from 'node:assert/strict';
const { handler, validateMessages, toTextStream, textToStream, webSearch, allow } = await import('../netlify/functions/chat.mjs');

const enc = new TextEncoder();
const sse = (...events) => new Response(new ReadableStream({ start(c) { events.forEach((e) => c.enqueue(enc.encode(typeof e === 'string' ? e : `data: ${JSON.stringify(e)}\n\n`))); c.close(); } }));
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const delta = (text) => ({ choices: [{ delta: { content: text } }] });
const req = (body, headers = {}) => new Request('https://site.netlify.app/api/chat', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
const env = { GROQ_API_KEY: 'k' };

// validation
assert.equal(validateMessages({}).ok, false);
assert.equal(validateMessages({ messages: [{ role: 'assistant', content: 'a' }] }).ok, false);
assert.equal(validateMessages({ messages: [{ role: 'system', content: 'a' }] }).ok, false);
assert.equal(validateMessages({ messages: [{ role: 'user', content: 'x'.repeat(9000) }] }).ok, false);
assert.equal(validateMessages({ messages: [{ role: 'user', content: ' salut ' }] }).messages[0].content, 'salut');

// textToStream : morceaux concaténés = texte d'origine
assert.equal(await new Response(textToStream('Bonjour, ceci est un test un peu long.')).text(), 'Bonjour, ceci est un test un peu long.');
assert.equal(await new Response(textToStream('')).text(), '');

// ─── Sans recherche : le modèle répond directement (premier appel, stream:false) ───
let calls = [];
let fetchImpl = async (url, init) => { calls.push({ url, body: JSON.parse(init.body) }); assert.match(url, /groq\.com\/openai\/v1\/chat\/completions$/); assert.equal(init.headers.authorization, 'Bearer k'); return json({ choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: 'Bonjour !' } }] }); };
let r = await handler(req({ messages: [{ role: 'user', content: 'Salut' }] }), { ip: '1.1.1.1' }, { fetchImpl, env });
assert.equal(r.status, 200);
assert.equal(await r.text(), 'Bonjour !');
assert.equal(calls.length, 1);
assert.equal(calls[0].body.stream, false);
assert.equal(calls[0].body.tool_choice, 'auto');
assert.equal(calls[0].body.messages[0].role, 'system');
assert.equal(calls[0].body.model, 'llama-3.3-70b-versatile');

// ─── Avec recherche : le modèle demande l'outil, puis répond en flux ───
calls = [];
const toolCallMsg = { role: 'assistant', content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'rechercher', arguments: JSON.stringify({ requete: 'tour Eiffel hauteur' }) } }] };
fetchImpl = async (url, init) => {
  if (/wikipedia\.org\/w\/api\.php/.test(url)) return json({ query: { search: [{ title: 'Tour Eiffel' }] } });
  if (/wikipedia\.org\/api\/rest_v1\/page\/summary/.test(url)) return json({ title: 'Tour Eiffel', extract: 'La tour Eiffel mesure 330 mètres.', content_urls: { desktop: { page: 'https://fr.wikipedia.org/wiki/Tour_Eiffel' } } });
  if (/duckduckgo\.com/.test(url)) return json({ AbstractText: '', RelatedTopics: [] });
  const body = JSON.parse(init.body); calls.push(body);
  if (calls.length === 1) { assert.equal(body.stream, false); return json({ choices: [{ finish_reason: 'tool_calls', message: toolCallMsg }] }); }
  assert.equal(body.stream, true);
  assert.equal(body.messages.at(-1).role, 'tool');
  assert.match(body.messages.at(-1).content, /330/);
  return sse({ choices: [{ delta: { role: 'assistant' } }] }, delta('La tour Eiffel '), delta('mesure 330 mètres.'), 'data: [DONE]\n\n');
};
r = await handler(req({ messages: [{ role: 'user', content: 'Quelle est la hauteur de la tour Eiffel ?' }] }), { ip: '1.1.1.2' }, { fetchImpl, env });
assert.equal(r.status, 200);
assert.equal(await r.text(), 'La tour Eiffel mesure 330 mètres.');
assert.equal(calls.length, 2);

// webSearch : agrège Wikipédia + DuckDuckGo, et prévient explicitement si rien n'est trouvé
const found = await webSearch('tour Eiffel', fetchImpl);
assert.match(found, /330 mètres/);
const nothing = await webSearch('xyzzy-inconnu-123', async () => json({}));
assert.match(nothing, /Aucun résultat fiable/);
assert.equal(await webSearch('', async () => json({})), '(Aucune requête de recherche fournie.)');
// tolérant aux pannes réseau
const resilient = await webSearch('test', async () => { throw new Error('offline'); });
assert.match(resilient, /Aucun résultat fiable/);

// erreurs
r = await handler(new Request('https://s.app/api/chat'), {}, { env });
assert.equal(r.status, 405);
r = await handler(req({ messages: [{ role: 'user', content: 'a' }] }, { origin: 'https://evil.example' }), { ip: '2.2.2.2' }, { fetchImpl: async () => json({}), env });
assert.equal(r.status, 403);
r = await handler(req({ messages: [{ role: 'user', content: 'a' }] }), { ip: '3.3.3.3' }, { fetchImpl: async () => json({}), env: {} });
assert.equal(r.status, 500);
r = await handler(req({ messages: [] }), { ip: '4.4.4.4' }, { fetchImpl: async () => json({}), env });
assert.equal(r.status, 400);
r = await handler(req({ messages: [{ role: 'user', content: 'a' }] }), { ip: '5.5.5.5' }, { fetchImpl: async () => new Response('{}', { status: 429 }), env });
assert.equal(r.status, 503);
r = await handler(req({ messages: [{ role: 'user', content: 'a' }] }), { ip: '6.6.6.6' }, { fetchImpl: async () => { throw new Error('net'); }, env });
assert.equal(r.status, 502);
r = await handler(req({ messages: [{ role: 'user', content: 'a' }] }), { ip: '6.6.6.7' }, { fetchImpl: async () => json({ choices: [{ finish_reason: 'stop', message: { content: '' } }] }), env });
assert.equal(r.status, 502);

// limite de débit
for (let i = 0; i < 10; i++) assert.equal(allow('ip', 1000 + i), true);
assert.equal(allow('ip', 1100), false);
assert.equal(allow('ip', 62000), true);

// flux coupé en morceaux
const chunks = ['data: {"choices":[{"delta":{"con', 'tent":"é"}}]}\n\ndata: {"error":{}}\n\n'];
const s = new ReadableStream({ start(c) { chunks.forEach((x) => c.enqueue(enc.encode(x))); c.close(); } });
assert.match(await new Response(toTextStream(s)).text(), /^é\n\n⚠️/);

console.log('CHAT ALL OK');
