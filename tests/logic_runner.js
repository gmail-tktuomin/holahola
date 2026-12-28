// Runs functions of site/static/logic.js for test_site.py: reads a JSON list of
// [function name, ...arguments] and prints the list of results.
const Logic = require('../site/static/logic.js');

const calls = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const results = calls.map(([name, ...args]) => Logic[name](...args) ?? null);
process.stdout.write(JSON.stringify(results));
