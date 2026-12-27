import 'pele/lazy';
import { load } from 'pele/lazy';
import { detectType, render } from 'pele/core';
import { beforeAll, describe, expect, it } from 'vitest';
import { closeOpenBlocks, completeLines, renderPartial } from '../src/index.js';
import { samples } from './samples.js';

beforeAll(async () => {
  for (const source of Object.values(samples)) await load(detectType(source));
});

/** Longest run of finished lines during which a renderer produced nothing. */
function longestStall(source: string, draw: (text: string) => unknown) {
  const lines = source.split('\n');
  let run = 0;
  let longest = 0;
  for (let n = 2; n <= lines.length; n++) {
    let drawn: unknown = null;
    try {
      drawn = draw(`${lines.slice(0, n).join('\n')}\n`);
    } catch {}
    run = drawn ? 0 : run + 1;
    longest = Math.max(longest, run);
  }
  return longest;
}

describe('renderPartial', () => {
  for (const [name, source] of Object.entries(samples)) {
    it(`draws ${name} after every line`, () => {
      expect(() => render(source)).not.toThrow();
      // An opening line with an empty body may need one more line.
      expect(longestStall(source, renderPartial)).toBeLessThanOrEqual(name === 'multilineLabel' ? 2 : 0);
    });

    it(`never throws on any prefix of ${name}, CRLF included`, () => {
      for (const text of [source, source.replaceAll('\n', '\r\n')]) {
        for (let i = 0; i <= text.length; i++) expect(() => renderPartial(text.slice(0, i))).not.toThrow();
      }
    });

    it(`draws the finished ${name} exactly`, () => {
      expect(renderPartial(`${source}\n`)?.svg).toBe(render(source).svg);
    });
  }

  it('ignores the line still being typed', () => {
    expect(renderPartial('flowchart TD\n  A --> B\n  B --> Da')?.source).toBe('flowchart TD\n  A --> B');
  });

  it('keeps drawing the valid part above a broken line', () => {
    expect(renderPartial('flowchart TD\n  A --> B\n  ]]] nope\n  B --> C\n')?.source).toBe('flowchart TD\n  A --> B');
  });

  it('returns null when there is nothing to draw', () => {
    for (const text of ['', 'flow', '\n', 'hello\nworld\n', '---\ntitle: x\n']) expect(renderPartial(text)).toBeNull();
  });
});

describe('closeOpenBlocks', () => {
  it('closes nested blocks from the inside out', () => {
    expect(closeOpenBlocks('stateDiagram-v2\nstate A {\nnote right of B\nhi')).toBe(
      'stateDiagram-v2\nstate A {\nnote right of B\nhi\nend note\n}',
    );
  });

  it('leaves complete sources untouched', () => {
    for (const source of Object.values(samples)) expect(closeOpenBlocks(source)).toBe(source);
  });
});

it('completeLines drops the unfinished line', () => {
  expect(completeLines('a\nb')).toBe('a\n');
  expect(completeLines('a')).toBe('');
});
