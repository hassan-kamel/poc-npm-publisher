export const tokens = Object.freeze({
  colorAccent: '#C2410C',
  colorSurface: '#FFF7ED',
  colorInk: '#1C1917',
  radiusMd: 12,
  spaceUnit: 4,
} as const);

export type TokenName = keyof typeof tokens;

export function token(name: TokenName): (typeof tokens)[TokenName] {
  return tokens[name];
}

export function scale(base: number, steps: number): number[] {
  return Array.from({ length: steps }, (_, index) => base * (index + 1));
}
