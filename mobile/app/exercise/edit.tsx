import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import { Alert } from "react-native";
import {
  Button,
  Chips,
  Field,
  Hint,
  Row,
  Screen,
  Section,
  confirm,
  useBook,
  logPath,
  progressPath,
} from "@/components/ui";
import { Ex, blankExercise, gear, groups, kinds, upsert } from "@/types/model";
import { display } from "@/services/analytics";
import { change } from "@/stores/logbook";
export default function EditExercise() {
  const { id } = useLocalSearchParams<{ id: string }>(),
    { b, p } = useBook(),
    old = b.exercises.find((e) => e.id === id);
  const [e, set] = useState(() => old ?? blankExercise(randomUUID(), p)),
    [sets, S] = useState(String(e.default_sets)),
    [lo, L] = useState(String(e.min_reps)),
    [hi, H] = useState(String(e.max_reps)),
    [inc, I] = useState(display(p, e).val(e.weight_increment));
  const used = b.exercise_logs.some((x) => x.exercise_id === e.id),
    d = display(p, e);
  function patch(v: Partial<Ex>) {
    set({ ...e, ...v });
  }
  async function save() {
    if (
      !e.name.trim() ||
      ![+sets, +lo, +hi].every((x) => Number.isInteger(x) && x > 0) ||
      +lo > +hi ||
      !(d.parse(inc) > 0)
    )
      return Alert.alert("Check the name, sets, rep range and increment.");
    if (
      b.exercises.some(
        (x) =>
          x.id !== e.id &&
          x.name.toLowerCase() === e.name.trim().toLowerCase() &&
          x.equipment === e.equipment &&
          x.exercise_type === e.exercise_type,
      )
    )
      return Alert.alert("This variation already exists.");
    if (
      await change((b) =>
        upsert(b.exercises, {
          ...e,
          name: e.name.trim(),
          default_sets: +sets,
          min_reps: +lo,
          max_reps: +hi,
          weight_increment:
            old && inc === d.val(old.weight_increment)
              ? old.weight_increment
              : d.parse(inc),
        }),
      )
    ) {
      old ? router.back() : router.replace(logPath(e.id));
    }
  }
  return (
    <Screen back title={old ? "Edit exercise" : "New exercise"}>
      <Field
        label="Name"
        value={e.name}
        onChangeText={(name) => patch({ name })}
      />
      <Hint>Primary muscle</Hint>
      <Chips
        values={groups}
        value={e.primary_muscle}
        set={(primary_muscle) =>
          patch({
            primary_muscle,
            secondary_muscles: e.secondary_muscles.filter(
              (x) => x !== primary_muscle,
            ),
          })
        }
      />
      <Hint>Secondary muscles</Hint>
      <Chips
        values={groups.filter((x) => x !== e.primary_muscle)}
        value={e.secondary_muscles}
        set={(x) =>
          patch({
            secondary_muscles: e.secondary_muscles.includes(x)
              ? e.secondary_muscles.filter((s) => s !== x)
              : [...e.secondary_muscles, x],
          })
        }
      />
      {used ? (
        <Hint>
          {e.equipment} · {e.exercise_type}. Create another exercise for
          different equipment or loading.
        </Hint>
      ) : (
        <>
          <Hint>Equipment</Hint>
          <Chips
            values={gear}
            value={e.equipment}
            set={(equipment) => {
              const next = {
                ...e,
                equipment,
                exercise_type:
                  equipment === "Bodyweight"
                    ? ("Bodyweight" as const)
                    : ("Load" as const),
              };
              const amount =
                equipment === "Dumbbells"
                  ? 2
                  : equipment === "Barbell" &&
                      ["Quadriceps", "Hamstrings", "Glutes", "Calves"].includes(
                        e.primary_muscle,
                      )
                    ? 5
                    : p.preferences.increment;
              patch(next);
              I(display(p, next).val(amount));
            }}
          />
          <Hint>Type · Weighted and assisted are bodyweight variations</Hint>
          <Chips
            values={kinds}
            value={e.exercise_type}
            set={(x) => patch({ exercise_type: x as Ex["exercise_type"] })}
          />
        </>
      )}
      <Row>
        {[sets, lo, hi].map((v, i) => (
          <Field
            key={i}
            keyboardType="number-pad"
            label={["Sets", "Min reps", "Max reps"][i]}
            value={v}
            onChangeText={[S, L, H][i]}
          />
        ))}
      </Row>
      <Field
        keyboardType="decimal-pad"
        label={"Increment · " + d.u + (d.m === 2 ? " per dumbbell" : "")}
        value={inc}
        onChangeText={I}
      />
      <Button label="Save exercise" kind="main" onPress={save} />
      {old && (
        <>
          <Button
            label="Progress and records"
            onPress={() => router.push(progressPath(e.id))}
          />
          <Button
            label={e.is_archived ? "Unarchive" : "Archive exercise"}
            kind="danger"
            onPress={() =>
              confirm(
                "Change availability?",
                async () => {
                  if (
                    await change((b) => {
                      b.exercises.find((x) => x.id === id)!.is_archived =
                        !e.is_archived;
                    })
                  )
                    router.back();
                },
                "Historical records will be retained.",
              )
            }
          />
        </>
      )}
    </Screen>
  );
}
