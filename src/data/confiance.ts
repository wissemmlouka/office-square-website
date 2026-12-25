import { config } from '../config';
/** Partenaires et avis repris tels quels de la page d'accueil d'office-square.tn (relevé du 25/12/2026). Ne rien ajouter ici sans l'accord écrit de la personne ou de la marque. */
export interface Partenaire {
  nom: string;
  /** Logo blanc sur fond transparent, dans public/marques. Sans logo, le nom s'affiche. */
  logo?: string; l?: number; h?: number;
  /** Hauteur affichée, pour que les logos paraissent de même taille. */
  taille?: number;
  /** Photo d'un produit de la marque : les trois premiers partenaires qui en ont une sont mis en avant. */
  photo?: string; alt?: string; pos?: string; fond?: string;
  /** Adresse à ouvrir. Sans elle, la recherche sur le nom du fabricant. */
  lien?: string;
  /** Fictif, montré seulement dans la maquette et signalé « Exemple ». */
  exemple?: boolean;
}
export interface Avis {
  nom: string; qui: string;
  /** Note sur 5, telle que donnée par le client. */
  note: number;
  /** Texte exact. La première phrase est mise en avant. */
  texte: string[];
  /** Facultatif : produit concerné, date (AAAA-MM), portrait dans public/avis. */
  produit?: string; date?: string; portrait?: string;
  /** Fictif, montré seulement dans la maquette et signalé « Exemple ». Ne compte pas dans la note moyenne. */
  exemple?: boolean;
}
export const partenaires: Partenaire[] = [
  { nom: 'Diemme', logo: 'diemme.webp', l: 420, h: 72, taille: 25, photo: '4303', alt: 'Fauteuil Musa en cuir vert', fond: '#dfe3d6' },
  { nom: 'About Office', logo: 'about-office.webp', l: 420, h: 125, taille: 42, photo: '4427', alt: 'Bureau de direction Bold 58 devant une baie vitrée', pos: '50% 100%' },
  { nom: 'Silen', logo: 'silen.webp', l: 420, h: 144, taille: 36, photo: '3954', alt: 'Cabine Silen Space 1.5 dans un bureau', pos: '78% 50%', lien: '/produit/cabine-silen/' },
];
export const temoignages: Avis[] = [
  {
    nom: 'Mohamed Njeh', qui: 'Designer global', note: 5,
    texte: ['Suivant ma première expérience avec Office Square, j’ai été particulièrement séduit par leur choix exclusif et original, à la pointe des tendances internationales.', 'Leur mobilier se distingue par un design soigné, des coloris harmonieux et une présence esthétique qui apporte un réel plus à nos espaces bureautiques.', 'Leur offre budgétaire équilibrée — entre haut de gamme et moyen de gamme — rend leurs collections accessibles tout en préservant qualité et élégance.', 'Une belle découverte et un partenaire de confiance pour tout projet d’aménagement contemporain.'],
  },
  {
    nom: 'Mohammed Chakroun', qui: 'The City', note: 5,
    texte: ['Collaborer avec Office Square a été une expérience fluide et inspirante.', 'Leur mobilier offre une réelle cohérence entre design et fonctionnalité.', 'Chaque pièce s’intègre parfaitement dans mon projet d’aménagement, avec une finition soignée et un sens du détail remarquable.'],
  },
];

/** Contenu fictif, pour juger la mise en page avec beaucoup de marques et d'avis. Masqué, sauf avec PUBLIC_EXEMPLES=1. Jamais affiché hors maquette. */
const EXEMPLES = import.meta.env.PUBLIC_EXEMPLES === '1';
const montrer = EXEMPLES && config.maquette;
const photos: [string, string?][] = [['3850'], ['4252'], ['3872', '50% 80%'], ['4747'], ['3443'], ['3853', '50% 60%'], ['3336', '50% 80%'], ['4262'], ['3859', '50% 80%'], ['3865', '60% 80%'], ['3856'], ['4943', '50% 80%']];
const phrases: [string, string[], number][] = [
  ['Texte d’exemple : livraison faite le jour prévu, montage compris.', ['Un vrai client racontera ici son projet en deux ou trois phrases.'], 5],
  ['Texte d’exemple : des sièges confortables, même en fin de journée.', ['Les avis courts gardent la même hauteur que les autres.'], 4],
  ['Texte d’exemple : un avis plus long, pour un aménagement complet.', ['Certains clients écrivent beaucoup : le nombre de postes, les délais, les conseils reçus au showroom, puis le résultat une fois l’équipe installée.', 'La carte coupe alors le texte et propose de lire la suite, pour que la rangée reste régulière et agréable à parcourir.', 'Le texte complet s’ouvre dans un panneau, à la bonne place.'], 5],
  ['Texte d’exemple : bon accueil et réponses claires.', ['Une seule phrase suffit parfois.'], 4.5],
];
export const partenairesAffiches: Partenaire[] = montrer ? [...partenaires, ...photos.map(([photo, pos], i) => ({ nom: `Marque ${i + 4}`, photo, pos, alt: '', exemple: true }))] : partenaires;
export const avisAffiches: Avis[] = montrer ? [...temoignages, ...Array.from({ length: 12 }, (_, i) => { const [a, b, note] = phrases[i % phrases.length]; return { nom: `Client ${i + 3}`, qui: 'Avis fictif', note, texte: [a, ...b], exemple: true }; })] : temoignages;
