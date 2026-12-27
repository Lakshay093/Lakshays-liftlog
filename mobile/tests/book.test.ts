import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID as uuid } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import {
  bookSchema,
  blankExercise,
  saveEntry,
  upsert,
  Book,
  Ex,
} from "../src/types/model";
import { iso, shift } from "../src/utils/date";
import {
  analyze,
  display,
  epley,
  kg,
  pct,
  plates,
  streak,
  toUnit,
  totals,
  volume,
} from "../src/services/analytics";
import { suggest } from "../src/services/progression";
import {
  acknowledge,
  disk,
  enqueue,
  Cache,
} from "../src/services/synchronization/queue";
import { scheduled, template } from "../src/features/routines/load";
import { blank, rowFor, toSets } from "../src/features/logging/form";
import { backup, csv, preview, restore } from "../src/services/backup";
function fixture() {
  const dir = "supabase/migrations/",
    src = readFileSync(
      dir + readdirSync(dir).find((f) => f.endsWith("_starter.sql"))!,
      "utf8",
    );
  const data = Object.fromEntries(
    [...src.matchAll(/null::public\.(\w+), \$rows\$([\s\S]+?)\$rows\$/g)].map(
      (m) => [m[1], JSON.parse(m[2])],
    ),
  );
  return bookSchema.parse({
    ...data,
    exercise_logs: [],
    set_logs: [],
    body_weight_logs: [],
  });
}
const bench = (b: Book) => b.exercises.find((e) => e.name === "Bench Press")!;
function log(
  b: Book,
  reps: number[],
  weights: number[],
  date = "2026-01-03",
  e = bench(b),
) {
  const id = uuid();
  const sets = toSets(
    reps.map((r, i) => ({
      ...blank(uuid()),
      r: String(r),
      w: String(weights[i]),
    })),
    e,
    b.user_preferences[0],
    id,
  );
  saveEntry(
    b,
    {
      id,
      exercise_id: e.id,
      exercise_name_snapshot: e.name,
      log_date: date,
      notes: "",
      routine_id: null,
    },
    sets,
  );
  return sets;
}
test("starter counts, schedule, no fabricated history and a new routine", () => {
  const b = fixture();
  const plans = b.routines.map((r) => template(b, r));
  assert.deepEqual(
    plans.map((x) => x.items.length),
    [8, 9],
  );
  const reps = plans.map((x) => x.items.flatMap((i) => i.target_reps));
  assert.deepEqual(
    reps.map((a) => a.length),
    [22, 24],
  );
  assert.deepEqual(
    reps.map((a) => a.reduce((n, r) => n + (Number(r) || 0), 0)),
    [122, 230],
  );
  assert.equal(reps[0].filter((x) => x === "max").length, 3);
  assert.deepEqual(
    ["2026-12-28", "2026-12-30", "2027-01-01", "2027-01-04"].map(
      (d) => scheduled(b, d)[0].name,
    ),
    ["Workout 1", "Workout 2", "Workout 1", "Workout 2"],
  );
  const r = { ...b.routines[0], id: uuid(), name: "Custom" };
  upsert(b.routines, r);
  upsert(b.routine_exercises, {
    ...plans[0].items[0],
    id: uuid(),
    routine_id: r.id,
  });
  assert.equal(template(bookSchema.parse(b), r).items.length, 1);
  assert.equal(analyze(b).days.size, 0);
});
test("Epley, volume, percentage, conversion and non-greedy plate pairs", () => {
  const b = fixture(),
    sets = log(b, [8, 6, 4], [80, 85, 90]);
  assert.equal(volume(sets), 1510);
  assert.equal(epley(100, 1), 100);
  assert.equal(epley(60, 10), 80);
  assert.equal(pct(105, 100), 5);
  assert.equal(pct(4, 0), null);
  assert.equal(toUnit(1, "lb"), 2.2046226218);
  assert.ok(Math.abs(kg(toUnit(82.5, "lb"), "lb") - 82.5) < 1e-12);
  assert.deepEqual(plates(32, 20, [4, 3, 3]), { actual: 32, perSide: [3, 3] });
});
test("new custom exercise, incomplete set validation and warmups", () => {
  const b = fixture(),
    p = b.user_preferences[0],
    e = { ...blankExercise(uuid(), p), name: "Floor Press" };
  upsert(b.exercises, e);
  assert.deepEqual(toSets([blank(uuid())], e, p, uuid()), []);
  assert.throws(() => toSets([{ ...blank(uuid()), w: "60" }], e, p, uuid()));
  const s = log(b, [5], [30], "2026-01-01", e);
  b.set_logs[0].set_type = "warmup";
  assert.equal(analyze(b).valid.length, 0);
  assert.equal(analyze(b).records.length, 1);
  assert.equal(volume([{ ...s[0], reps: 0 }]), 0);
});
test("repetition first and weight progression, plateau and no mutation", () => {
  const b = fixture(),
    e = bench(b);
  log(b, [8, 7, 6], [80, 80, 80]);
  const next = suggest(analyze(b).valid, e);
  assert.deepEqual(
    next.targets.map((x) => x.reps),
    [8, 8, 7],
  );
  assert.equal(next.targets[1].weight, 80);
  for (let i = 0; i < 4; i++)
    log(b, [8, 8, 8], [80, 80, 80], shift("2026-01-04", i));
  const result = suggest(analyze(b).valid, e);
  assert.equal(result.plateau, true);
  assert.equal(result.targets[0].weight, 82.5);
  assert.equal(result.targets[0].reps, 6);
  assert.equal(b.set_logs[0].weight_kg, 80);
});
test("backdated edits, deletion, PR recalculation and streak", () => {
  const b = fixture();
  log(b, [8, 6], [80, 90], "2026-01-12");
  log(b, [6], [85], "2026-01-05");
  const a = analyze(b);
  assert.equal(a.valid[1].previous, 85);
  assert.equal(streak(a.valid, "2026-01-13").current, 2);
  saveEntry(b, b.exercise_logs[0], [b.set_logs[0]]);
  assert.equal(analyze(b).best.get(bench(b).id)?.weight, 85);
  saveEntry(b, b.exercise_logs[1], []);
  assert.equal(totals(analyze(b).valid)[0], 1);
  assert.equal(analyze(b).best.get(bench(b).id)?.pr, false);
});
test("dumbbell precision, assisted and bodyweight variations", () => {
  const b = fixture(),
    p = b.user_preferences[0],
    d = b.exercises.find((x) => x.equipment === "Dumbbells")!;
  const s = log(b, [6], [12.5], "2026-01-03", d)[0];
  assert.equal(s.weight_kg, 25);
  p.weight_unit = "lb";
  assert.equal(
    toSets([rowFor(s, d, p)], d, p, s.exercise_log_id)[0].weight_kg,
    25,
  );
  p.weight_unit = "kg";
  const pull = b.exercises.find((x) => x.name === "Pull-Ups")!;
  log(b, [6], [0], "2026-01-02", pull);
  log(b, [8], [0], "2026-01-03", pull);
  const assist = { ...pull, id: uuid(), exercise_type: "Assisted" as const };
  b.exercises.push(assist);
  log(b, [8], [20], "2026-01-03", assist);
  log(b, [8], [15], "2026-01-04", assist);
  const a = analyze(b);
  assert.equal(a.best.get(pull.id)?.score, 8);
  assert.equal(a.best.get(assist.id)?.previous, -20);
  assert.equal(a.best.get(assist.id)?.volume, 0);
});
test("CSV locale, quoted notes, body-only days, validation, reimport and JSON", () => {
  const raw =
    'Date,Exercise,Muscle Group,Set No.,Weight (kg),Reps,Rest (s),Exercise Notes,Calories (kcal),Body Weight (kg)\n12/01/2025,"Bench Press",Chest,1,80,8,30,"hello, ""there""",1200,72\n13/01/2025,,,,,,,,,73';
  const r = preview(raw, fixture(), uuid);
  assert.deepEqual(r.skipped, ["Rest (s)", "Calories (kcal)"]);
  assert.equal(r.body, 2);
  assert.equal(r.book.exercise_logs[0].log_date, "2025-01-12");
  assert.equal(r.book.exercise_logs[0].notes, 'hello, "there"');
  assert.equal(preview(raw, r.book, uuid).duplicate, 1);
  assert.equal(
    preview(raw.replace("80,8", "85,8"), r.book, uuid).errors.length,
    1,
  );
  assert.equal(preview(raw, fixture(), uuid, true).errors.length, 1);
  assert.equal(preview(csv(r.book), fixture(), uuid).sets, 1);
  assert.deepEqual(restore(backup(r.book)), r.book);
  assert.throws(() => restore('{"format":"liftlog-1","book":{}}'));
});
test("offline restart, journal replay, deletion, interrupted storage write", async () => {
  const data = new Map<string, string>();
  let fail = false;
  const storage = {
    getItem: async (k: string) => data.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      if (fail) throw Error("full");
      data.set(k, v);
    },
    multiSet: async (p: [string, string][]) => {
      for (const [k, v] of p) data.set(k, v);
    },
    multiRemove: async (a: string[]) => {
      a.forEach((k) => data.delete(k));
    },
  };
  const cache: Cache = {
      book: fixture(),
      revision: uuid(),
      queue: [],
      last: "",
    },
    id = uuid();
  const next = enqueue(
    cache,
    (b) => {
      log(b, [8], [80]);
    },
    id,
  );
  await disk(storage, "test").write(next);
  const reload = (await disk(storage, "test").read())!;
  assert.deepEqual(reload, next);
  const pending = enqueue(
    reload,
    (b) => saveEntry(b, b.exercise_logs[0], []),
    uuid(),
  );
  const synced = acknowledge(pending, id);
  assert.equal(synced.queue[0].changes.set_logs?.remove.length, 1);
  assert.equal(synced.book.exercise_logs.length, 0);
  fail = true;
  await assert.rejects(disk(storage, "test").write(synced));
  assert.deepEqual(await disk(storage, "test").read(), next);
});
