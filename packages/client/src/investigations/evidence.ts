// A work can contain several passages. Shared origin is a positive editorial
// statement. Different origins alone are no guarantee of independence.
export interface Evidence {
  id: string;
  workId: string;
  title: string;
  context: string;
  kind: string;
  text: string;
  citation: string;
  url: string;
  caution?: string;
}

export function sharedOrigins(used: Evidence[]) {
  const groups = new Map<string, Set<string>>();
  for (const ref of used) {
    const ids = groups.get(ref.workId) ?? new Set<string>();
    ids.add(ref.id);
    groups.set(ref.workId, ids);
  }
  return [...groups.values()].filter(ids => ids.size > 1)
    .map(ids => new Intl.ListFormat('de').format(ids));
}
