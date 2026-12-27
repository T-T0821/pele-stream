import { detectType, render, type DiagramType, type RenderOptions, type RenderResult } from 'pele/core';

export type { DiagramType, RenderOptions, RenderResult };

/** Trailing lines we are willing to hold back before giving up on a snapshot. */
const MAX_HELD_LINES = 12;

type Closer = 'end' | 'end note' | '}';

const SEQUENCE_BLOCK = /^(loop|alt|opt|par|par_over|critical|break|rect|box)\b/i;
const NOTE_BLOCK = /^note\s+(left|right)\s+of\s+[^:]+$/i;

function openerFor(type: DiagramType | null, line: string): Closer | null {
  switch (type) {
    case 'flowchart':
    case 'swimlane':
      return /^subgraph\b/.test(line) ? 'end' : null;
    case 'sequence':
      return SEQUENCE_BLOCK.test(line) ? 'end' : null;
    case 'block':
      return /^block:/.test(line) ? 'end' : null;
    case 'state':
      if (NOTE_BLOCK.test(line)) return 'end note';
      return line.endsWith('{') ? '}' : null;
    default:
      return line.endsWith('{') ? '}' : null;
  }
}

function closers(type: DiagramType | null, lines: readonly string[]): Closer[] {
  const open: Closer[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (line === '' || line.startsWith('%%')) continue;
    const top = open.at(-1);
    if (top === 'end note') {
      // Free text: nothing inside a note opens or closes anything else.
      if (/^end note\b/i.test(line)) open.pop();
      continue;
    }
    if (top === 'end' && /^end\b/i.test(line)) open.pop();
    else if (top === '}' && line.startsWith('}')) open.pop();
    else {
      const closer = openerFor(type, line);
      if (closer) open.push(closer);
    }
  }
  return open.reverse();
}

/** Everything up to the last line break, i.e. without the line still being typed. */
export function completeLines(source: string): string {
  return source.slice(0, source.lastIndexOf('\n') + 1);
}

/** Append the `end`s and `}`s that a truncated Mermaid source is still missing. */
export function closeOpenBlocks(source: string): string {
  const missing = closers(detectType(source), source.split('\n'));
  if (missing.length === 0) return source;
  return `${source.replace(/\n$/, '')}\n${missing.join('\n')}`;
}

export interface PartialResult extends RenderResult {
  /** The Mermaid source that was actually drawn. */
  source: string;
}

/**
 * Draw as much as possible of a diagram that is still being written.
 *
 * The unfinished last line is ignored, open blocks are closed, and if that is
 * still not valid, trailing lines are held back until it is. Returns `null`
 * when nothing can be drawn yet; keep showing the previous result then.
 *
 * The diagram type must be registered with Pele (see `pele/lazy` `load`).
 */
export function renderPartial(source: string, options?: RenderOptions): PartialResult | null {
  const lines = completeLines(source).trimEnd().split('\n');
  const shortest = Math.max(1, lines.length - MAX_HELD_LINES);
  for (let count = lines.length; count >= shortest; count--) {
    const candidate = closeOpenBlocks(lines.slice(0, count).join('\n'));
    if (candidate.trim() === '') return null;
    try {
      return { ...render(candidate, options), source: candidate };
    } catch {
      // Hold back one more line.
    }
  }
  return null;
}
