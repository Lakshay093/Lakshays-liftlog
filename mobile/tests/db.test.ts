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
          preferences: {},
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
