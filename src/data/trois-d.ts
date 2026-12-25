/** Produits visibles en 3D : référence du catalogue → modèle de public/3d, et teinte des matières pour chaque coloris.
 *  Pour ajouter un produit : déposer son fichier dans public/3d (voir tools/3d) puis ajouter sa ligne ici. */
export type Teintes = Record<string, string>;
export interface Trois { m: string; t?: Record<string, Teintes> }

const seagull = (t: Teintes): Trois => ({ m: 'seagull', t: { '*': t } });
export const TROIS: Record<string, Trois> = {
  'RHEA-GMW': { m: 'rhea' }, 'RHEA-GHW': { m: 'rhea-tete' },
  'SEAGULL-MBL-L': seagull({ tissu: '#6f979d', 'tissu-lisse': '#7ba0a6' }),
  'SEAGULL-MG-L': seagull({ tissu: '#7f9a78', 'tissu-lisse': '#8aa583' }),
  'SEAGULL-MW-L': seagull({ tissu: '#a6a8a3', 'tissu-lisse': '#b2b4ae' }),
  'SEAGULL-MB-L': seagull({ tissu: '#3d3e3f', 'tissu-lisse': '#454647', coque: '#3a3c3e' }),
  'Dress-1': { m: 'dress-luge', t: { Bleu: { coque: '#66869a', tissu: '#4c535c' }, Rouge: { coque: '#a5503f', tissu: '#9c4c3c' } } },
  'Dress-4': { m: 'dress-pivotante', t: { Rouge: { coque: '#a5503f', tissu: '#9c4c3c' }, Bleu: { coque: '#66869a', tissu: '#4c535c' } } },
  'Dress-5': { m: 'dress-roulettes', t: { Vert: { coque: '#3f6b5f', tissu: '#456f63' }, Rouge: { coque: '#944839', tissu: '#96493c' }, Bleu: { coque: '#6b95b8', tissu: '#5c7f9c' }, Gris: { coque: '#8b8d8f', tissu: '#77797b' } } },
  'BRIDGE': { m: 'bureau-bridge' }, 'MS-T01-20': { m: 'bureau-ms' }, 'LZ-T04-20': { m: 'bureau-t04' }, 'LZ-T05-16': { m: 'bureau-t05' },
  'LZ-T01-18': { m: 'bureau-t01-18' }, 'LZ-T01-20': { m: 'bureau-t01-20' }, 'LZ-T03-14': { m: 'bureau-t03' },
  'H0-Z01-2-14': { m: 'poste-h0-2' }, 'H0-Z01-4-14': { m: 'poste-h0-4' }, 'H0-Z01-6-14': { m: 'poste-h0-6' },
  'LZ-Z03-2': { m: 'poste-lz-2' }, 'LZ-Z03-4': { m: 'poste-lz-4' }, 'LZ-Z03-6': { m: 'poste-lz-6' },
  'MS-H01-36': { m: 'table-ms-36' }, 'H13-H0136': { m: 'table-h13-36' },
  'LZ-H01, 300 cm': { m: 'table-lz-30' }, 'LZ-H01, 360 cm': { m: 'table-lz-36' },
  'LZ-H03, 300 cm': { m: 'table-biais-30' }, 'LZ-H03, 360 cm': { m: 'table-biais-36' },
  'LZ-H01-30': { m: 'table-biais-30' }, 'LZ-H02-24': { m: 'table-biais-24' },
  'H0-H01-18': { m: 'table-h0-18' }, 'H0-H01-28': { m: 'table-h0-28' },
  'MS-H04': { m: 'tulipe-ms' }, 'H0-H02-08': { m: 'gueridon-h0' }, 'LZ-H05': { m: 'table-lz-ronde' }, 'LZ-H06': { m: 'table-lz-galet' }, 'LZ-H07': { m: 'table-lz-carree' },
  'LZ-G01-24': { m: 'meuble-g01' }, 'LZ-G02-22': { m: 'meuble-g02' }, 'LZ-G03-12': { m: 'meuble-g03' }, 'LZ-G04-12': { m: 'meuble-g04' }, 'LZ-G05-12': { m: 'meuble-g05' },
  'MS-04': { m: 'armoire-ms' }, 'H0-C2': { m: 'caisson-h0' }, 'LZ-C2': { m: 'caisson-lz-c2' }, 'LZ-C1': { m: 'caisson-lz-c1' },
  'CORAL': { m: 'coral', t: { 'Gris sable': { tissu: '#b3afa6' }, Vert: { tissu: '#98a37c' } } },
};
export const teintes = (ref: string, coloris?: string): Teintes | undefined => { const t = TROIS[ref]?.t; return t?.[coloris ?? ''] ?? t?.['*']; };
