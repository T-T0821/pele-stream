import { renderAsync } from 'pele/lazy';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Streamdown, type DiagramPlugin } from 'streamdown';
import { createPeleRenderer } from '../src/streamdown.js';
import '../styles.css';
import './demo.css';
import { answers } from './answers.js';

const renderer = createPeleRenderer({
  controls: { download: false }, // the hosted demo runs in a sandbox that blocks downloads
  labels: {
    loading: '図を描いています…',
    failed: '図を描けませんでした。',
    copy: 'コピー',
    copied: 'コピーしました',
    fullscreen: '拡大',
    close: '閉じる',
  },
});

// The straightforward integration, for comparison: hand Pele the source as is.
const plain: DiagramPlugin = {
  name: 'mermaid',
  type: 'diagram',
  language: 'mermaid',
  getMermaid: () => ({
    initialize() {},
    render: async (id, source) => ({
      svg: (await renderAsync(source, { idPrefix: id.replace(/[^\w-]/g, '-'), links: false, images: false })).svg,
    }),
  }),
};

function App() {
  const [name, setName] = useState(Object.keys(answers)[0]!);
  const [speed, setSpeed] = useState(60);
  const [width, setWidth] = useState(100);
  const [compare, setCompare] = useState(false);
  const [length, setLength] = useState(0);
  const [round, setRound] = useState(0);
  const answer = answers[name]!;
  const streaming = length < answer.length;

  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => setLength((n) => Math.min(answer.length, n + 3)), 3000 / speed);
    return () => clearTimeout(timer);
  }, [answer, length, speed, streaming]);

  const replay = (next = name) => {
    setName(next);
    setLength(0);
    setRound((n) => n + 1);
  };
  const markdown = answer.slice(0, length);

  return (
    <main>
      <header>
        <h1>pele-stream</h1>
        <p>AIが書いている途中のMermaidを、書けたところまで図にします。横幅を変えると、図の形も変わります。</p>
      </header>
      <div className="bar">
        <div className="tabs" role="group" aria-label="図の種類">
          {Object.keys(answers).map((key) => (
            <button type="button" key={key} aria-pressed={key === name} onClick={() => replay(key)}>
              {key}
            </button>
          ))}
        </div>
        <label>
          速度
          <input type="range" min="20" max="400" value={speed} onChange={(e) => setSpeed(+e.target.value)} />
        </label>
        <label>
          横幅
          <input id="width" type="range" min="35" max="100" value={width} onChange={(e) => setWidth(+e.target.value)} />
        </label>
        <label>
          <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
          通常の連携と比べる
        </label>
        <button type="button" onClick={() => replay()}>
          もう一度
        </button>
      </div>
      <div className="columns" key={round} data-compare={compare || undefined}>
        <section id="ours" style={{ width: `${width}%` }}>
          <h2>pele-stream</h2>
          <Streamdown isAnimating={streaming} plugins={{ renderers: [renderer] }}>
            {markdown}
          </Streamdown>
        </section>
        {compare ? (
          <section id="plain" style={{ width: `${width}%` }}>
            <h2>Peleをそのまま渡した場合</h2>
            <Streamdown controls={false} isAnimating={streaming} plugins={{ mermaid: plain }}>
              {markdown}
            </Streamdown>
          </section>
        ) : null}
        <section id="source">
          <h2>届いているテキスト</h2>
          <pre>{markdown}</pre>
        </section>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
