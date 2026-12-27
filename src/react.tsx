'use client';

import { detectType, enableZoom, load, registered, render, type RenderOptions } from 'pele/lazy';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { completeLines, renderPartial } from './index.js';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export interface PeleErrorProps {
  code: string;
  error: Error;
}

export interface PeleLabels {
  loading: string;
  failed: string;
  copy: string;
  copied: string;
  download: string;
  fullscreen: string;
  close: string;
}

export interface PeleControls {
  copy?: boolean;
  download?: boolean;
  fullscreen?: boolean;
}

export interface PeleDiagramProps {
  /** Mermaid source, complete or not. */
  code: string;
  /** `true` while more source may still arrive. */
  streaming?: boolean;
  /** Pele render options. Links and remote images are off unless enabled here. */
  options?: RenderOptions;
  /** Buttons shown on a finished diagram. `false` hides all, an object hides those set to `false`. */
  controls?: boolean | PeleControls;
  labels?: Partial<PeleLabels>;
  /** Shown when the finished source is not valid Mermaid. */
  errorComponent?: ComponentType<PeleErrorProps>;
  className?: string;
}

const DEFAULT_LABELS: PeleLabels = {
  loading: 'Drawing diagram…',
  failed: 'This diagram could not be drawn.',
  copy: 'Copy',
  copied: 'Copied',
  download: 'SVG',
  fullscreen: 'Fullscreen',
  close: 'Close',
};

// Chat output is untrusted: a remote image can leak data without a click.
const SAFE_OPTIONS: RenderOptions = { links: false, images: false };

const toError = (cause: unknown) => (cause instanceof Error ? cause : new Error(String(cause)));

/** Smallest widening worth a new layout; see `useWidth`. */
const MIN_GROWTH = 24;

/** Width of an element, in whole pixels, kept up to date as it is resized. */
function useWidth(element: HTMLElement | null): number | undefined {
  const [width, setWidth] = useState<number>();
  useBrowserLayoutEffect(() => {
    if (!element) return;
    const measure = () => {
      const next = element.clientWidth;
      if (next === 0) return; // hidden
      // A new layout can add or remove the page scrollbar, which changes the width
      // again. Ignoring small growth keeps that from flipping back and forth forever.
      setWidth((now) => (now !== undefined && next > now && next - now < MIN_GROWTH ? now : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return width;
}

type Outcome = { svg: string | null; error: Error | null };

function useDiagram(code: string, streaming: boolean, options: RenderOptions) {
  // While streaming, only finished lines matter, so tokens within a line cost nothing.
  const source = streaming ? completeLines(code) : code;
  const type = useMemo(() => detectType(source), [source]);
  const [, setLoaded] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<{ type: string; error: Error } | null>(null);
  const ready = type === null || registered(type);

  useEffect(() => {
    if (ready || type === null) return;
    let live = true;
    load(type).then(
      () => live && setLoaded(type),
      (cause) => live && setLoadError({ type, error: toError(cause) }),
    );
    return () => {
      live = false;
    };
  }, [ready, type]);

  const outcome = useMemo<Outcome>(() => {
    if (!ready) return { svg: null, error: null };
    if (streaming) return { svg: renderPartial(source, options)?.svg ?? null, error: null };
    try {
      return { svg: render(source, options).svg, error: null };
    } catch (cause) {
      return { svg: null, error: toError(cause) };
    }
  }, [ready, streaming, source, options]);

  // Keep the previous drawing on screen whenever the new snapshot has none.
  const [last, setLast] = useState<string | null>(null);
  if (outcome.svg !== null && outcome.svg !== last) setLast(outcome.svg);

  return {
    svg: outcome.svg ?? last,
    error: outcome.error ?? (!ready && loadError?.type === type ? loadError.error : null),
  };
}

/** Pele colors are CSS variables; pin the current values so the file stands alone. */
function standaloneSvg(host: HTMLElement): string | null {
  const svg = host.querySelector('svg');
  if (!svg) return null;
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const used = new Set(svg.outerHTML.match(/--pele-[\w-]+/g));
  const computed = getComputedStyle(svg);
  for (const name of used) {
    const value = computed.getPropertyValue(name);
    if (value) copy.style.setProperty(name, value);
  }
  return new XMLSerializer().serializeToString(copy);
}

function DefaultError({ code, error, label }: PeleErrorProps & { label: string }) {
  return (
    <div className="pele-stream-error" role="alert">
      <p>{label}</p>
      <pre className="pele-stream-message">{error.message}</pre>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

interface FullscreenProps {
  code: string;
  options: RenderOptions;
  closeLabel: string;
  onClose: () => void;
}

function Fullscreen({ code, options, closeLabel, onClose }: FullscreenProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  // Lay out again: the dialog is usually much wider than the chat column.
  const html = useMemo(() => {
    const wide = { ...options, idPrefix: `${options.idPrefix}-full`, maxWidth: window.innerWidth * 0.9 };
    return { __html: render(code, wide).svg };
  }, [code, options]);
  useEffect(() => {
    if (!stage.current) return;
    const zoom = enableZoom(stage.current, { always: true, controls: true });
    return () => zoom.destroy();
  }, [html]);
  return (
    <dialog ref={dialog} className="pele-stream-dialog" onClose={onClose}>
      <button type="button" className="pele-stream-close" onClick={() => dialog.current?.close()}>
        {closeLabel}
      </button>
      <div ref={stage} className="pele-stream-stage" dangerouslySetInnerHTML={html} />
    </dialog>
  );
}

/** A Mermaid diagram that grows as its source streams in. */
export function PeleDiagram({
  code,
  streaming = false,
  options,
  controls = true,
  labels,
  errorComponent: ErrorComponent,
  className,
}: PeleDiagramProps): ReactNode {
  const idPrefix = `pele${useId().replace(/[^\w-]/g, '')}`;
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const width = useWidth(root);
  const merged = useMemo(
    () => ({ ...SAFE_OPTIONS, maxWidth: width, ...options, idPrefix }),
    [width, options, idPrefix],
  );
  const { svg, error } = useDiagram(code, streaming, merged);
  const show = typeof controls === 'object' ? controls : {};
  const text = { ...DEFAULT_LABELS, ...labels };
  const canvas = useRef<HTMLDivElement>(null);
  const seen = useRef<Set<string>>(new Set());
  const heldWidth = useRef(width);
  const [copied, setCopied] = useState(false);
  const [full, setFull] = useState(false);
  const html = useMemo(() => (svg === null ? null : { __html: svg }), [svg]);

  useBrowserLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    // Mark nodes that were not in the previous drawing so CSS can fade them in.
    const now = new Set<string>();
    for (const node of el.querySelectorAll<SVGElement>('.pele-node[data-id]')) {
      const id = node.dataset.id!;
      now.add(id);
      if (streaming && !seen.current.has(id)) node.classList.add('pele-stream-new');
    }
    seen.current = now;
    // Never shrink mid-stream, unless resized: that would make the chat scroll position jump.
    if (heldWidth.current !== width) el.style.minHeight = '';
    heldWidth.current = width;
    el.style.minHeight = streaming ? `${el.offsetHeight}px` : '';
  }, [html, streaming, width]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = useCallback(() => {
    navigator.clipboard?.writeText(code).then(
      () => setCopied(true),
      () => {},
    );
  }, [code]);

  const download = useCallback(() => {
    const data = canvas.current && standaloneSvg(canvas.current);
    if (!data) return;
    const url = URL.createObjectURL(new Blob([data], { type: 'image/svg+xml' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'diagram.svg';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }, []);

  if (error) {
    return ErrorComponent ? (
      <ErrorComponent code={code} error={error} />
    ) : (
      <DefaultError code={code} error={error} label={text.failed} />
    );
  }

  return (
    <div ref={setRoot} className={['pele-stream', className].filter(Boolean).join(' ')} data-streaming={streaming || undefined}>
      {html ? (
        <div ref={canvas} className="pele-stream-canvas" dangerouslySetInnerHTML={html} />
      ) : (
        <div className="pele-stream-loading" role="status">
          {text.loading}
        </div>
      )}
      {controls && html && !streaming ? (
        <div className="pele-stream-controls">
          {show.copy !== false ? (
            <button type="button" onClick={copy}>
              {copied ? text.copied : text.copy}
            </button>
          ) : null}
          {show.download !== false ? (
            <button type="button" onClick={download}>
              {text.download}
            </button>
          ) : null}
          {show.fullscreen !== false ? (
            <button type="button" onClick={() => setFull(true)}>
              {text.fullscreen}
            </button>
          ) : null}
        </div>
      ) : null}
      {full && html && !streaming ? (
        <Fullscreen code={code} options={merged} closeLabel={text.close} onClose={() => setFull(false)} />
      ) : null}
    </div>
  );
}
