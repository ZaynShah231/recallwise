// Pure retention maths, kept separate from the database so it can be unit-tested.

const DAY = 86_400_000;

export type SignupRow = { id: string; createdAt: Date };
export type ActivityRow = { userId: string; createdAt: Date };

export type RetentionPoint = { day: number; eligible: number; returned: number; rate: number | null };

/**
 * "Day N retention" = of the users who signed up at least N days ago,
 * the share who were active again on day N or later after signing up.
 */
export function dayNRetention(signups: SignupRow[], activity: ActivityRow[], days: number[], now: Date): RetentionPoint[] {
  const lastActiveDay = new Map<string, number>();
  const signupAt = new Map(signups.map((s) => [s.id, s.createdAt.getTime()]));
  for (const a of activity) {
    const s = signupAt.get(a.userId);
    if (s === undefined) continue;
    const d = Math.floor((a.createdAt.getTime() - s) / DAY);
    if (d > (lastActiveDay.get(a.userId) ?? -1)) lastActiveDay.set(a.userId, d);
  }
  return days.map((n) => {
    const eligible = signups.filter((s) => now.getTime() - s.createdAt.getTime() >= n * DAY);
    const returned = eligible.filter((s) => (lastActiveDay.get(s.id) ?? -1) >= n).length;
    return { day: n, eligible: eligible.length, returned, rate: eligible.length ? returned / eligible.length : null };
  });
}

export type Cohort = { weekStart: string; size: number; weeks: (number | null)[] };

/** Weekly cohorts: for users who signed up in a week, % active in week 1, 2, 3, 4 after signing up. */
export function weeklyCohorts(signups: SignupRow[], activity: ActivityRow[], now: Date, cohortCount = 8, weeksAfter = 4): Cohort[] {
  const startOfWeek = (d: Date) => {
    const day = (d.getUTCDay() + 6) % 7;
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  };
  const activeWeeks = new Map<string, Set<number>>();
  const signupAt = new Map(signups.map((s) => [s.id, s.createdAt.getTime()]));
  for (const a of activity) {
    const s = signupAt.get(a.userId);
    if (s === undefined) continue;
    const w = Math.floor((a.createdAt.getTime() - s) / (7 * DAY));
    if (w < 1) continue;
    if (!activeWeeks.has(a.userId)) activeWeeks.set(a.userId, new Set());
    activeWeeks.get(a.userId)!.add(w);
  }
  const thisWeek = startOfWeek(now).getTime();
  const cohorts: Cohort[] = [];
  for (let i = cohortCount - 1; i >= 0; i--) {
    const start = thisWeek - i * 7 * DAY;
    const end = start + 7 * DAY;
    const members = signups.filter((s) => s.createdAt.getTime() >= start && s.createdAt.getTime() < end);
    const weeks: (number | null)[] = [];
    for (let w = 1; w <= weeksAfter; w++) {
      // A week only counts once every member has fully lived through it.
      // Member who joined at time t is in "week w" during [t + 7w days, t + 7w + 7 days).
      const complete = end + (w + 1) * 7 * DAY <= now.getTime();
      if (!members.length || !complete) weeks.push(null);
      else weeks.push(members.filter((m) => activeWeeks.get(m.id)?.has(w)).length / members.length);
    }
    cohorts.push({ weekStart: new Date(start).toISOString().slice(0, 10), size: members.length, weeks });
  }
  return cohorts;
}

export function activeUsers(activity: ActivityRow[], now: Date, days: number): number {
  const since = now.getTime() - days * DAY;
  return new Set(activity.filter((a) => a.createdAt.getTime() >= since).map((a) => a.userId)).size;
}
