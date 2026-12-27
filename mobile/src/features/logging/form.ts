import { Ex, Lift, Pref } from "../../types/model";
import { display } from "../../services/analytics";
import { load } from "../../services/progression";
export type RowData = {
  id: string;
  w: string;
  r: string;
  warm: boolean;
  original?: Lift;
};
export const blank = (id: string): RowData => ({
  id,
  w: "",
  r: "",
  warm: false,
});
export const rowFor = (s: Lift, e: Ex, p: Pref): RowData => ({
  id: s.id,
  w: display(p, e).val(load(s)),
  r: String(s.reps),
  warm: s.set_type === "warmup",
  original: s,
});
export function toSets(rows: RowData[], e: Ex, p: Pref, log: string) {
  const d = display(p, e),
    body = e.exercise_type === "Bodyweight",
    assist = e.exercise_type === "Assisted";
  return rows
    .filter((x) => x.r || (!body && x.w))
    .map((x, i): Lift => {
      const value = body
        ? 0
        : x.original && x.w === d.val(load(x.original))
          ? load(x.original)
          : d.parse(x.w);
      if (
        !/^\d+$/.test(x.r) ||
        +x.r < 1 ||
        (!body && (!/^\d+([.,]\d+)?$/.test(x.w) || value <= 0))
      )
        throw Error("Complete the weight and reps for each entered set.");
      return {
        id: x.id,
        set_number: i + 1,
        exercise_log_id: log,
        reps: +x.r,
        weight_kg: assist ? 0 : value,
        set_type: x.warm ? "warmup" : "working",
        additional_weight: e.exercise_type === "Weighted" ? value : 0,
        assistance_weight: assist ? value : 0,
        notes: x.original?.notes ?? "",
      };
    });
}
