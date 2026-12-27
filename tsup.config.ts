import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts', 'src/react.tsx', 'src/streamdown.tsx'],
  format: 'esm',
  dts: true,
  clean: true,
  external: ['react', 'react-dom', 'streamdown', /^pele/],
});
