export type Level = 'sek1' | 'kurs';
export const levels: Record<Level,string> = { sek1: 'Sek I', kurs: 'Kursstufe' };
export type Scope = 'demo' | 'server';
export type Key = (mode: Scope, user: string | undefined, level: Level) => string;

export function workKey(prefix: string, ...parts: string[]): Key {
  return (mode, user, level) => prefix + JSON.stringify([
    mode, mode === 'demo' ? 'local' : user ?? 'anonymous', ...parts, level,
  ]);
}

export interface Step {
  title: string;
  short: string;
  // Accessible names of existing links, kept for keyboard and voice control.
  label?: string;
}
export interface Entry {
  id: string;
  title: string;
  question: string;
  product: string;
  region: string;
  duration: string;
  image: string;
  icon: 'castle' | 'train' | 'bolt';
  button: string;
  action: string;
  modules: readonly [string, ...string[]];
  key: Key;
  visited: 'lastVisited' | 'visited';
  result: 'Kartenblatt' | 'Ergebnisblatt';
  steps: readonly Step[];
}

export type Status = { state: 'open' | 'partial' | 'recorded'; hint: string };
export type Stage<W> = Step & { inspect: (work: W, level: Level) => Status };
export type Inquiry<W> = Omit<Entry, 'steps'> & { steps: readonly Stage<W>[] };

// A checkpoint looks for documented work. It never evaluates historical correctness.
export function check(started: boolean, reflection: string, ...goals: [boolean, string][]): Status {
  const missing = goals.find(([met]) => !met);
  if (!missing) return { state: 'recorded', hint: reflection };
  return { state: started ? 'partial' : 'open', hint: missing[1] };
}
export function review<W>(inquiry: Inquiry<W>, work: W, level: Level) {
  return inquiry.steps.map((step: Stage<W>) => step.inspect(work, level));
}

export function preferredLevel(times: Partial<Record<Level, number>>): Level {
  return (times.kurs ?? 0) > (times.sek1 ?? 0) ? 'kurs' : 'sek1';
}

// The library needs only a location in the work, never an excerpt or a second saved copy.
export function resumePoint(item: Entry, get: (level: Level) => string | null) {
  const times: Partial<Record<Level, number>> = {};
  const steps: Partial<Record<Level, number>> = {};
  for (const level of ['sek1', 'kurs'] as const) {
    try {
      const row = JSON.parse(get(level) ?? 'null');
      const time = row?.[item.visited];
      if (!Number.isFinite(time) || time <= 0 || !Number.isInteger(row.step) || !item.steps[row.step]) continue;
      times[level] = time;
      steps[level] = row.step;
    } catch { /* Missing or blocked storage must not prevent opening a case. */ }
  }
  const level = preferredLevel(times);
  const step = steps[level];
  return step === undefined ? undefined : { level, step };
}
