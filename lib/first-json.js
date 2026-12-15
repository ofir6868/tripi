// The model sometimes writes its whole answer and then a second one on the next line
// ("Unexpected non-whitespace character after JSON at position 2674", Dec 15: 2 of 13
// chat turns in the live eval, each a 503 for the traveller). The first object is a
// complete, schema-valid answer: keep it, drop what follows.
function parseFirstJson(content) {
  try { return JSON.parse(content); } catch (err) {
    const m = /after JSON at position (\d+)/.exec(err.message || '');
    if (!m) throw err;
    const value = JSON.parse(content.slice(0, Number(m[1])));
    console.warn('OpenAI answer had trailing content after its JSON — kept the first object');
    return value;
  }
}

module.exports = { parseFirstJson };
