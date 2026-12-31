// Runs functions of logic.js and speech.js for test_site.py: reads a JSON list of
// [function name, ...arguments] and prints the list of results.
const functions = { ...require('../site/static/logic.js'), ...require('../site/static/speech.js') };

const calls = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const results = calls.map(([name, ...args]) => functions[name](...args) ?? null);
process.stdout.write(JSON.stringify(results));
