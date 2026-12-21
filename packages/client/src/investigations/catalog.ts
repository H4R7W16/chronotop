import { burg, railway } from './plans.js';
import { current } from './current.js';
import type { Comparison } from './comparison.js';

export { burg, railway };
export type Case = typeof burg | typeof railway | Comparison;
export const investigations: readonly Case[] = [burg, railway, current];

export function forModule(moduleId: string | null) {
  return investigations.filter(item => moduleId && item.modules.some(id => id === moduleId));
}

export function findInvestigation(moduleId: string | null, id: string | null) {
  return forModule(moduleId).find(item => item.id === id);
}
