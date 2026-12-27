import { samples } from './samples.js';

export interface Turn {
  role: 'user' | 'assistant';
  content: string;
  /** Ended early (Stop, length limit or error), so the last block may be unfinished. */
  cut?: boolean;
}

export type Ask = (turns: Turn[], onText: (text: string) => void, signal: AbortSignal) => Promise<{ truncated: boolean }>;

type Sample = (
  input: { role: string; content: string }[],
  options: { cache: false; signal: AbortSignal; onText: (update: { text: string }) => void },
) => Promise<{ truncated: boolean }>;

declare global {
  interface Window {
    claude?: {
      use(name: 'sample'): Promise<Sample | null>;
      hot?: { data?: unknown; snapshot?(save: () => unknown): void };
    };
  }
}

const RULES = `You are a helpful assistant in a chat that renders Markdown and Mermaid diagrams.
Answer in the language of the user's message. Keep prose short.
When a process, structure, sequence, state or relationship is involved, include one Mermaid diagram in a \`\`\`mermaid fence, with one short sentence before it and at most three after it.
Pick the diagram type that fits: flowchart, sequenceDiagram, classDiagram, stateDiagram-v2, erDiagram, gantt or mindmap. Use subgraph, loop and alt blocks where they help.
Put labels that contain punctuation in double quotes. Do not set colors, styles, links or icons.`;

/** Claude, on the viewer's own account. `null` where the page runs outside Claude. */
export async function connect(): Promise<Ask | null> {
  const sample = location.hash === '#sample' ? null : await window.claude?.use('sample').catch(() => null);
  if (!sample) return null;
  return (turns, onText, signal) =>
    sample([{ role: 'user', content: RULES }, ...turns.map(({ role, content }) => ({ role, content }))], {
      cache: false,
      signal,
      onText: ({ text }) => onText(text),
    });
}

/** Stand-in that streams prepared answers in uneven chunks, like a model does. */
export const askSample: Ask = async (turns, onText, signal) => {
  const question = turns.at(-1)!.content;
  const answer =
    samples[question] ??
    'このページはAIに接続していないため、サンプルの回答だけを表示できます。下の質問例から選んでください。';
  await pause(700, signal);
  for (let end = 0; end < answer.length; ) {
    end = Math.min(answer.length, end + 6 + ((end * 7) % 11));
    onText(answer.slice(0, end));
    await pause(110, signal);
  }
  return { truncated: false };
};

function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const cancel = () => reject({ code: 'cancelled' });
    if (signal.aborted) return cancel();
    signal.addEventListener('abort', cancel, { once: true });
    setTimeout(resolve, ms);
  });
}
