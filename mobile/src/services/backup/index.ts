import Papa from "papaparse";
import { z } from "zod";
import { Book, bookSchema, blankExercise, Ex, kinds } from "../../types/model";
import { iso } from "../../utils/date";
export const backup = (book: Book) =>
  JSON.stringify({ format: "liftlog-1", book });
export const restore = (text: string) =>
  z
    .object({ format: z.literal("liftlog-1"), book: bookSchema })
    .parse(JSON.parse(text)).book;
export function csv(b: Book) {
  const headers = [
    "Date",
    "Exercise",
    "Muscle Group",
    "Set No.",
    "Weight (kg)",
    "Reps",
    "Exercise Notes",
    "Body Weight (kg)",
    "Set Type",
    "Equipment",
    "Type",
    "Assistance (kg)",
  ];
  const rows: (string | number)[][] = [headers];
  for (const log of b.exercise_logs) {
    const e = b.exercises.find((e) => e.id === log.exercise_id)!;
    for (const s of b.set_logs.filter((x) => x.exercise_log_id === log.id))
      rows.push([
        log.log_date,
        log.exercise_name_snapshot,
        e.primary_muscle,
        s.set_number,
        s.weight_kg,
        s.reps,
        log.notes,
        "",
        s.set_type,
        e.equipment,
        e.exercise_type,
        s.assistance_weight,
      ]);
  }
  for (const x of b.body_weight_logs)
    rows.push([
      x.recorded_date,
      "",
      "",
      "",
      "",
      "",
      "",
      x.weight_kg,
      "",
      "",
      "",
      "",
    ]);
  return Papa.unparse(rows, { escapeFormulae: true });
}
export function parseDate(value: string, mdy: boolean) {
  let s = value.trim();
  const match = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (match)
    s = [
      match[3],
      match[mdy ? 1 : 2].padStart(2, "0"),
      match[mdy ? 2 : 1].padStart(2, "0"),
    ].join("-");
  if (!z.iso.date().safeParse(s).success || s > iso())
    throw Error("Invalid or future date " + value);
  return s;
}
const number = (s: string) => (/^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN);
const canonical = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[- ]/g, "")
    .replace("hanginglegraises", "hanginglegraise");
export function preview(
  text: string,
  source: Book,
  uuid: () => string,
  mdy = false,
  each = false,
) {
  const parsed = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), {
    skipEmptyLines: "greedy",
    delimiter: ",",
  });
  const [headers, ...rows] = parsed.data;
  if (parsed.errors.length || !headers)
    throw Error("Malformed CSV. Check quotes and separators.");
  const columns = [
    ["date"],
    ["exercise"],
    ["muscle group"],
    ["set no.", "set number", "set no"],
    ["weight (kg)", "weight"],
    ["reps", "repetitions"],
    ["exercise notes"],
    ["body weight (kg)", "body weight"],
    ["set type"],
    ["equipment"],
    ["type"],
    ["assistance (kg)"],
  ];
  const names = headers.map((x) => x.trim().toLowerCase()),
    index = columns.map((options) =>
      names.findIndex((v) => options.includes(v)),
    );
  if (index[0] < 0 || (index[1] < 0 && index[7] < 0))
    throw Error("Expected Date and Exercise or Body Weight columns.");
  const skipped = headers.filter((_, i) => !index.includes(i)),
    b = bookSchema.parse(source),
    errors: string[] = [],
    samples: string[] = [];
  let sets = 0,
    body = 0,
    duplicate = 0,
    empty = 0;
  const weights = new Map(
    b.body_weight_logs.map((x) => [x.recorded_date, x.weight_kg]),
  );
  const logs = new Map(
    b.exercise_logs.map((x) => [x.log_date + x.exercise_id, x]),
  );
  const seen = new Map(
    b.set_logs.map((x) => [x.exercise_log_id + ":" + x.set_number, x]),
  );
  rows.forEach((row, i) => {
    try {
      if (row.length !== headers.length) throw Error("Unexpected column count");
      const [
        date,
        name,
        muscle,
        n,
        w,
        r,
        notes,
        bw,
        type,
        equipment,
        kind,
        assist,
      ] = index.map((j) => row[j]?.trim() ?? "");
      const day = parseDate(date, mdy);
      if (bw) {
        const value = number(bw);
        if (!(value > 0)) throw Error("Invalid body weight");
        if (weights.has(day) && weights.get(day) !== value)
          throw Error("Conflicting body weight on " + day);
        if (!weights.has(day)) {
          weights.set(day, value);
          b.body_weight_logs.push({
            id: uuid(),
            recorded_date: day,
            weight_kg: value,
          });
          body++;
        }
      }
      if (!n && !w && !r) {
        if (!bw) empty++;
        return;
      }
      if (
        !name ||
        !Number.isInteger(number(n)) ||
        +n < 1 ||
        !Number.isInteger(number(r)) ||
        +r < 1
      )
        throw Error("Missing exercise, set number or reps");
      const candidates = b.exercises.filter(
        (x) =>
          canonical(x.name) === canonical(name) &&
          (!equipment || equipment === x.equipment) &&
          (!kind || x.exercise_type === kind),
      );
      if (candidates.length > 1) throw Error("Ambiguous variation for " + name);
      let e: Ex | undefined = candidates[0];
      if (!e) {
        const exercise_type = kind
          ? z.enum(kinds).parse(kind)
          : +w === 0
            ? "Bodyweight"
            : "Load";
        e = {
          ...blankExercise(uuid(), b.user_preferences[0]),
          name,
          primary_muscle: muscle === "Core" ? "Abs" : muscle || "Other",
          equipment:
            equipment ||
            (exercise_type === "Bodyweight" ? "Bodyweight" : "Other"),
          exercise_type,
        };
        b.exercises.push(e);
      }
      const weight =
          number(w || (e.exercise_type === "Bodyweight" ? "0" : "")) *
          (each && e.equipment === "Dumbbells" && index[9] === -1 ? 2 : 1),
        help = number(assist || "0");
      if (
        !Number.isFinite(weight) ||
        !Number.isFinite(help) ||
        (["Load", "Weighted"].includes(e.exercise_type)
          ? weight <= 0
          : weight !== 0) ||
        (e.exercise_type === "Assisted" ? help <= 0 : help !== 0)
      )
        throw Error("Invalid load for " + name);
      const set_type = z.enum(["working", "warmup"]).parse(type || "working");
      const key = day + e.id;
      let log = logs.get(key);
      if (!log) {
        log = {
          id: uuid(),
          exercise_id: e.id,
          routine_id: null,
          exercise_name_snapshot: name,
          log_date: day,
          notes,
        };
        logs.set(key, log);
        b.exercise_logs.push(log);
      }
      if (notes && log.notes !== notes)
        throw Error("Different notes for " + name + " on " + day);
      const setKey = log.id + ":" + Number(n),
        old = seen.get(setKey);
      if (old) {
        if (
          old.weight_kg !== weight ||
          old.reps !== +r ||
          old.assistance_weight !== help ||
          old.set_type !== set_type
        )
          throw Error("Different saved set for " + name + " on " + day);
        duplicate++;
        return;
      }
      const set = {
        id: uuid(),
        exercise_log_id: log.id,
        set_number: +n,
        weight_kg: weight,
        reps: +r,
        set_type,
        additional_weight: e.exercise_type === "Weighted" ? weight : 0,
        assistance_weight: help,
        notes: "",
      };
      seen.set(setKey, set);
      b.set_logs.push(set);
      sets++;
      if (samples.length < 5)
        samples.push(day + " · " + name + " · " + (help || weight) + " × " + r);
    } catch (e) {
      errors.push(
        "Row " + (i + 2) + " · " + (e as Error).message.slice(0, 120),
      );
    }
  });
  return {
    book: bookSchema.parse(b),
    skipped,
    errors,
    samples,
    sets,
    body,
    duplicate,
    empty,
  };
}
