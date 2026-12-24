import type { Cat } from './types';

export interface Sub { slug: string; name: string; intro: string; image: string }
export interface Category { slug: string; cat: Cat; name: string; short: string; intro: string; image: string; subs: Sub[]; filters: FilterDef[] }
export interface FilterDef { key: string; label: string; values: string[]; subs?: string[]; type?: 'range' }

export const COLOURS = ['Noir', 'Gris', 'Blanc', 'Beige', 'Marron', 'Bleu', 'Vert', 'Jaune', 'Orange', 'Rouge', 'Rose'];
export const LENGTHS: [string, number, number][] = [['Jusqu’à 120 cm', 0, 120], ['140 à 200 cm', 121, 200], ['220 à 300 cm', 201, 300], ['320 à 380 cm', 301, 380], ['Plus de 380 cm', 381, 9999]];

export const categories: Category[] = [
  {
    slug: 'sieges', cat: 'sieges', name: 'Sièges', short: 'Sièges', image: 'h-sieges',
    intro: 'Du poste occupé toute la journée à la chaise du visiteur. Filtrez par réglage : c’est ce qui fait la différence.',
    subs: [
      { slug: 'travail', name: 'Sièges de travail', intro: 'Pour les postes occupés plusieurs heures par jour. Comparez les réglages avant la couleur.', image: '3864' },
      { slug: 'direction', name: 'Fauteuils de direction', intro: 'Cuir, aluminium poli et dossiers hauts pour un bureau de direction ou une salle du conseil.', image: '3205' },
      { slug: 'reunion-accueil', name: 'Réunion et accueil', intro: 'Chaises et fauteuils pour recevoir, attendre ou se réunir une heure.', image: '3872' },
      { slug: 'formation', name: 'Formation', intro: 'Des chaises qui se plient, roulent ou portent une tablette, pour des salles qui changent d’usage.', image: '3426' },
    ],
    filters: [
      { key: 'tete', label: 'Appui-tête', values: ['Avec', 'Sans'], subs: ['travail'] },
      { key: 'bras', label: 'Accoudoirs', values: ['4D', '3D', '2D', 'Fixes', 'Rabattables'], subs: ['travail'] },
      { key: 'lomb', label: 'Soutien lombaire', values: ['Réglable', 'Fixe'], subs: ['travail'] },
      { key: 'coulisse', label: 'Assise coulissante', values: ['Oui'], subs: ['travail'] },
      { key: 'struct', label: 'Structure', values: ['Noire', 'Claire'], subs: ['travail', 'formation'] },
      { key: 'haut', label: 'Dossier', values: ['Haut', 'Moyen'], subs: ['direction'] },
      { key: 'matiere', label: 'Matière', values: ['Cuir'], subs: ['direction', 'reunion-accueil'] },
      { key: 'pied', label: 'Piètement', values: ['4 pieds', 'Luge', '4 branches', 'Roulettes'], subs: ['reunion-accueil'] },
      { key: 'accoudoirs', label: 'Accoudoirs', values: ['Avec', 'Sans'], subs: ['reunion-accueil'] },
      { key: 'pliante', label: 'Pliante', values: ['Oui'], subs: ['formation'] },
      { key: 'tablette', label: 'Tablette écritoire', values: ['Oui'], subs: ['formation'] },
      { key: 'couleur', label: 'Couleur', values: COLOURS },
    ],
  },
  {
    slug: 'bureaux', cat: 'bureaux', name: 'Bureaux', short: 'Bureaux', image: '5172',
    intro: 'Un poste pour une personne, un îlot pour six, un bureau pour recevoir. Les dimensions sont dès la liste.',
    subs: [
      { slug: 'individuels', name: 'Bureaux individuels', intro: 'De 140 à 225 cm, avec leur rangement.', image: '5199' },
      { slug: 'direction', name: 'Bureaux de direction', intro: 'Bois véritable, laque et aluminium, avec retour et connexions intégrées.', image: '5187' },
      { slug: 'partages', name: 'Postes partagés', intro: 'Deux, trois, quatre ou six places, avec séparateurs en tissu.', image: '5172' },
    ],
    filters: [
      { key: 'places', label: 'Places', values: ['1', '2', '3', '4', '6'] },
      { key: 'longueur', label: 'Longueur', values: LENGTHS.map((l) => l[0]), type: 'range' },
      { key: 'rangement', label: 'Rangement intégré', values: ['Oui'] },
      { key: 'prises', label: 'Prises ou passage de câbles', values: ['Oui'] },
    ],
  },
  {
    slug: 'tables-de-reunion', cat: 'tables', name: 'Tables de réunion', short: 'Tables', image: '5195',
    intro: 'De 80 cm à presque cinq mètres. Commencez par la longueur de votre salle.',
    subs: [],
    filters: [
      { key: 'forme', label: 'Forme', values: ['Rectangulaire', 'Ronde', 'Carrée'] },
      { key: 'longueur', label: 'Longueur', values: LENGTHS.map((l) => l[0]), type: 'range' },
      { key: 'cables', label: 'Passage de câbles', values: ['Oui'] },
    ],
  },
  {
    slug: 'rangements', cat: 'rangements', name: 'Rangements', short: 'Rangements', image: '5167',
    intro: 'Bibliothèques, armoires et caissons, du sol au plafond ou sous le bureau.',
    subs: [],
    filters: [
      { key: 'genre', label: 'Type', values: ['Bibliothèque', 'Armoire', 'Meuble bas', 'Caisson'] },
      { key: 'ferme', label: 'Rangement fermé', values: ['Oui'] },
    ],
  },
  {
    slug: 'accueil-lounge', cat: 'lounge', name: 'Accueil et lounge', short: 'Accueil', image: '3853',
    intro: 'Fauteuils, canapés et tables basses pour attendre, recevoir ou s’isoler un moment.',
    subs: [],
    filters: [
      { key: 'genre', label: 'Type', values: ['Fauteuil', 'Canapé', 'Pouf et tabouret', 'Table basse'] },
      { key: 'couleur', label: 'Couleur', values: COLOURS },
    ],
  },
];
export const bySlug = (slug: string) => categories.find((c) => c.slug === slug);
export const byCat = (cat: Cat) => categories.find((c) => c.cat === cat);
