import liste from './videos.json';
/** Vidéos de présentation : produit → fichier de public/videos. Seuls « src », « l », « h » et « s » sont nécessaires.
 *  Pour ajouter une vidéo : déposer le .mp4 et son image d'ouverture dans public/videos, puis ajouter sa ligne dans videos.json. */
export interface Etape { /** Seconde de début. */ t: number; n: string; p?: string }
export interface Video {
  src: string; affiche: string;
  /** Largeur et hauteur de l'image, durée en secondes. */
  l: number; h: number; s: number;
  /** D'où viennent les images. Affiché sous la vidéo. */
  note?: string;
  /** Moments de la vidéo : boutons sous le lecteur et sous-titres. */
  etapes?: Etape[];
}
export const VIDEOS = liste as Record<string, Video>;
export const duree = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
