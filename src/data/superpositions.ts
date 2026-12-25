/** Photos détourées posées exactement là où le même siège se trouve dans la photo d’ambiance. Positions en % de la photo. */
export interface Superposition { scene: string; ratio: number; items: { id: string; alt: string; left: number; top: number; width: number }[] }
export const superpositions: Record<string, Superposition> = {
  rhea: {
    scene: '3861', ratio: 2560 / 1736,
    items: [
      { id: '3221', alt: 'Siège de travail Rhea bleu-gris, vu de trois quarts', left: -1, top: 28.9, width: 44.6 },
      { id: '3226', alt: 'Siège de travail Rhea bleu-gris, vu de dos', left: 23.5, top: 29.6, width: 58.3 },
    ],
  },
};

/** Point à garder visible quand la photo d’ambiance est recadrée (object-position). */
export const cadrages: Record<string, string> = {
  'h-arno': '60% 80%', 'h-ballet': '40% 80%', 'h-lando': '75% 80%', 'h-allen': '10% 80%', '3336': '45% 75%', '3883': '45% 80%', '3849': '50% 80%',
  'h-seagull': '45% 80%', '3870': '50% 90%', '3205': '70% 80%', '3160': '47% 75%', '3873': '50% 80%', '3872': '50% 75%', '3857': '40% 92%',
  '3860': '60% 45%', '3875': '75% 75%', '3750': '50% 80%', '3850': '50% 78%', '3853': '10% 70%', 'h-lounge': '40% 88%',
};
