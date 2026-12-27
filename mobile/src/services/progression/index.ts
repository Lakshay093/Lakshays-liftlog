import type { Rec } from "../analytics";
import type { Lift, Ex, Item } from "../../types/model";
export const load = (s: Lift) => s.assistance_weight || s.weight_kg;
export function compare(s: Lift, p: Lift, assisted = false) {
  const delta = (load(s) - load(p)) * (assisted ? -1 : 1);
  return Math.sign(delta || s.reps - p.reps);
}
export function suggest(history: Rec[], ex: Ex, item?: Item) {
  const last = history.at(-1);
  if (!last) return { targets: [], plateau: false };
  const recent = history.slice(-4);
  const plateau =
    recent.length === 4 &&
    recent.every(
      (r, i) =>
        !i ||
        (r.sets === recent[0].sets &&
          r.volume <= recent[i - 1].volume &&
          r.rm <= recent[i - 1].rm &&
          r.work.every(
            (s, j) => compare(s, recent[i - 1].work[j], r.assisted) <= 0,
          )),
    );
  const ranges = last.work.map((_, i) => {
    const raw = item?.target_reps[i];
    if (!raw) return [ex.min_reps, ex.max_reps];
    if (raw === "max") return [1, Infinity];
    const [lo, hi] = raw.split("-").map(Number);
    return [lo, hi || lo];
  });
  const increase =
    !last.body &&
    (!item || last.sets >= item.target_sets) &&
    last.work.every((s, i) => s.reps >= ranges[i][1]);
  const inc = item?.weight_increment ?? ex.weight_increment;
  const targets = last.work.map((s, i) => {
    const [lo, hi] = ranges[i],
      weight = Math.max(
        0,
        load(s) + (increase ? (last.assisted ? -inc : inc) : 0),
      );
    return {
      weight,
      reps: increase
        ? lo
        : last.body
          ? s.reps + 1
          : Math.max(s.reps, Math.min(s.reps + 1, hi)),
      upper: increase ? hi : undefined,
    };
  });
  return { targets, plateau };
}
