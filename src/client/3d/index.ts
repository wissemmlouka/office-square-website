// Point d'entrée de public/3d.js, chargé seulement quand une vue 3D arrive à l'écran.
import infos from '../../data/modeles3d.json';
import { Vue, type Info, type Options } from './vue';
export type Reglages = Omit<Options, 'infos'> & { infos?: Record<string, Info> };
(window as unknown as { OS3DVue: (el: HTMLElement, o: Reglages) => Vue }).OS3DVue = (el, o) => new Vue(el, { infos: infos as unknown as Record<string, Info>, ...o });
