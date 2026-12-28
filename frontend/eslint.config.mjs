import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';

export default defineConfig([
  ...nextVitals,
  {
    rules: {
      // Images come from the API (uploads, book figures) through the /uploads and /content rewrites,
      // which next/image cannot optimize; plain <img> is intended.
      '@next/next/no-img-element': 'off',
    },
  },
  globalIgnores(['.next/**', 'next-env.d.ts']),
]);
