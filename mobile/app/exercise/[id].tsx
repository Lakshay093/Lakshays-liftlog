import React, { useState, useRef, useEffect } from "react";
import { Alert, TextInput, View, Pressable } from "react-native";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { randomUUID } from "expo-crypto";
import Storage from "@react-native-async-storage/async-storage";
import {
  Copy,
  Trash2,
  Plus,
  ChartSpline,
  History,
  Check,
} from "lucide-react-native";
import {
  Button,
  Card,
  Day,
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
  progressPath,
} from "@/components/ui";
import { change, useStore } from "@/stores/logbook";
import { saveEntry, Ex } from "@/types/model";
import { display, max } from "@/services/analytics";
import { compare, load, suggest } from "@/services/progression";
import { fmt, iso, range } from "@/utils/date";
import { RowData, blank, rowFor, toSets } from "@/features/logging/form";
type Draft = { day: string; rows: RowData[]; notes: string };
export default function Log() {
  const { id } = useLocalSearchParams<{ id: string }>(),
    { b } = useBook();
  const e = b.exercises.find((x) => x.id === id);
  return e ? (
    <Editor key={id} e={e} />
  ) : (
    <Screen back title="Exercise unavailable" />
  );
}
function Editor({ e }: { e: Ex }) {
  const { a, b, c, p, day } = useBook(),
    { uid, plans } = useStore(),
    d = display(p, e);
  const origin = useRef(day).current;
  const entry = a.records.find(
    (x) => x.log_date === origin && x.exercise_id === e.id,
  );
  const plan =
    plans[origin]?.items.find((x) => x.exercise_id === e.id) ??
    b.routine_exercises.find(
      (x) => x.routine_id === entry?.routine_id && x.exercise_id === e.id,
    );
  const logId = useRef(entry?.id ?? randomUUID()).current;
  const key = [
    "draft",
    uid,
    origin,
    e.id,
    p.weight_unit,
    p.preferences.each,
  ].join(".");
  const [draft, setDraft] = useState<Draft>({
    day: origin,
    notes: entry?.notes ?? "",
    rows: entry
      ? entry.all.map((s) => rowFor(s, e, p))
      : range(plan?.target_sets ?? e.default_sets).map(() =>
          blank(randomUUID()),
        ),
  });
  const [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false);
  const navigation = useNavigation(),
    leaving = useRef(false);
  const refs = useRef<(TextInput | null)[]>([]);
  useEffect(
    () =>
      navigation.addListener("beforeRemove", () => {
        if (!entry || !dirty || busy || leaving.current || draft.day !== origin)
          return;
        try {
          if (toSets(draft.rows, e, p, logId).length) void save(false);
        } catch {
          /* Keep unfinished edits in the local draft. */
        }
      }),
    [navigation, entry, dirty, busy, draft],
  );
  const { rows, notes } = draft,
    body = e.exercise_type === "Bodyweight",
    assist = e.exercise_type === "Assisted";
  const history = a.valid.filter(
    (x) => x.log_date < draft.day && x.exercise_id === e.id,
  );
  const last = history.at(-1),
    { targets, plateau } = suggest(history, e, plan);
  const best = history.reduce<typeof last>(
    (m, x) => (!m || x.score > m.score ? x : m),
    undefined,
  );
  useEffect(() => {
    Storage.getItem(key)
      .then((v) => {
        if (v) {
          setDraft(JSON.parse(v));
          setDirty(true);
        }
        setReady(true);
      })
      .catch(() => Alert.alert("Cannot open draft"));
  }, [key]);
  function update(next: Partial<Draft>) {
    const value = { ...draft, ...next };
    setDirty(true);
    setDraft(value);
    void Storage.setItem(key, JSON.stringify(value)).catch(() =>
      Alert.alert("Draft storage unavailable"),
    );
  }
  function edit(i: number, patch: Partial<RowData>) {
    update({ rows: rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  }
  async function save(close: boolean) {
    if (busy || !ready) return;
    try {
      const sets = toSets(rows, e, p, logId);
      if (!sets.length) throw Error("Enter at least one complete set.");
      if (draft.day > iso()) throw Error("Choose today or an earlier date.");
      setBusy(true);
      const ok = await change((b) =>
        saveEntry(
          b,
          {
            id: logId,
            exercise_id: e.id,
            log_date: draft.day,
            notes,
            exercise_name_snapshot: entry?.exercise_name_snapshot ?? e.name,
            routine_id: entry?.routine_id ?? plan?.routine_id ?? null,
          },
          sets,
        ),
      );
      if (ok) {
        await Storage.removeItem(key);
        setDirty(false);
        if (close) {
          leaving.current = true;
          useStore.setState({ day: draft.day });
          router.dismissAll();
          router.replace("/");
        }
      }
    } catch (err) {
      Alert.alert("Check this record", (err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const help = body
    ? "Reps only"
    : assist
      ? "Assistance"
      : e.exercise_type === "Weighted"
        ? "Added load"
        : e.equipment === "Dumbbells"
          ? p.preferences.each
            ? "Per dumbbell"
            : "Combined weight"
          : "Load";
  let workIndex = 0;
  return (
    <Screen
      back
      title={e.name}
      right={
        <Icon
          label="Progress"
          icon={ChartSpline}
          onPress={() => router.push(progressPath(e.id))}
        />
      }
    >
      <Hint>
        {e.primary_muscle} / {e.equipment} / {help}
      </Hint>
      <Card>
        <Row>
          <T bold style={styles.grow}>
            Previous performance
          </T>
          <Icon
            label="History"
            icon={History}
            onPress={() =>
              router.push({ pathname: "/history", params: { id: e.id } })
            }
          />
        </Row>
        {last ? (
          <>
            <Hint>{fmt(last.log_date)}</Hint>
            <View style={styles.wrap}>
              {last.work.map((s, i) => (
                <T key={i} size={15} bold>
                  {body ? "" : d.val(load(s)) + " × "}
                  {s.reps}
                  {body ? " reps" : ""}
                </T>
              ))}
            </View>
            <Hint>
              Best{" "}
              {body
                ? best!.score + " reps"
                : d.w(best!.weight) + (assist ? " assistance" : "")}{" "}
              {!body && !assist
                ? "    ·    Est. 1RM  " + d.w(max(history, (x) => x.rm))
                : ""}
            </Hint>
            <T size={13} color={c.link} bold>
              Try{" "}
              {targets
                .map(
                  (t) =>
                    (body ? "" : d.val(t.weight) + " × ") +
                    t.reps +
                    (t.upper && t.upper !== t.reps ? "–" + t.upper : ""),
                )
                .join("   /   ")}
            </T>
            {plateau && (
              <T size={12} color={c.warn}>
                Four comparable records without improvement. Try adding a rep or
                reducing the increment.
              </T>
            )}
            <Button
              label="Copy previous sets"
              icon={Copy}
              onPress={() => {
                const copy = () =>
                  update({
                    rows: last.work.map((s) => ({
                      ...rowFor(s, e, p),
                      id: randomUUID(),
                    })),
                  });
                if (rows.some((r) => r.r || r.w))
                  confirm(
                    "Replace the current sets?",
                    copy,
                    "Your current inputs will be replaced.",
                  );
                else copy();
              }}
            />
          </>
        ) : (
          <Hint>No earlier working sets for this exercise.</Hint>
        )}
      </Card>
      <Day day={draft.day} set={(value) => update({ day: value })} />
      {ready && (
        <>
          <Row style={{ gap: 6 }}>
            <View style={{ width: 37 }}>
              <Hint>SET</Hint>
            </View>
            <View style={{ width: 71 }}>
              <Hint>PREV</Hint>
            </View>
            {!body && (
              <View style={styles.grow}>
                <Hint>
                  {assist
                    ? "HELP"
                    : e.exercise_type === "Weighted"
                      ? "ADD"
                      : "LOAD"}{" "}
                  · {d.u}
                </Hint>
              </View>
            )}
            <View style={styles.grow}>
              <Hint>REPS</Hint>
            </View>
            <View style={{ width: 36 }} />
          </Row>
          {rows.map((r, i) => {
            const j = r.warm ? -1 : workIndex++,
              prev = last?.work[j],
              t = targets[j],
              hint = plan?.target_weights[j] ?? t?.weight;
            let delta = 0;
            try {
              const s = toSets([r], e, p, logId)[0];
              if (s && prev) delta = compare(s, prev, assist);
            } catch {}
            return (
              <Row key={r.id} style={{ gap: 6 }}>
                <Pressable
                  accessibilityLabel="Toggle warm-up"
                  onPress={() => edit(i, { warm: !r.warm })}
                  style={[
                    styles.center,
                    {
                      width: 37,
                      height: 46,
                      borderRadius: 11,
                      backgroundColor: c.card,
                    },
                  ]}
                >
                  <T bold color={r.warm ? c.warn : c.text}>
                    {r.warm ? "W" : j + 1}
                  </T>
                </Pressable>
                <T
                  size={12}
                  color={delta > 0 ? c.good : delta < 0 ? c.warn : c.dim}
                  style={{ width: 71 }}
                >
                  {prev
                    ? (body ? "" : d.val(load(prev)) + " × ") + prev.reps
                    : "—"}
                </T>
                {!body && (
                  <View style={styles.grow}>
                    <Field
                      fieldRef={(v) => {
                        refs.current[i * 2] = v;
                      }}
                      accessibilityLabel={"Set " + (i + 1) + " " + help}
                      value={r.w}
                      keyboardType="decimal-pad"
                      onChangeText={(w) => edit(i, { w })}
                      placeholder={hint != null ? d.val(hint) : "—"}
                      returnKeyType="next"
                      onSubmitEditing={() => refs.current[i * 2 + 1]?.focus()}
                      style={{ paddingHorizontal: 5, textAlign: "center" }}
                    />
                  </View>
                )}
                <View style={styles.grow}>
                  <Field
                    fieldRef={(v) => {
                      refs.current[i * 2 + 1] = v;
                    }}
                    accessibilityLabel={"Set " + (i + 1) + " reps"}
                    value={r.r}
                    keyboardType="number-pad"
                    onChangeText={(v) => edit(i, { r: v })}
                    placeholder={plan?.target_reps[j] ?? String(t?.reps ?? "—")}
                    returnKeyType="next"
                    onSubmitEditing={() =>
                      refs.current[i * 2 + (body ? 3 : 2)]?.focus()
                    }
                    style={{ paddingHorizontal: 4, textAlign: "center" }}
                  />
                </View>
                <Icon
                  icon={Trash2}
                  label="Delete set"
                  onPress={() => {
                    const remove = () =>
                      update({ rows: rows.filter((x) => x.id !== r.id) });
                    if (r.r || r.w) confirm("Delete set?", remove);
                    else remove();
                  }}
                />
              </Row>
            );
          })}
          <Hint>
            Tap a set number for warm-up (W). Faint targets are optional.
          </Hint>
          <Row>
            <Button
              grow
              label="Add set"
              icon={Plus}
              onPress={() => update({ rows: [...rows, blank(randomUUID())] })}
            />
            <Button
              grow
              disabled={!rows.length}
              label="Duplicate last"
              icon={Copy}
              onPress={() =>
                update({
                  rows: [
                    ...rows,
                    { ...rows[rows.length - 1], id: randomUUID() },
                  ],
                })
              }
            />
          </Row>
          <Field
            multiline
            label="Exercise notes"
            placeholder="Optional"
            value={notes}
            onChangeText={(notes) => update({ notes })}
          />
          <Button
            icon={Check}
            label={busy ? "Saving…" : "Save Record"}
            disabled={busy}
            kind="main"
            onPress={() => save(true)}
          />
          {dirty && (
            <Button
              kind="link"
              label="Discard draft"
              onPress={() =>
                confirm("Discard unsaved inputs?", async () => {
                  leaving.current = true;
                  await Storage.removeItem(key);
                  router.back();
                })
              }
            />
          )}
        </>
      )}
    </Screen>
  );
}
