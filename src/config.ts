/** Réglages de la boutique. Tout ce qui dépend de l'entreprise se change ici, pas dans les pages. */
const env = (import.meta as any).env ?? {};

export const config = {
  name: 'Office Square',
  /** Tant que « true » : pages non indexées, prix et avis d'exemple possibles, mention dans les messages envoyés. */
  maquette: (env.PUBLIC_MAQUETTE ?? 'true') !== 'false',
  /** Adresse du back-office qui reçoit les demandes (docs/api). Vide : rien n'est envoyé, et le site le dit. */
  apiUrl: String(env.PUBLIC_API_URL ?? '').replace(/\/+$/, ''),
  site: env.PUBLIC_SITE_URL ?? 'https://www.office-square.tn',
  officialSite: 'https://www.office-square.tn/',
  // Coordonnées relevées sur office-square.tn le 25/12/2026, à valider avant mise en ligne.
  phoneDisplay: '+216 29 754 684',
  phone: '+21629754684',
  whatsapp: '21629754684',
  email: 'contact@office-square.tn',
  address: 'Route de La Marsa, à côté de l’école américaine, Tunis',
  hours: [
    { days: 'Lundi au vendredi', open: '9 h à 19 h', schema: 'Mo-Fr 09:00-19:00' },
    { days: 'Samedi', open: '9 h à 18 h', schema: 'Sa 09:00-18:00' },
  ],
  social: [
    { name: 'Instagram', url: 'https://www.instagram.com/office_square.tn/' },
    { name: 'Facebook', url: 'https://www.facebook.com/people/Office-Square/61581172447404/' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/company/office-square-tn' },
  ],
} as const;

if (!config.maquette && !config.apiUrl && typeof process !== 'undefined') console.warn('[Office Square] PUBLIC_API_URL est vide : le bouton « Envoyer ma demande » est retiré, il reste WhatsApp et e-mail.');
