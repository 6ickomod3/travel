import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const mode = process.argv[2];
if (process.argv.length !== 3 || (mode !== 'build' && mode !== 'preview')) {
  throw new Error('Run pnpm recap:build or pnpm recap:preview.');
}
if (process.env.CI === 'true' || process.env.GITHUB_ACTIONS === 'true') {
  throw new Error('Private recap previews can only run locally.');
}

const root = fileURLToPath(new URL('../', import.meta.url));
const astro = fileURLToPath(new URL('../node_modules/astro/bin/astro.mjs', import.meta.url));
const args = mode === 'build' ? ['build'] : ['preview', '--host', '127.0.0.1', '--port', '4323', '--ignore-lock'];
const result = spawnSync(process.execPath, [astro, ...args], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, JOURNEY_ATLAS_PRIVATE_RECAP: '1' },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
