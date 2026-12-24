export type Cat = 'sieges' | 'bureaux' | 'tables' | 'rangements' | 'lounge' | 'cabine';
export type ColourGroup = 'Noir' | 'Gris' | 'Blanc' | 'Beige' | 'Marron' | 'Bleu' | 'Vert' | 'Jaune' | 'Orange' | 'Rouge' | 'Rose';

export interface Colour {
  /** Nom affiché. */
  name: string;
  group: ColourGroup;
  hex: string;
  /** Photos de ce coloris. Vide : aucune photo fournie, on montre celle de la référence et on le dit. */
  imgs: string[];
}
export type Spec = [label: string, value: string];
export type Facets = Record<string, string | string[] | number | undefined>;

export interface Ref {
  /** Référence fournisseur, reprise telle quelle du catalogue Office Square. */
  ref: string;
  /** Adresse de la fiche actuelle sur office-square.tn (pour les redirections). */
  old: string;
  opts?: Record<string, string>;
  colours?: Colour[];
  imgs?: string[];
  specs?: Spec[];
  dims?: string;
  facets?: Facets;
  /** À confirmer avant de vendre (référence signalée indisponible sur le site actuel). */
  unavailable?: boolean;
}
export interface Family {
  slug: string;
  name: string;
  type: string;
  cat: Cat;
  sub?: string;
  also?: string[];
  line: string;
  text: string;
  specs?: Spec[];
  facets?: Facets;
  refs: Ref[];
  scenes?: string[];
  /** Même collection. */
  kin?: string[];
}
