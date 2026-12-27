// How far behind is the drawing while a diagram streams in, character by character?
// "exact": render the source as is and keep the last good drawing (what a plain adapter does).
// "pele-stream": renderPartial.
// A drawing counts as behind while finished lines are missing from it.
import { render } from 'pele';
import { register } from 'pele/core';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { renderPartial } from '../dist/index.js';
for (const d of ['flowchart', 'sequence', 'class', 'state', 'er', 'requirement', 'c4', 'block', 'pie', 'gantt', 'mindmap'])
  register((await import(`pele/diagrams/${d}`)).default);
const code = stripTypeScriptTypes(readFileSync(new URL('./samples.ts', import.meta.url), 'utf8'));
const { samples } = await import(`data:text/javascript,${encodeURIComponent(code)}`);

const attempt = (f) => { try { return f(); } catch { return null; } };
console.log('| Diagram | Longest freeze, plain | Longest freeze, pele-stream |\n| --- | --- | --- |');
for (const [name, source] of Object.entries(samples)) {
  const total = source.split('\n').length;
  const stall = { plain: 0, ours: 0 };
  const run = { plain: 0, ours: 0 };
  for (let n = 2; n < total; n++) {
    const text = `${source.split('\n').slice(0, n).join('\n')}\n`;
    const drawn = { plain: attempt(() => render(text)), ours: attempt(() => renderPartial(text)) };
    for (const k of ['plain', 'ours']) {
      run[k] = drawn[k] ? 0 : run[k] + 1;
      stall[k] = Math.max(stall[k], run[k]);
    }
  }
  console.log(`| ${name} | ${stall.plain} lines | ${stall.ours} lines |`);
}
