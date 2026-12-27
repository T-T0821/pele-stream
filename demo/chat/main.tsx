import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { Streamdown } from 'streamdown';
import { createPeleRenderer } from '../../src/streamdown.js';
import '../../styles.css';
import './chat.css';
import { askSample, connect, type Ask, type Turn } from './ai.js';
import { samples } from './samples.js';

const plugins = {
  renderers: [
    createPeleRenderer({
      controls: { download: false }, // the hosted demo runs in a sandbox that blocks downloads
      labels: {
        loading: '図を描いています…',
        failed: 'AIが書いた図に誤りがあり、描けませんでした。',
        copy: 'コピー',
        copied: 'コピーしました',
        fullscreen: '拡大',
        close: '閉じる',
      },
    }),
  ],
};
const linkSafety = { enabled: false };

const PROBLEMS: Record<string, string> = {
  not_granted: 'Claudeの利用が許可されていません。ページを開き直すと、もう一度許可を選べます。',
  sampling_disabled: 'このアカウントではClaudeを利用できません。',
  rate_limited: '利用上限に達したか、送信が続きすぎました。少し待ってからお試しください。',
  session_expired: 'もう一度Claudeにサインインしてください。',
  refused: 'Claudeはこの質問に答えられませんでした。聞き方を変えてお試しください。',
};

/** Reveal text at a steady pace: models and networks deliver it in bursts. */
function useSteady(text: string, live: boolean) {
  const [length, setLength] = useState(live ? 0 : text.length);
  const behind = text.length - length;
  useEffect(() => {
    if (behind <= 0) return;
    const frame = requestAnimationFrame(() => setLength((n) => n + Math.ceil(behind / 24)));
    return () => cancelAnimationFrame(frame);
  }, [behind]);
  return { shown: text.slice(0, length), settled: behind <= 0 };
}

function Answer({ turn, live }: { turn: Turn; live: boolean }) {
  const { shown, settled } = useSteady(turn.content, live);
  if (shown === '' && live) return <p className="thinking">考えています…</p>;
  // An answer that was cut short stays "animating", so a half-written diagram keeps its partial drawing.
  return (
    <Streamdown controls={false} isAnimating={live || !settled || turn.cut} linkSafety={linkSafety} plugins={plugins}>
      {shown}
    </Streamdown>
  );
}

function App() {
  const saved = window.claude?.hot?.data as { turns?: Turn[]; draft?: string } | undefined;
  const [turns, setTurns] = useState<Turn[]>(saved?.turns ?? []);
  const [draft, setDraft] = useState(saved?.draft ?? '');
  const [ask, setAsk] = useState<{ run: Ask; real: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const stop = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const lastTop = useRef(0);
  const latest = useRef({ turns, draft });
  latest.current = { turns, draft };

  useEffect(() => {
    window.claude?.hot?.snapshot?.(() => latest.current);
    connect().then((run) => setAsk(run ? { run, real: true } : { run: askSample, real: false }));
  }, []);

  // Stay at the bottom as the answer grows, unless the reader scrolled up.
  useLayoutEffect(() => {
    const el = log.current!;
    const observer = new ResizeObserver(() => {
      if (follow.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(el.firstElementChild!);
    observer.observe(el); // the composer changes height too
    return () => observer.disconnect();
  }, []);

  const send = async (question: string) => {
    if (!ask || busy || question.trim() === '') return;
    const asked: Turn[] = [...turns, { role: 'user', content: question.trim() }];
    const answer = (content: string, cut = false) => setTurns([...asked, { role: 'assistant', content, cut }]);
    let text = '';
    follow.current = true;
    stop.current = new AbortController();
    setDraft('');
    setProblem(null);
    setBusy(true);
    answer('');
    try {
      const { truncated } = await ask.run(
        asked,
        (next) => {
          text = next;
          answer(text);
        },
        stop.current.signal,
      );
      answer(text, truncated);
    } catch (cause) {
      const code = (cause as { code?: string }).code ?? '';
      if (code === 'refused') text = '';
      if (text) answer(text, true);
      else setTurns(asked);
      if (code !== 'cancelled') setProblem(PROBLEMS[code] ?? '返答の途中で接続が切れました。もう一度お試しください。');
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(draft);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // Enter also confirms Japanese input, so ignore it while composing.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
  };

  return (
    <>
      <div
        className="log"
        ref={log}
        onScroll={({ currentTarget: el }) => {
          // Only an upward scroll stops following: the answer itself also moves the bottom away.
          if (el.scrollHeight - el.scrollTop - el.clientHeight < 60) follow.current = true;
          else if (el.scrollTop < lastTop.current) follow.current = false;
          lastTop.current = el.scrollTop;
        }}
      >
        <div className="column">
          {turns.length === 0 ? (
            <div className="intro">
              <h1>聞くと、図が育ちながら返ってきます</h1>
              <p>
                {ask?.real
                  ? 'Claudeが実際に答えます。利用量はあなたのClaudeアカウントに含まれます。'
                  : ask
                    ? 'この画面はAIにつながっていません。用意した返答を表示します。'
                    : 'Claudeにつないでいます…'}
              </p>
            </div>
          ) : null}
          {turns.map((turn, i) =>
            turn.role === 'user' ? (
              <p className="question" key={i}>
                {turn.content}
              </p>
            ) : (
              <div className="answer" key={i}>
                <Answer turn={turn} live={busy && i === turns.length - 1} />
                {turn.cut ? <p className="note">ここで止まりました。</p> : null}
              </div>
            ),
          )}
          {problem ? (
            <p className="problem" role="alert">
              {problem}
            </p>
          ) : null}
        </div>
      </div>
      <div className="composer">
        <div className="column">
          {busy ? null : (
            <div className="ideas">
              {Object.keys(samples).map((idea) => (
                <button type="button" key={idea} disabled={!ask} onClick={() => send(idea)}>
                  {idea}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={submit}>
            <textarea
              id="question"
              aria-label="質問"
              placeholder="質問を入力"
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onKeyDown}
            />
            {busy ? (
              <button type="button" onClick={() => stop.current?.abort()}>
                止める
              </button>
            ) : (
              <button type="submit" disabled={!ask || draft.trim() === ''}>
                送る
              </button>
            )}
          </form>
          {ask && !ask.real && turns.length > 0 ? <p className="note">用意した返答を表示しています(AIには未接続)</p> : null}
        </div>
      </div>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
