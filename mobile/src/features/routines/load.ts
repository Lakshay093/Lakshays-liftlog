import { Book, Routine } from "../../types/model";
import { iso, date, distance } from "../../utils/date";
export function template(b: Book, r: Routine) {
  return {
    routine: r.id,
    items: b.routine_exercises
      .filter(
        (x) =>
          x.routine_id === r.id &&
          !b.exercises.find((e) => e.id === x.exercise_id)?.is_archived,
      )
      .sort((a, b) => a.position - b.position),
  };
}
export function scheduled(b: Book, day: string) {
  const weekday = date(day).getDay();
  const assigned = b.routines.filter(
    (r) =>
      r.training_days.includes(weekday) &&
      (!r.program_id ||
        b.programs.find((p) => p.id === r.program_id)?.is_active),
  );
  return [
    ...new Set([
      ...assigned,
      ...b.programs
        .filter((p) => p.is_active && p.training_days.includes(weekday))
        .map((p) => {
          const list = b.routines
            .filter(
              (r) =>
                r.program_id === p.id &&
                (!r.training_days.length || r.training_days.includes(weekday)),
            )
            .sort((a, b) => a.exercise_order - b.exercise_order);
          const index =
            Math.floor(distance("2026-12-27", day) / 7) *
              p.training_days.length +
            [...p.training_days].sort().indexOf(weekday);
          return list[((index % list.length) + list.length) % list.length];
        })
        .filter(Boolean),
    ]),
  ];
}
