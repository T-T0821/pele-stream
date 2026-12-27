import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PeleDiagram } from '../../src/react.js';
import '../../styles.css';
import './responsive.css';

const DEVICES = [
  ['スマホ', 360],
  ['タブレット', 620],
  ['PC', 960],
] as const;
const MIN = 300;
const MAX = 960;

const DIAGRAMS: Record<string, string> = {
  フローチャート: `flowchart LR
  A[注文を受付] --> B{在庫はある?}
  B -->|ある| C[決済] --> D[梱包] --> E[発送] --> F([到着])
  B -->|ない| G[入荷を待つ] --> B`,
  状態遷移図: `stateDiagram-v2
  direction LR
  [*] --> 下書き
  下書き --> レビュー中 : 提出
  レビュー中 --> 下書き : 差し戻し
  レビュー中 --> 予約済み : 承認
  予約済み --> 公開中 : 時刻になる
  公開中 --> [*]`,
  クラス図: `classDiagram
  direction LR
  class 会員 {
    +String 名前
    +注文する()
  }
  class 注文 {
    +Date 日時
    +取り消す()
  }
  class 明細 {
    +int 数量
  }
  class 商品 {
    +String 名称
    +int 価格
  }
  会員 --> 注文 : 行う
  注文 --> 明細 : 含む
  明細 --> 商品 : 指す`,
  タイムライン: `timeline
  1月 : 企画
  2月 : 設計
  3月 : 開発
  4月 : 試験
  5月 : 公開`,
};

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function App() {
  const [name, setName] = useState('フローチャート');
  const [width, setWidth] = useState(MAX);
  const [target, setTarget] = useState<number | null>(null);
  const [room, setRoom] = useState(MAX);
  const [height, setHeight] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => {
      setRoom(stage.current!.clientWidth);
      setHeight(screen.current!.offsetHeight);
    });
    observer.observe(stage.current!);
    observer.observe(screen.current!);
    return () => observer.disconnect();
  }, []);

  // Glide to a preset, so the moment the layout switches is visible.
  useEffect(() => {
    if (target === null) return;
    if (reducedMotion.matches || Math.abs(target - width) < 2) {
      setWidth(target);
      setTarget(null);
      return;
    }
    const frame = requestAnimationFrame(() => setWidth((now) => now + Math.sign(target - now) * Math.min(Math.abs(target - now), 9)));
    return () => cancelAnimationFrame(frame);
  }, [target, width]);

  const scale = Math.min(1, room / MAX);
  const narrowScale = Math.min(1, room / 370);
  // Wide frames must fit the real screen; narrow ones can be drawn larger to stay readable.
  const progress = (width - MIN) / (MAX - MIN);
  const zoom = narrowScale + (scale - narrowScale) * progress;

  return (
    <main>
      <h1>横幅が変わると、図は並び直します</h1>
      <div className="row" role="group" aria-label="図の種類">
        {Object.keys(DIAGRAMS).map((key) => (
          <button type="button" key={key} aria-pressed={key === name} onClick={() => setName(key)}>
            {key}
          </button>
        ))}
      </div>
      <div className="panel">
        <div className="devices" role="group" aria-label="画面の幅">
          {DEVICES.map(([label, size]) => (
            <button type="button" key={label} aria-pressed={(target ?? width) === size} onClick={() => setTarget(size)}>
              {label}
            </button>
          ))}
        </div>
        <label>
          <span>画面の幅</span>
          <input
            id="width"
            type="range"
            min={MIN}
            max={MAX}
            value={width}
            onChange={(event) => {
              setTarget(null);
              setWidth(+event.target.value);
            }}
          />
          <output htmlFor="width">{Math.round(width)}px</output>
        </label>
      </div>
      <div className="stage" ref={stage} style={{ height: height * zoom }}>
        <div className="screen" ref={screen} style={{ width, transform: `translateX(-50%) scale(${zoom})` }}>
          <p>{name}で説明します。</p>
          <PeleDiagram key={name} code={DIAGRAMS[name]!} controls={false} />
        </div>
      </div>
      <p className="note">
        {zoom < 0.99 ? `実際の画面に収まるよう、${Math.round(zoom * 100)}%に縮小して表示しています。` : ''}
        図は枠の中の幅だけを見て形を決めています。
      </p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
