// Collect the built demos into site/, the folder GitHub Pages serves.
import { cpSync, rmSync } from 'node:fs';

rmSync('site', { recursive: true, force: true });
cpSync('demo/site/index.html', 'site/index.html');
cpSync('docs/chat.gif', 'site/chat.gif');
cpSync('demo/dist', 'site/compare', { recursive: true });
cpSync('demo/chat/dist', 'site/chat', { recursive: true });
cpSync('demo/responsive/dist', 'site/responsive', { recursive: true });
