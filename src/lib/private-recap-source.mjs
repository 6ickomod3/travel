import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Keep local files out of the module graph and require explicit local opt-in.
 * @param {string} slug
 * @returns {string | undefined}
 */
export function readPrivateRecapSource(slug) {
  if (process.env.JOURNEY_ATLAS_PRIVATE_RECAP !== '1') return undefined;
  if (process.env.CI === 'true' || process.env.GITHUB_ACTIONS === 'true') {
    throw new Error('Private recap preview cannot run in CI.');
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error('Private recap requires a valid trip slug.');
  }

  const path = resolve(process.cwd(), '.local', 'trips', slug, 'recap', 'recap.json');
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') return undefined;
    throw new Error(`Could not read private recap for "${slug}".`);
  }
}
