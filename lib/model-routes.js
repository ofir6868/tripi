// The routes that send something to the AI model. On its own, with nothing to load, so the
// checks that walk the live site can ask the same question the server does.
const MODEL_ROUTES = new RegExp('^/(?:en/)?api/(?:'
  + 'ai/(?:itinerary|plan-chat-read|plan-regions|resolve-trip-prompt)'
  + '|trips/code/[^/]+/(?:ai-edit|ai-import|checklist/generate|day-recs/refresh|moments/(?:extract|scan)'
  + '|plan(?:/build|/decide|/flights)?|recs|day-names|day-titles/judge|classify-stop)'
  + ')/?$');

module.exports = { MODEL_ROUTES };
