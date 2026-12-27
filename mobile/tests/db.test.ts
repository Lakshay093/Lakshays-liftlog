import { bookSchema, saveEntry } from "../src/types/model";
import { preview } from "../src/services/backup";
import { analyze } from "../src/services/analytics";
import {
  acknowledge,
  enqueue,
  Cache,
} from "../src/services/synchronization/queue";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

test("Postgres enforces registration, RLS, atomic writes and replay protection", async () => {
  const db = new PGlite();
  const id = randomUUID(),
    other = randomUUID(),
    token = randomUUID();
  await db.exec(`create role authenticated; create role anon; create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;
 grant usage on schema auth to authenticated;
 set test.uid='${id}';`);
  for (const file of readdirSync("supabase/migrations").sort())
    await db.exec(readFileSync("supabase/migrations/" + file, "utf8"));
  await db.exec(
    "insert into lift_private.owner(email) values ('owner@example.org')",
  );
  await assert.rejects(
    db.exec(
      `insert into auth.users values ('${other}','other@example.org',now())`,
    ),
    /Registration closed/,
  );
  await db.exec(
    `insert into auth.users values ('${id}','owner@example.org',null); set role authenticated;`,
  );
  await assert.rejects(
    db.query("select read_liftlog(null)"),
    /Private account/,
  );
  await db.exec(
    `reset role; update auth.users set email_confirmed_at=now(); set role authenticated`,
  );
  const initial = (await db.query<any>("select read_liftlog(null) as data"))
    .rows[0].data;
  assert.equal(initial.exercises.length, 43);
  assert.equal(initial.exercise_logs.length, 0);
  assert.equal(initial.routine_exercises.length, 17);
  const batch = {
    user_preferences: {
      put: [
        {
          id: initial.user_preferences[0].id,
          display_name: "Test",
          weekly_goal: 3,
          theme: "Dark",
          weight_unit: "kg",
          preferences: initial.user_preferences[0].preferences,
        },
      ],
    },
  };
  const send = async (
    expected: string | null,
    revision: string,
    changes: unknown,
  ) =>
    (
      await db.query("select sync_liftlog($1,$2,$3) as result", [
        expected,
        revision,
        JSON.stringify(changes),
      ])
    ).rows[0];
  assert.deepEqual(await send(initial.revision, token, batch), {
    result: "ok",
  });
  assert.deepEqual(await send(initial.revision, token, batch), {
    result: "ok",
  });
  assert.deepEqual(await send(null, randomUUID(), batch), {
    result: "conflict",
  });
  await assert.rejects(
    send(token, randomUUID(), {
      body_weight_logs: {
        put: [{ id: randomUUID(), weight_kg: -1, recorded_date: "2026-01-01" }],
      },
    }),
  );
  assert.equal(
    (await db.query<any>("select read_liftlog(null) as data")).rows[0].data
      .revision,
    token,
  );
  const fetchBook = async () =>
    (await db.query<any>("select read_liftlog(null) as data")).rows[0].data;
  const snapshot = await fetchBook();
  let cache: Cache = {
    book: bookSchema.parse(snapshot),
    revision: snapshot.revision,
    queue: [],
    last: "",
  };
  cache = enqueue(
    cache,
    (b) => {
      const incoming = preview(
        "Date,Exercise,Muscle Group,Set No.,Weight (kg),Reps,Body Weight (kg)\n2025-01-01,Bench Press,Chest,1,75,6,70\n2025-01-01,Bench Press,Chest,2,80,5,70",
        b,
        randomUUID,
      );
      Object.assign(b, incoming.book);
    },
    randomUUID(),
  );
  cache = enqueue(
    cache,
    (b) => {
      b.set_logs[0].reps = 8;
    },
    randomUUID(),
  );
  cache = JSON.parse(JSON.stringify(cache));
  while (cache.queue.length) {
    const job = cache.queue[0];
    assert.deepEqual(await send(cache.revision, job.token, job.changes), {
      result: "ok",
    });
    cache = acknowledge(cache, job.token);
  }
  const stored = bookSchema.parse(await fetchBook());
  assert.equal(analyze(stored).valid[0].volume, 1000);
  assert.equal(stored.body_weight_logs.length, 1);
  const deletion = enqueue(
    cache,
    (b) => saveEntry(b, b.exercise_logs[0], []),
    randomUUID(),
  ).queue[0];
  await send(cache.revision, deletion.token, deletion.changes);
  assert.equal((await fetchBook()).set_logs.length, 0);
  await db.exec(`set test.uid='${other}'`);
  assert.equal(
    (await db.query("select * from user_preferences")).rows.length,
    0,
  );
  await assert.rejects(
    db.query("select read_liftlog(null)"),
    /Private account/,
  );
  await assert.rejects(
    db.exec(
      `insert into body_weight_logs(user_id,weight_kg,recorded_date) values('${other}',70,current_date)`,
    ),
    /row-level security/,
  );
  await db.exec("reset role; set role anon");
  await assert.rejects(
    db.query("select * from user_preferences"),
    /permission denied/,
  );
  await db.close();
});
