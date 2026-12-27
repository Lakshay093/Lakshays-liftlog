import type { Book, Lift, Ex, Unit, Pref } from "../../types/model";
import { distance, iso, shift, week } from "../../utils/date";
export const factor = 2.2046226218;
export const toUnit = (kg: number, u: Unit) => (u === "lb" ? kg * factor : kg);
export const kg = (v: number, u: Unit) => (u === "lb" ? v / factor : v);
export const num = (n: number) => String(+n.toFixed(2));
export const pct = (n: number, p: number) =>
  p > 0 ? ((n - p) / p) * 100 : null;
export const epley = (w: number, r: number) => (r === 1 ? w : w * (1 + r / 30));
export const working = (s: Lift) =>
  s.set_type === "working" &&
  s.weight_kg >= 0 &&
  Number.isFinite(s.weight_kg) &&
  Number.isInteger(s.reps) &&
  s.reps > 0;
export const sum = <T>(a: T[], f: (x: T) => number) =>
  a.reduce((n, x) => n + f(x), 0);
export const max = <T>(a: T[], f: (x: T) => number) =>
  a.reduce((n, x) => Math.max(n, f(x)), 0);
export function display(p: Pref, e?: Ex) {
  const u = p.weight_unit,
    m = e?.equipment === "Dumbbells" && p.preferences.each ? 2 : 1;
  const val = (n: number) => num(toUnit(n / m, u));
  return {
    u,
    val,
    w: (n: number) => val(n) + " " + u,
    parse: (v: string) => kg(Number(v.replace(",", ".")), u) * m,
    m,
  };
}
export const volume = (sets: Lift[]) =>
  sum(sets.filter(working), (s) => s.weight_kg * s.reps);
export function analyze(b: Book) {
  const sets = new Map<string, Lift[]>(),
    ex = new Map(b.exercises.map((x) => [x.id, x]));
  for (const s of b.set_logs) {
    const a = sets.get(s.exercise_log_id) ?? [];
    a.push(s);
    sets.set(s.exercise_log_id, a);
  }
  const records = b.exercise_logs
    .map((l) => {
      const e = ex.get(l.exercise_id)!,
        all = (sets.get(l.id) ?? []).sort(
          (a, b) => a.set_number - b.set_number,
        );
      const work = all.filter(
        (s) => working(s) && (e.exercise_type !== "Load" || s.weight_kg > 0),
      );
      const assisted = e.exercise_type === "Assisted",
        body = e.exercise_type === "Bodyweight";
      const weight =
        assisted && work.length
          ? work.reduce((a, s) => Math.min(a, s.assistance_weight), Infinity)
          : max(work, (s) => s.weight_kg);
      return {
        ...l,
        e,
        all,
        work,
        assisted,
        body,
        weight,
        score: body ? max(work, (s) => s.reps) : assisted ? -weight : weight,
        reps: sum(work, (s) => s.reps),
        sets: work.length,
        volume: volume(work),
        rm: assisted || body ? 0 : max(work, (s) => epley(s.weight_kg, s.reps)),
        pr: false,
        previous: null as number | null,
      };
    })
    .sort((a, b) => a.log_date.localeCompare(b.log_date));
  const valid = records.filter((x) => x.sets > 0);
  const best = new Map<string, (typeof valid)[number]>();
  for (const r of valid) {
    const last = best.get(r.exercise_id);
    if (!last || r.score > last.score) {
      r.previous = last?.score ?? null;
      r.pr = !!last;
      best.set(r.exercise_id, r);
    }
  }
  return { records, valid, best, days: new Set(valid.map((x) => x.log_date)) };
}
export type Rec = ReturnType<typeof analyze>["records"][number];
export const totals = (a: Rec[]) => [
  new Set(a.map((x) => x.log_date)).size,
  sum(a, (x) => x.volume),
  sum(a, (x) => x.reps),
  sum(a, (x) => x.sets),
  max(a, (x) => (x.assisted ? 0 : x.weight)),
  a.filter((x) => x.pr).length,
];
export function streak(a: Rec[], today = iso()) {
  const now = week(today),
    weeks = [
      ...new Set(
        a.filter((x) => x.log_date <= today).map((x) => week(x.log_date)),
      ),
    ].sort();
  let longest = 0,
    n = 0;
  weeks.forEach((d, i) => {
    n = i && shift(weeks[i - 1], 7) === d ? n + 1 : 1;
    longest = Math.max(n, longest);
  });
  const last = weeks.at(-1),
    count = weeks.length ? 1 + distance(weeks[0], now) / 7 : 0;
  return {
    longest,
    current: last && last >= shift(now, -7) ? n : 0,
    average: count
      ? totals(a.filter((x) => x.log_date <= today))[0] / count
      : 0,
  };
}
export function plates(total: number, bar: number, list: number[]) {
  const target = Math.round((total - bar) * 500);
  if (
    !Number.isFinite(target) ||
    target < 0 ||
    target > 5000000 ||
    !list.length ||
    list.some((x) => !Number.isFinite(x) || x <= 0)
  )
    return null;
  const reachable = new Map<number, number[]>([[0, []]]);
  for (const plate of list.sort((a, b) => b - a)) {
    for (const [n, used] of [...reachable]) {
      const next = n + Math.round(plate * 1000);
      if (
        next <= target &&
        (!reachable.has(next) || reachable.get(next)!.length > used.length + 1)
      )
        reachable.set(next, [...used, plate]);
    }
  }
  const best = Array.from(reachable.keys()).reduce((a, v) => Math.max(a, v));
  return { perSide: reachable.get(best)!, actual: bar + best / 500 };
}
