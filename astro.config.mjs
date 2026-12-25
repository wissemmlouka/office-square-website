import { defineConfig } from 'astro/config';
// Sur Cloudflare Pages, l'adresse du site se déduit de celle de la publication : https://<numéro>.<projet>.pages.dev
if (process.env.CF_PAGES_URL && !process.env.PUBLIC_SITE_URL) process.env.PUBLIC_SITE_URL = process.env.CF_PAGES_URL.replace(/^https:\/\/[^.]+\.(?=[^.]+\.pages\.dev)/, 'https://');
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://www.office-square.tn',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  output: 'static',
  build: { inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
});
