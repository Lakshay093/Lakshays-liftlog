import { useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import { Scale, Calculator, FolderSync, RefreshCw } from "lucide-react-native";
import {
  Button,
  Card,
  Chips,
  Field,
  Hint,
  Row,
  Screen,
  Section,
  T,
  confirm,
  useBook,
} from "@/components/ui";
import { change, resolve, sync, useStore } from "@/stores/logbook";
import { Pref } from "@/types/model";
import { display } from "@/services/analytics";
function Preferences({ p }: { p: Pref }) {
  const [next, set] = useState(p),
    [name, N] = useState(p.display_name),
    [goal, G] = useState(String(p.weekly_goal)),
    [lo, L] = useState(String(p.preferences.min)),
    [hi, H] = useState(String(p.preferences.max));
  const [target, W] = useState(
      p.target_body_weight ? display(p).val(p.target_body_weight) : "",
    ),
    [inc, I] = useState(display(p).val(p.preferences.increment));
  const { parse, u, val } = display(next);
  function switchUnit(unit: Pref["weight_unit"]) {
    if (unit === u) return;
    const prefs = { ...next, weight_unit: unit };
    const convert = display(prefs);
    W(
      target
        ? convert.val(
            p.target_body_weight && target === val(p.target_body_weight)
              ? p.target_body_weight
              : parse(target),
          )
        : "",
    );
    I(
      convert.val(
        inc === val(p.preferences.increment)
          ? p.preferences.increment
          : parse(inc),
      ),
    );
    set(prefs);
  }
  async function save() {
    if (
      !name.trim() ||
      ![+lo, +hi, +goal].every((n) => Number.isInteger(n) && n > 0) ||
      +goal > 7 ||
      +lo > +hi ||
      !(parse(inc) > 0) ||
      (target && !(parse(target) > 0))
    )
      return Alert.alert(
        "Check your values",
        "Use a goal of 1 to 7 days and a valid rep range.",
      );
    if (
      await change((b) => {
        b.user_preferences[0] = {
          ...next,
          display_name: name.trim(),
          weekly_goal: +goal,
          target_body_weight: target
            ? p.target_body_weight && target === val(p.target_body_weight)
              ? p.target_body_weight
              : parse(target)
            : null,
          preferences: {
            ...next.preferences,
            min: +lo,
            max: +hi,
            increment:
              inc === val(p.preferences.increment)
                ? p.preferences.increment
                : parse(inc),
          },
        };
      })
    )
      Alert.alert("Preferences saved");
  }
  return (
    <Card>
      <Field label="Name" value={name} onChangeText={N} />
      <Row>
        <Field
          label={"Target weight · " + u}
          keyboardType="decimal-pad"
          value={target}
          onChangeText={W}
        />
        <Field
          label="Days per week"
          keyboardType="number-pad"
          value={goal}
          onChangeText={G}
        />
      </Row>
      <Hint>Weight unit</Hint>
      <Chips
        values={["kg", "lb"]}
        value={u}
        set={(v) => switchUnit(v as Pref["weight_unit"])}
      />
      <Hint>Theme</Hint>
      <Chips
        values={["Dark", "Light", "System"]}
        value={next.theme}
        set={(v) => set({ ...next, theme: v as Pref["theme"] })}
      />
      <Hint>Dumbbell display · Volume uses combined weight</Hint>
      <Chips
        values={["Per dumbbell", "Combined"]}
        value={next.preferences.each ? "Per dumbbell" : "Combined"}
        set={(v) =>
          set({
            ...next,
            preferences: { ...next.preferences, each: v === "Per dumbbell" },
          })
        }
      />
      <Hint>Defaults for new exercises</Hint>
      <Row>
        <Field
          keyboardType="number-pad"
          label="Min reps"
          value={lo}
          onChangeText={L}
        />
        <Field
          keyboardType="number-pad"
          label="Max reps"
          value={hi}
          onChangeText={H}
        />
        <Field
          keyboardType="decimal-pad"
          label={"Step · " + u}
          value={inc}
          onChangeText={I}
        />
      </Row>
      <Button kind="main" label="Save preferences" onPress={save} />
    </Card>
  );
}
export default function Settings() {
  const { b, p, c, w } = useBook(),
    { cache, status, conflict } = useStore();
  const current = b.body_weight_logs
    .slice()
    .sort((a, b) => a.recorded_date.localeCompare(b.recorded_date))
    .at(-1);
  return (
    <Screen title="Settings">
      <Card>
        <Row>
          <T bold>Supabase</T>
          <T
            color={
              status === "Synced" && !cache?.queue.length ? c.good : c.warn
            }
          >
            {status}
          </T>
        </Row>
        <Hint>
          {cache?.queue.length} pending changes · Last sync{" "}
          {cache?.last ? new Date(cache.last).toLocaleString() : "Never"}
        </Hint>
        {conflict ? (
          <>
            <T color={c.warn}>
              Your other device changed the logbook. Export this device before
              choosing a copy.
            </T>
            <Hint>
              Cloud · {conflict.book.exercise_logs.length} records. Device ·{" "}
              {b.exercise_logs.length} records.
            </Hint>
            <Button
              label="Keep cloud copy"
              onPress={() =>
                confirm("Discard local edits?", () => void resolve(false))
              }
            />
            <Button
              label="Keep device copy"
              onPress={() =>
                confirm(
                  "Replace cloud records?",
                  () => void resolve(true),
                  "This will overwrite changes made on other devices.",
                )
              }
            />
          </>
        ) : (
          <Button
            kind="link"
            icon={RefreshCw}
            label="Sync now"
            onPress={() => void sync()}
          />
        )}
      </Card>
      <Button
        icon={FolderSync}
        label="Export, import & restore"
        onPress={() => router.push("/backup")}
      />
      <Section title="Personal information" />
      <Button
        icon={Scale}
        label={"Body weight" + (current ? " · " + w(current.weight_kg) : "")}
        onPress={() => router.push("/body")}
      />
      <Preferences key={JSON.stringify(p)} p={p} />
      <Button
        label="Calculators"
        icon={Calculator}
        onPress={() => router.push("/calculators")}
      />
    </Screen>
  );
}
