import { Vue, type Options } from './vue';
(window as unknown as { OS3DVue: (el: HTMLElement, o: Options) => Vue }).OS3DVue = (el, o) => new Vue(el, o);
