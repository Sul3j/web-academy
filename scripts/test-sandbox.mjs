// Test transformacji pętli i składni mostka konsoli: node scripts/test-sandbox.mjs
import { guardLoops, buildSrcdoc } from '../src/js/sandbox.js';

const cases = [
  'for (let i = 0; i < 3; i++) { console.log(i); }',
  'while (x > 0) x--;',
  'do { a++ } while (a < 5);',
  'for (const k of arr) {}',
  'for (;;) {}',
  'const s = `for (${a}) while`; while(true){break}',
  'let fortune = 1; // while (1)\n format()',
];
for (const c of cases) console.log(guardLoops(c));
const doc = buildSrcdoc({ code: 'console.log(1)', rid: 'x' });
const scripts = [...doc.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
new Function(scripts[1]);
const lines = doc.split('\n');
console.log('bridge OK; user line index:', lines.indexOf('console.log(1)'), 'offset:', doc.match(/__LINE_OFFSET=(\d+)/)[1]);
