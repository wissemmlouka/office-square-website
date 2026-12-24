import { config } from '../config';
export const GET = () => new Response(config.maquette ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nDisallow: /panier/\nDisallow: /commande/\nSitemap: ${new URL('/sitemap.xml', config.site).href}\n`);
