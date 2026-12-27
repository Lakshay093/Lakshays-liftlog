import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { randomUUID } from "expo-crypto";
import {
  Button,
  Field,
  Hint,
  Screen,
  Section,
  confirm,
  useBook,
} from "@/components/ui";
import { Days } from "@/features/routines/Days";
import { change } from "@/stores/logbook";
import { upsert } from "@/types/model";
export default function EditProgram() {
  const { b } = useBook(),
    { id } = useLocalSearchParams<{ id: string }>();
  const [p, set] = useState(
    () =>
      b.programs.find((x) => x.id === id) ?? {
        id: randomUUID(),
        name: "",
        description: "",
        is_active: true,
        is_favorite: false,
        training_days: [1, 3, 5],
        weekly_frequency: 3,
      },
  );
  async function save(add = false) {
    if (
      await change((b) =>
        upsert(b.programs, { ...p, weekly_frequency: p.training_days.length }),
      )
    ) {
      if (add)
        router.push({ pathname: "/routines/edit", params: { program: p.id } });
      else router.back();
    }
  }
  const disabled = !p.name.trim() || !p.training_days.length;
  return (
    <Screen title="Program" back>
      <Field
        label="Program name"
        value={p.name}
        onChangeText={(name) => set({ ...p, name })}
      />
      <Field
        label="Description"
        value={p.description}
        onChangeText={(description) => set({ ...p, description })}
      />
      <Hint>Training days · {p.training_days.length} per week</Hint>
      <Days
        days={p.training_days}
        set={(training_days) => set({ ...p, training_days })}
      />
      <Button
        label={p.is_active ? "Scheduled · Tap to hide" : "Show on schedule"}
        onPress={() => set({ ...p, is_active: !p.is_active })}
      />
      <Section title="Routines" />
      <Hint>
        Set the exercise order and targets in each routine. Flexible routines
        alternate on training days.
      </Hint>
      {b.routines
        .filter((r) => r.program_id === p.id)
        .map((r) => (
          <Button
            key={r.id}
            label={r.name}
            onPress={() =>
              router.push({ pathname: "/routines/edit", params: { id: r.id } })
            }
          />
        ))}
      <Button
        disabled={disabled}
        label="Save and add routine"
        onPress={() => save(true)}
      />
      <Button
        disabled={disabled}
        label="Save program"
        kind="main"
        onPress={() => save()}
      />
      {id && (
        <Button
          label="Delete program"
          kind="danger"
          onPress={() =>
            confirm(
              "Delete program?",
              async () => {
                if (
                  await change((b) => {
                    b.programs = b.programs.filter((x) => x.id !== id);
                    b.routines.forEach((r) => {
                      if (r.program_id === id) r.program_id = null;
                    });
                  })
                )
                  router.back();
              },
              "Routines and history will be kept.",
            )
          }
        />
      )}
    </Screen>
  );
}
