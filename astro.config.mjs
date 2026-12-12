import { defineConfig } from 'astro/config';

const privateRecap = process.env.JOURNEY_ATLAS_PRIVATE_RECAP === '1';
if (privateRecap && (process.env.CI === 'true' || process.env.GITHUB_ACTIONS === 'true')) {
  throw new Error('Private recap previews can only be built locally.');
}

export default defineConfig({
  site: privateRecap ? 'http://127.0.0.1:4323' : process.env.SITE_URL || 'https://6ickomod3.github.io',
  base: process.env.BASE_PATH || '/travel/',
  output: 'static',
  trailingSlash: 'always',
  ...(privateRecap && { outDir: './.local/recap-preview/', server: { host: '127.0.0.1', port: 4323 } }),
  compressHTML: true,
  devToolbar: { enabled: false },
  prefetch: { defaultStrategy: 'hover' },
});
