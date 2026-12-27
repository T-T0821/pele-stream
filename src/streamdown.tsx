'use client';

import type { CustomRenderer, CustomRendererProps } from 'streamdown';
import { PeleDiagram, type PeleDiagramProps } from './react.js';

export type PeleRendererOptions = Omit<PeleDiagramProps, 'code' | 'streaming'>;

/**
 * A Streamdown custom renderer for ```mermaid fences. Create it once, outside
 * your component: a new renderer on every render would remount every diagram.
 */
export function createPeleRenderer(props: PeleRendererOptions = {}): CustomRenderer {
  function PeleFence({ code, isIncomplete }: CustomRendererProps) {
    // Markdown always ends a code block with a line break, even after half a line.
    // Remove it so the line still being typed is not mistaken for a finished one.
    const source = isIncomplete ? code.replace(/\n$/, '') : code;
    return <PeleDiagram {...props} code={source} streaming={isIncomplete} />;
  }
  return { language: 'mermaid', component: PeleFence };
}

/** `createPeleRenderer()` with default settings. */
export const peleRenderer: CustomRenderer = createPeleRenderer();
