import { z } from "zod";
const id = z.uuid(),
  text = z.string(),
  name = text.trim().min(1),
  flag = z.boolean(),
  count = z.int().positive().max(2147483647),
  positive = z.number().positive(),
  weight = z.number().nonnegative(),
  days = z.array(z.int().min(0).max(6)).max(7);
export const groups = [
  "Chest",
  "Back",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Forearms",
  "Quadriceps",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Abs",
];
export const gear = [
  "Barbell",
  "Dumbbells",
  "Cable",
  "Machine",
  "Bodyweight",
  "Other",
];
export const kinds = ["Load", "Bodyweight", "Weighted", "Assisted"] as const;
export const target = z
  .string()
  .regex(/^(max|[1-9]\d*(-[1-9]\d*)?)$/)
  .refine((v) => !v.includes("-") || +v.split("-")[0] <= +v.split("-")[1]);
const exercise = z
  .object({
    id,
    name,
    primary_muscle: name,
    secondary_muscles: z.array(name),
    equipment: name,
    exercise_type: z.enum(kinds),
    default_sets: count,
    min_reps: count,
    max_reps: count,
    weight_increment: positive,
    is_custom: flag,
    is_favorite: flag,
    is_archived: flag,
    pinned: flag,
  })
  .refine((e) => e.min_reps <= e.max_reps);
const item = z
  .object({
    id,
    routine_id: id,
    exercise_id: id,
    position: z.int().nonnegative(),
    target_sets: count,
    target_reps: z.array(target),
    target_weights: z.array(weight.nullable()),
    weight_increment: positive,
  })
  .refine(
    (e) =>
      e.target_sets === e.target_reps.length &&
      e.target_sets === e.target_weights.length,
  );
const prefs = z.object({
  id,
  display_name: name,
  weight_unit: z.enum(["kg", "lb"]),
  theme: z.enum(["Dark", "Light", "System"]),
  weekly_goal: count.max(7),
  target_body_weight: positive.nullable(),
  preferences: z
    .object({ min: count, max: count, increment: positive, each: flag })
    .refine((p) => p.min <= p.max),
});
export const bookSchema = z
  .object({
    exercises: z.array(exercise),
    programs: z.array(
      z.object({
        id,
        name,
        description: text,
        training_days: days,
        weekly_frequency: count.max(7),
        is_active: flag,
        is_favorite: flag,
      }),
    ),
    routines: z.array(
      z.object({
        id,
        name,
        program_id: id.nullable(),
        exercise_order: z.int(),
        training_days: days,
        is_favorite: flag,
      }),
    ),
    routine_exercises: z.array(item),
    exercise_logs: z.array(
      z.object({
        id,
        exercise_id: id,
        routine_id: id.nullable(),
        exercise_name_snapshot: name,
        log_date: z.iso.date(),
        notes: text,
      }),
    ),
    set_logs: z.array(
      z.object({
        id,
        exercise_log_id: id,
        set_number: count,
        weight_kg: weight,
        reps: count,
        set_type: z.enum(["working", "warmup"]),
        additional_weight: weight,
        assistance_weight: weight,
        notes: text,
      }),
    ),
    body_weight_logs: z.array(
      z.object({ id, weight_kg: positive, recorded_date: z.iso.date() }),
    ),
    user_preferences: z.array(prefs).length(1),
  })
  .superRefine((b, c) => {
    const unique = (a: string[]) => new Set(a).size === a.length;
    const check = (ok: boolean) => {
      if (!ok)
        c.addIssue({
          code: "custom",
          message: "Duplicate or missing reference",
        });
    };
    for (const rows of Object.values(b)) check(unique(rows.map((r) => r.id)));
    const ids = (a: { id: string }[]) => new Set(a.map((r) => r.id));
    const e = ids(b.exercises),
      r = ids(b.routines),
      p = ids(b.programs),
      l = ids(b.exercise_logs);
    check(b.routines.every((x) => !x.program_id || p.has(x.program_id)));
    check(
      b.routine_exercises.every(
        (x) => r.has(x.routine_id) && e.has(x.exercise_id),
      ),
    );
    check(unique(b.routine_exercises.map((x) => x.routine_id + x.position)));
    check(
      b.exercise_logs.every(
        (x) => e.has(x.exercise_id) && (!x.routine_id || r.has(x.routine_id)),
      ),
    );
    check(unique(b.exercise_logs.map((x) => x.exercise_id + x.log_date)));
    check(b.set_logs.every((x) => l.has(x.exercise_log_id)));
    check(unique(b.set_logs.map((x) => x.exercise_log_id + x.set_number)));
    check(unique(b.body_weight_logs.map((x) => x.recorded_date)));
  });
export type Book = z.infer<typeof bookSchema>;
export type Ex = Book["exercises"][number];
export type Lift = Book["set_logs"][number];
export type Entry = Book["exercise_logs"][number];
export type Pref = Book["user_preferences"][number];
export type Item = Book["routine_exercises"][number];
export type Routine = Book["routines"][number];
export type Program = Book["programs"][number];
export type Unit = Pref["weight_unit"];
export type Body = Book["body_weight_logs"][number];
export const tables = Object.keys(bookSchema.shape) as (keyof Book)[];
export function upsert<T extends { id: string }>(rows: T[], row: T) {
  const i = rows.findIndex((x) => x.id === row.id);
  if (i < 0) rows.push(row);
  else rows[i] = row;
}
export function saveEntry(b: Book, entry: Entry, sets: Lift[]) {
  if (
    b.exercise_logs.some(
      (l) =>
        l.exercise_id === entry.exercise_id &&
        l.log_date === entry.log_date &&
        l.id !== entry.id,
    )
  )
    throw Error("That date already has a record for this exercise.");
  b.set_logs = b.set_logs.filter((s) => s.exercise_log_id !== entry.id);
  if (!sets.length) {
    b.exercise_logs = b.exercise_logs.filter((l) => l.id !== entry.id);
    return;
  }
  upsert(b.exercise_logs, entry);
  b.set_logs.push(
    ...sets.map((s, i) => ({
      ...s,
      exercise_log_id: entry.id,
      set_number: i + 1,
    })),
  );
}
export const blankExercise = (id: string, p: Pref): Ex => ({
  id,
  name: "",
  equipment: "Barbell",
  primary_muscle: "Chest",
  secondary_muscles: [],
  default_sets: 3,
  min_reps: p.preferences.min,
  max_reps: p.preferences.max,
  weight_increment: p.preferences.increment,
  exercise_type: "Load",
  is_custom: true,
  is_favorite: false,
  is_archived: false,
  pinned: false,
});
