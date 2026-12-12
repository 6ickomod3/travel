/** Keep every internal link and asset valid on GitHub Pages and a custom domain. */
export function withBase(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}

export function tripRecapUrl(slug: string): string {
  return withBase(`trips/${slug}/recap/`);
}
