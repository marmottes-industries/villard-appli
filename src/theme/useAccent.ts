import { useMemo } from 'react';
import { accent as defaultAccent, colors } from './colors';
import { useProperties } from '@/src/stores/properties';

export type Accent = {
  base: string;
  deep: string;
  bg: string;
  onAccent: string;
};

/**
 * Mélange deux couleurs hexadécimales en sRGB. `ratio` est la part de `a`.
 *
 * Le web dérive ses variantes d'accent en `color-mix(in oklab, …)` ; React
 * Native n'a pas d'équivalent, on reste donc sur un mélange linéaire simple.
 * L'écart avec oklab est invisible à ces proportions.
 */
function mix(a: string, b: string, ratio: number): string {
  const parse = (hex: string) => {
    const v = parseInt(hex.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  };
  const [ar, ag, ab] = parse(a);
  const [br, bg, bb] = parse(b);
  const channel = (x: number, y: number) => Math.round(x * ratio + y * (1 - ratio));
  return (
    '#'
    + [channel(ar, br), channel(ag, bg), channel(ab, bb)]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Accent du logement actif, à substituer à la constante `accent` du thème dans
 * tout composant qui teinte une surface primaire.
 *
 * Repli sur le vert par défaut tant qu'aucun logement n'est actif (hydratation,
 * utilisateur sans appartenance) : l'interface ne clignote pas au démarrage.
 */
export function useAccent(): Accent {
  const { activeProperty } = useProperties();
  const hex = activeProperty?.accentHex ?? null;

  return useMemo(() => {
    if (hex === null) return defaultAccent;
    return {
      base: hex,
      deep: mix(hex, '#000000', 0.76),
      bg: mix(hex, colors.card, 0.13),
      onAccent: colors.white,
    };
  }, [hex]);
}
