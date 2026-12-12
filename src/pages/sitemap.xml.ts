import type { APIRoute } from 'astro';
import { trips, tripCollection } from '../data/trips';
import { readTripRecap } from '../lib/trip-recaps';
import { tripRecapUrl, withBase } from '../lib/urls';

export const GET: APIRoute = ({ site }) => {
  const paths = [
    withBase(),
    ...tripCollection.map(trip => withBase(`trips/${trip.slug}/`)),
    ...trips.filter(trip => readTripRecap(trip)?.visibility === 'public')
      .map(trip => tripRecapUrl(trip.slug)),
  ];
  const escapeXml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const urls = paths.map(path => `<url><loc>${escapeXml(new URL(path, site).href)}</loc></url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
