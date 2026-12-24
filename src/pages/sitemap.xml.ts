import { config } from '../config';
import { categories } from '../data/categories';
import { families } from '../data/catalogue';
import { guides } from '../data/conseils';
export const GET = () => {
  const paths = ['/', ...categories.flatMap((c) => [`/${c.slug}/`, ...c.subs.map((s) => `/${c.slug}/${s.slug}/`)]), ...families.map((f) => `/produit/${f.slug}/`), '/conseils/', ...guides.map((g) => `/conseils/${g.slug}/`), '/projet/', '/showroom/', '/trouver-mon-siege/', '/commander/', '/a-propos/'];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${new URL(p, config.site).href}</loc></url>`).join('')}</urlset>`, { headers: { 'content-type': 'application/xml' } });
};
