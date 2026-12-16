export const regionIds = {
  es: '00000000-0000-0000-0000-000000000004',
  eb: '00000000-0000-0000-0000-000000000005',
} as const;
export type Town = keyof typeof regionIds;
export const townNames = { es: 'Esslingen', eb: 'Ebersbach' };
export const isRailModule = (id?: string | null) => id === regionIds.es || id === regionIds.eb;

export const railTitle = 'Eine Eisenbahn, zwei Geschichten';
export const question = 'Für wen bedeutete die Industrialisierung Fortschritt?';
