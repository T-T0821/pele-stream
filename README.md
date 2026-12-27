# pele-stream

Draw Mermaid diagrams **while the AI is still typing them**.

pele-stream is a streaming layer on top of [Pele](https://pele.run), the fast Mermaid renderer from the Obsidian team. It works with [Streamdown](https://streamdown.ai), react-markdown, or plain JavaScript.

[Live demos](https://t-t0821.github.io/pele-stream/) (in Japanese) · [日本語](./README.ja.md)

![A chat answer with a sequence diagram growing line by line](./docs/chat.gif)

## Why

Half a Mermaid diagram is usually not valid Mermaid. The moment a model opens a `subgraph`, a `loop` or a `class {`, the source stops parsing until the matching `end` or `}` arrives, so the diagram freezes. Half-typed lines are the opposite problem: `subgra` is a valid flowchart node, so a stray box appears.

pele-stream draws only finished lines and closes open blocks for you. The diagram grows line by line.

Longest run of finished lines missing from the picture, measured with `npm run compare`:

| Diagram | Source passed to Pele as is | pele-stream |
| --- | --- | --- |
| Flowchart with subgraphs | 5 lines | 0 |
| Sequence | 4 lines | 0 |
| Class | 4 lines | 0 |
| State, ER, requirement, C4 | 3 lines | 0 |
| Pie, Gantt, mindmap | 0 | 0 |

These are the small samples in `test/samples.ts`. The freeze lasts as long as the block, so longer blocks freeze for longer. Diagrams without blocks gain nothing here.

If you only need finished diagrams, or want Streamdown's built-in Mermaid toolbar, a plain adapter such as [streamdown-pele](https://github.com/farnabaz/streamdown-pele) is simpler.

## Install

Not on npm yet. Install it from GitHub:

```sh
npm install github:T-T0821/pele-stream
```

## Streamdown

```tsx
import { Streamdown } from 'streamdown';
import { peleRenderer } from 'pele-stream/streamdown';
import 'pele-stream/styles.css';

const plugins = { renderers: [peleRenderer] };

<Streamdown isAnimating={isStreaming} plugins={plugins}>
  {markdown}
</Streamdown>;
```

`isAnimating` matters: without it Streamdown does not say which code block is unfinished.

If an answer is cut short, for example by a Stop button, keep `isAnimating` on for that message. The half-written diagram then keeps its partial drawing instead of being reported as invalid.

To change options, create the renderer once, outside your component:

```tsx
import { createPeleRenderer } from 'pele-stream/streamdown';

const renderer = createPeleRenderer({ controls: { download: false }, options: { fontSize: 14 } });
```

## React

```tsx
import { PeleDiagram } from 'pele-stream/react';

<PeleDiagram code={source} streaming={isStreaming} />;
```

| Prop | Default | |
| --- | --- | --- |
| `code` | | Mermaid source, complete or not |
| `streaming` | `false` | `true` while more may arrive |
| `options` | links and images off | [Pele render options](https://pele.run/api) |
| `controls` | `true` | `false`, or `{ copy, download, fullscreen }` |
| `labels` | English | Text of the buttons and messages |
| `errorComponent` | message and source | Shown when the finished source is invalid |

### react-markdown

Markdown parsers end every code block with a line break, even after half a line, so remove it.

```tsx
<Markdown
  components={{
    pre: ({ node, children }) => {
      const child = node?.children[0];
      const isMermaid = child?.type === 'element' && String(child.properties.className).includes('language-mermaid');
      if (!isMermaid || !isValidElement<{ children: string }>(children)) return <pre>{children}</pre>;
      const open = isStreaming && node!.position!.end.offset! >= text.trimEnd().length;
      return <PeleDiagram code={children.props.children.replace(/\n$/, '')} streaming={open} />;
    },
  }}
>
  {text}
</Markdown>
```

## Without React

```ts
import { renderPartial } from 'pele-stream';
import { detectType, load } from 'pele/lazy';

await load(detectType(source));
const result = renderPartial(source); // null: nothing to draw yet, keep the last one
if (result) element.innerHTML = result.svg;
```

## Behavior

- Drawing happens once per finished line, not once per token.
- The diagram never shrinks mid-stream, so the chat does not jump.
- The layout follows the width of the container. In a narrow column, labels wrap and a left-to-right flowchart, state or class diagram turns vertical if it does not fit. Resizing lays it out again, and fullscreen uses the full window. Diagram types that cannot rearrange are scaled down instead.
- When the stream ends, the source is drawn exactly as written. Nothing is repaired, and invalid Mermaid shows an error with its source.
- Diagram types load on demand. On the server, register types with `pele/core` to get SVG in the HTML.
- Model output is untrusted, so links and remote images are off by default. Turn them on with `options={{ links: true, images: true }}` only if you trust the source: a remote image can leak data as soon as it is displayed.

### Width

By default, diagrams may turn vertical only in containers narrower than 640px. Change that through [Pele's options](https://pele.run/api); keep the object outside your component.

```tsx
const options = { directionBreakpoint: 800 }; // turn vertical in wider columns too
const fixed = { autoDirection: false }; // always keep the direction the source asks for
```

## Theming

Set [Pele's CSS variables](https://pele.run/theming) on any parent. Theme switches need no re-render.

```css
.chat { --pele-bg: #fff; --pele-fg: #17211e; --pele-accent: #0b6e5a; }
```

## Develop

```sh
npm install
npm test
npm run demo       # playground
npm run demo:chat  # chat UI with prepared answers
npm run demo:responsive  # change the width and watch the layout follow
```

## License

MIT. Pele is MIT licensed by its authors. This project is not affiliated with Obsidian, Pele or Vercel.
