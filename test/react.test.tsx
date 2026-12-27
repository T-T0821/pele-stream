// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { isValidElement } from 'react';
import { renderToString } from 'react-dom/server';
import Markdown from 'react-markdown';
import { Streamdown } from 'streamdown';
import { afterEach, describe, expect, it } from 'vitest';
import { PeleDiagram } from '../src/react.js';
import { peleRenderer } from '../src/streamdown.js';
import { samples } from './samples.js';

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

afterEach(cleanup);
const labels = (root: ParentNode) => [...root.querySelectorAll('svg .pele-label')].map((n) => n.textContent);

describe('PeleDiagram', () => {
  it('grows while streaming and finishes with the full diagram', async () => {
    const { container, rerender } = render(<PeleDiagram streaming code={'flowchart TD\n  A --> B\n  B --> Ca'} />);
    await waitFor(() => expect(labels(container)).toEqual(['A', 'B']));
    expect(screen.queryByText('Copy')).toBeNull();
    rerender(<PeleDiagram code={'flowchart TD\n  A --> B\n  B --> Cat'} />);
    expect(labels(container)).toEqual(['A', 'B', 'Cat']);
    expect(screen.getByText('Copy')).toBeTruthy();
  });

  it('does not touch the DOM for tokens inside a line', async () => {
    const { container, rerender } = render(<PeleDiagram streaming code={'flowchart TD\n  A --> B\n'} />);
    await waitFor(() => expect(container.querySelector('svg')).toBeTruthy());
    const before = container.querySelector('svg');
    rerender(<PeleDiagram streaming code={'flowchart TD\n  A --> B\n  B --> C'} />);
    expect(container.querySelector('svg')).toBe(before);
  });

  it('shows the source and reason when the finished diagram is invalid', async () => {
    render(<PeleDiagram code={'flowchart TD\n  A --> ]]]'} />);
    expect((await screen.findByRole('alert')).textContent).toContain('A --> ]]]');
  });

  it('gives each diagram its own ids', async () => {
    const { container } = render(
      <>
        <PeleDiagram code={samples.flowchart!} />
        <PeleDiagram code={samples.flowchart!} />
      </>,
    );
    await waitFor(() => expect(container.querySelectorAll('svg')).toHaveLength(2));
    const ids = [...container.querySelectorAll('svg [id]')].map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('emits no scripts, links or remote images by default', async () => {
    const code = `flowchart TD
  A@{ img: "https://evil.test/x.png", label: "x" }
  A --> B["<img src='https://evil.test/y.png' onerror='alert(1)'>"]
  click A href "https://evil.test/z"`;
    const { container } = render(<PeleDiagram code={code} />);
    await waitFor(() => expect(container.querySelector('svg')).toBeTruthy());
    expect(container.innerHTML).not.toMatch(/evil\.test|onerror|<script|<a[\s>]/);
  });

  it('renders on the server without a DOM', () => {
    // flowchart was loaded by the tests above
    expect(renderToString(<PeleDiagram code={'flowchart TD\n  A --> B'} />)).toContain('<svg');
  });
});

describe('react-markdown recipe from the README', () => {
  const Chat = ({ text, isStreaming }: { text: string; isStreaming: boolean }) => (
    <Markdown
      components={{
        pre: ({ node, children }) => {
          const child = node?.children[0];
          const isMermaid =
            child?.type === 'element' && String(child.properties.className).includes('language-mermaid');
          if (!isMermaid || !isValidElement<{ children: string }>(children)) return <pre>{children}</pre>;
          const open = isStreaming && node!.position!.end.offset! >= text.trimEnd().length;
          const code = children.props.children.replace(/\n$/, '');
          return <PeleDiagram code={code} streaming={open} />;
        },
      }}
    >
      {text}
    </Markdown>
  );

  it('draws open fences partially and closed fences fully', async () => {
    const first = '```mermaid\nflowchart TD\n  A --> B\n  B --> C';
    const { container, rerender } = render(<Chat isStreaming text={first} />);
    await waitFor(() => expect(labels(container)).toEqual(['A', 'B']));
    rerender(<Chat isStreaming text={`${first}\n\`\`\`\n\nmore`} />);
    expect(labels(container)).toEqual(['A', 'B', 'C']);
  });
});

describe('Streamdown', () => {
  const view = (markdown: string, isAnimating: boolean) => (
    <Streamdown isAnimating={isAnimating} plugins={{ renderers: [peleRenderer] }}>
      {markdown}
    </Streamdown>
  );

  it('draws an unclosed fence, then the finished one', async () => {
    const { container, rerender } = render(view('Hi\n\n```mermaid\n', true));
    const body = 'sequenceDiagram\n  loop forever\n    A->>B: hello\n    B->>A: wor';
    rerender(view(`Hi\n\n\`\`\`mermaid\n${body}`, true));
    await waitFor(() => expect(container.querySelector('svg')?.textContent).toContain('hello'));
    expect(container.querySelector('svg')?.textContent).not.toContain('wor');
    rerender(view(`Hi\n\n\`\`\`mermaid\n${body}ld\n  end\n\`\`\`\n\nBye`, false));
    await waitFor(() => expect(container.querySelector('svg')?.textContent).toContain('world'));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
