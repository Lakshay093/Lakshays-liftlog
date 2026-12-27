import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { Alert, View } from "react-native";
import { ArrowUp, ArrowDown, Trash2, Plus } from "lucide-react-native";
import {
  Button,
  Card,
  Chips,
  Field,
  Hint,
  Icon,
  Row,
  Screen,
  Section,
  T,
  confirm,
  styles,
  useBook,
} from "@/components/ui";
import { Days } from "@/features/routines/Days";
import { change, plan, useStore } from "@/stores/logbook";
import { Ex, Item, Routine, target, upsert } from "@/types/model";
import { display } from "@/services/analytics";
import { range } from "@/utils/date";
export default function Edit() {
  const { id, program } = useLocalSearchParams<{
      id?: string;
      program?: string;
    }>(),
    { b, p } = useBook();
  const [r, set] = useState<Routine>(
    () =>
      b.routines.find((x) => x.id === id) ?? {
        id: randomUUID(),
        name: "",
        program_id: program ?? null,
        exercise_order: b.routines.length + 1,
        training_days: [],
        is_favorite: false,
      },
  );
  const format = (it: Item) => {
    const d = display(
      p,
      b.exercises.find((e) => e.id === it.exercise_id),
    );
    return {
      it,
      reps: it.target_reps.join(", "),
      weights: it.target_weights
        .map((v) => (v === null ? "" : d.val(v)))
        .join(", "),
      inc: d.val(it.weight_increment),
    };
  };
  const [rows, update] = useState(() =>
      b.routine_exercises
        .filter((x) => x.routine_id === id)
        .sort((a, b) => a.position - b.position)
        .map(format),
    ),
    [q, search] = useState(""),
    [show, toggle] = useState(false);
  function add(e: Ex) {
    update([
      ...rows,
      format({
        id: randomUUID(),
        exercise_id: e.id,
        routine_id: r.id,
        position: rows.length,
        target_sets: e.default_sets,
        target_reps: range(e.default_sets).map(
          () => e.min_reps + "-" + e.max_reps,
        ),
        target_weights: range(e.default_sets).map(() => null),
        weight_increment: e.weight_increment,
      }),
    ]);
    toggle(false);
    search("");
  }
  function move(i: number, j: number) {
    const copy = rows.slice();
    [copy[i], copy[j]] = [copy[j], copy[i]];
    update(copy);
  }
  async function save(copy = false) {
    try {
      const routine = copy
        ? {
            ...r,
            id: randomUUID(),
            name: r.name + " copy",
            exercise_order: b.routines.length + 1,
          }
        : r;
      const items = rows.map(({ it, reps, weights, inc }, position) => {
        const d = display(
          p,
          b.exercises.find((x) => x.id === it.exercise_id),
        );
        const target_reps = reps
            .toLowerCase()
            .split(",")
            .map((v) => v.trim()),
          values = weights.split(",").map((v) => v.trim());
        if (
          !target_reps.every((v) => target.safeParse(v).success) ||
          !(d.parse(inc) > 0) ||
          values.slice(target_reps.length).some(Boolean)
        )
          throw Error(
            "Enter one rep target per set, matching weights and a positive increment.",
          );
        const target_weights = target_reps.map((_, i) =>
          !values[i]
            ? null
            : it.target_weights[i] != null &&
                values[i] === d.val(it.target_weights[i]!)
              ? it.target_weights[i]
              : d.parse(values[i]),
        );
        if (
          target_weights.some(
            (x) => x !== null && (!Number.isFinite(x) || x < 0),
          )
        )
          throw Error("Invalid weight");
        return {
          ...it,
          id: copy ? randomUUID() : it.id,
          routine_id: routine.id,
          position,
          target_reps,
          target_weights,
          target_sets: target_reps.length,
          weight_increment:
            inc === d.val(it.weight_increment)
              ? it.weight_increment
              : d.parse(inc),
        };
      });
      if (
        await change((b) => {
          upsert(b.routines, routine);
          b.routine_exercises = [
            ...b.routine_exercises.filter((x) => x.routine_id !== routine.id),
            ...items,
          ];
        })
      )
        router.back();
    } catch (e) {
      Alert.alert("Check routine", (e as Error).message);
    }
  }
  return (
    <Screen back title={id ? "Edit routine" : "New routine"}>
      <Field
        label="Routine name"
        value={r.name}
        onChangeText={(name) => set({ ...r, name })}
      />
      <Hint>Program</Hint>
      <Chips
        values={["Independent", ...b.programs.map((x) => x.name)]}
        value={
          b.programs.find((x) => x.id === r.program_id)?.name ?? "Independent"
        }
        set={(v) =>
          set({
            ...r,
            program_id: b.programs.find((x) => x.name === v)?.id ?? null,
          })
        }
      />
      <Hint>Specific days · Leave blank for flexible scheduling</Hint>
      <Days
        days={r.training_days}
        set={(training_days) => set({ ...r, training_days })}
      />
      <Section title="Exercises" />
      <Hint>
        One target per set, separated by commas. Use 6-8 for a range or max for
        maximum reps. Leave weights blank to decide later.
      </Hint>
      {rows.map((x, i) => {
        const e = b.exercises.find((e) => e.id === x.it.exercise_id)!,
          d = display(p, e);
        function patch(v: Partial<typeof x>) {
          update(rows.map((y, j) => (j === i ? { ...y, ...v } : y)));
        }
        return (
          <Card key={x.it.id}>
            <Row style={{ gap: 3 }}>
              <T bold style={styles.grow}>
                {i + 1}. {e.name}
              </T>
              <Icon
                icon={ArrowUp}
                label="Move up"
                disabled={!i}
                onPress={() => move(i, i - 1)}
              />
              <Icon
                icon={ArrowDown}
                label="Move down"
                disabled={i === rows.length - 1}
                onPress={() => move(i, i + 1)}
              />
              <Icon
                icon={Trash2}
                label="Remove"
                onPress={() =>
                  confirm("Remove exercise from template?", () =>
                    update(rows.filter((y) => y !== x)),
                  )
                }
              />
            </Row>
            <Field
              label={"Reps · " + x.reps.split(",").length + " sets"}
              value={x.reps}
              onChangeText={(reps) => patch({ reps })}
            />
            {e.exercise_type !== "Bodyweight" && (
              <>
                <Field
                  label={"Weights · " + d.u + (d.m === 2 ? " each" : "")}
                  value={x.weights}
                  onChangeText={(weights) => patch({ weights })}
                />
                <Field
                  keyboardType="decimal-pad"
                  label={"Increment · " + d.u}
                  value={x.inc}
                  onChangeText={(inc) => patch({ inc })}
                />
              </>
            )}
          </Card>
        );
      })}
      <Button
        icon={Plus}
        label={show ? "Close picker" : "Add exercise"}
        onPress={() => toggle(!show)}
      />
      {show && (
        <>
          <Field
            autoFocus
            placeholder="Search exercises"
            value={q}
            onChangeText={search}
          />
          {b.exercises
            .filter(
              (e) =>
                !e.is_archived &&
                !rows.some((x) => x.it.exercise_id === e.id) &&
                e.name.toLowerCase().includes(q.toLowerCase()),
            )
            .map((e) => (
              <Button key={e.id} label={e.name} onPress={() => add(e)} />
            ))}
        </>
      )}
      <Button
        label="Save routine"
        disabled={!r.name.trim()}
        kind="main"
        onPress={() => save()}
      />
      {id && (
        <>
          <Button label="Duplicate routine" onPress={() => save(true)} />
          <Button
            kind="danger"
            label="Delete routine"
            onPress={() =>
              confirm(
                "Delete routine?",
                async () => {
                  if (
                    await change((b) => {
                      b.routines = b.routines.filter((x) => x.id !== id);
                      b.routine_exercises = b.routine_exercises.filter(
                        (x) => x.routine_id !== id,
                      );
                      b.exercise_logs.forEach((x) => {
                        if (x.routine_id === id) x.routine_id = null;
                      });
                    })
                  ) {
                    for (const [day, x] of Object.entries(
                      useStore.getState().plans,
                    ))
                      if (x.routine === id) await plan(day);
                    router.back();
                  }
                },
                "Saved exercises are retained.",
              )
            }
          />
        </>
      )}
    </Screen>
  );
}
