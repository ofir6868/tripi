// The chats think through /v1/responses and fall back to chat/completions when that
// endpoint refuses the turn (routes/ai.js chatThinking, viaResponses). Pinned with a
// stubbed fetch — no key, no network: a tool round carries the model's reasoning back,
// a refusal still answers, and a gpt-4 model never gets an effort. Part of `npm test`.
process.env.DATABASE_URL = '';
process.env.OPENAI_API_KEY = 'test';
const assert = require('assert');
const ai = require('../routes/ai');
const aiTools = require('../lib/ai-tools');

const calls = [];
let refuse = false;
const reply = (j) => ({ ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) });
global.fetch = async (url, opts) => {
  const body = JSON.parse(opts.body);
  calls.push({ url, body });
  if (url.endsWith('/v1/responses')) {
    if (refuse) return { ok: false, status: 400, text: async () => '{"error":{"message":"not supported"}}' };
    if (body.input.some((i) => i.type === 'function_call_output')) {
      return reply({ status: 'completed', output: [{ type: 'reasoning', id: 'rs_2', encrypted_content: 'b' }, { type: 'message', content: [{ type: 'output_text', text: '{"text":"אחרי בדיקה"}' }] }], usage: { output_tokens_details: { reasoning_tokens: 40 } } });
    }
    return reply({ status: 'completed', output: [{ type: 'reasoning', id: 'rs_1', encrypted_content: 'a' }, { type: 'function_call', call_id: 'c1', name: 'convert_currency', arguments: '{}' }], usage: {} });
  }
  return reply({ choices: [{ finish_reason: 'stop', message: { content: '{"text":"בלי חשיבה"}' } }], usage: {} });
};
aiTools.execute = async () => '{"ils":40}';
const schema = { type: 'object', additionalProperties: false, required: ['text'], properties: { text: { type: 'string' } } };
const turn = (model) => ai.aiJson({ system: 's', user: 'u', schemaName: 'check', schema, model, tools: aiTools.toolsFor({}), ...ai.chatThinking(model, 1000) });

(async () => {
  const a = await turn('gpt-6-luna');
  assert.strictEqual(a.text, 'אחרי בדיקה');
  assert.ok(calls.every((c) => c.url.endsWith('/v1/responses')), 'a thinking turn stays on /v1/responses');
  assert.ok(calls[0].body.reasoning.effort, 'the turn carries an effort');
  assert.ok(calls[0].body.max_output_tokens > 1000, 'room to think on top of the answer');
  const sent = calls[0].body.tools;
  assert.ok(sent.filter((t) => t.type === 'function').every((t) => t.name && !t.function), 'function tools in the flat shape');
  const hostedSearch = sent.find((t) => t.type === 'web_search');
  assert.ok(hostedSearch && hostedSearch.filters.allowed_domains.includes('booking.com'), 'the provider searches, on the allowlist only');
  assert.ok(!hostedSearch.filters.allowed_domains.some((d) => d.includes('/')), 'domains without paths');
  assert.ok(!sent.some((t) => t.name === 'web_search' || t.name === 'read_page'), 'our scraper is not offered beside it');
  assert.deepStrictEqual(calls[1].body.input.slice(2).map((i) => i.type), ['reasoning', 'function_call', 'function_call_output'], 'the reasoning goes back with the tool round');

  calls.length = 0; refuse = true;
  const b = await turn('gpt-6-luna');
  assert.strictEqual(b.text, 'בלי חשיבה', 'a refused thinking turn still answers');
  assert.ok(calls[1].url.endsWith('/chat/completions'));
  assert.ok(!calls[1].body.reasoning_effort || calls[1].body.reasoning_effort === process.env.AI_REASONING_EFFORT, 'the fallback carries no chat effort');
  assert.strictEqual(calls[1].body.max_completion_tokens, 1000);

  calls.length = 0;
  await turn('gpt-4o');
  assert.ok(calls.length === 1 && calls[0].url.endsWith('/chat/completions') && !calls[0].body.reasoning_effort, 'gpt-4 never gets an effort');
  console.log('ai thinking: the chats think on /v1/responses and fall back without losing the turn');
  process.exit(0);
})().catch((err) => { console.log(`ai thinking: ${err.message}`); process.exit(1); });
