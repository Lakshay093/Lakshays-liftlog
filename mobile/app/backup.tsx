import { useMemo, useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import { randomUUID } from "expo-crypto";
import { File, Paths } from "expo-file-system";
import * as Picker from "expo-document-picker";
import { shareAsync } from "expo-sharing";
import { backup, csv, preview, restore } from "@/services/backup";
import {
  Button,
  Card,
  Chips,
  Hint,
  Screen,
  Section,
  T,
  confirm,
  useBook,
} from "@/components/ui";
import { change, useStore } from "@/stores/logbook";
import { iso } from "@/utils/date";
import Storage from "@react-native-async-storage/async-storage";
export default function Backup() {
  const { b, c } = useBook(),
    [input, set] = useState(""),
    [format, mode] = useState("Day first"),
    [each, unit] = useState("Combined");
  const result = useMemo(() => {
    if (!input) return null;
    try {
      if (input.trimStart().startsWith("{"))
        return { kind: "json" as const, book: restore(input) };
      return {
        kind: "csv" as const,
        ...preview(
          input,
          b,
          randomUUID,
          format === "Month first",
          each === "Per dumbbell",
        ),
      };
    } catch (e) {
      return {
        kind: "error" as const,
        message: (e as Error).message.slice(0, 250),
      };
    }
  }, [input, b, format, each]);
  async function share(json: boolean) {
    try {
      const f = new File(
        Paths.cache,
        "liftlog-" + iso() + (json ? ".json" : ".csv"),
      );
      f.create({ overwrite: true });
      f.write(json ? backup(b) : csv(b));
      await shareAsync(f.uri, {
        mimeType: json ? "application/json" : "text/csv",
      });
    } catch (e) {
      Alert.alert("Export failed", (e as Error).message);
    }
  }
  async function choose() {
    try {
      const doc = await Picker.getDocumentAsync({ copyToCacheDirectory: true });
      if (!doc.canceled) set(await new File(doc.assets[0].uri).text());
    } catch (e) {
      Alert.alert("Cannot read file", (e as Error).message);
    }
  }
  async function apply() {
    if (!result || result.kind === "error") return;
    if (result.kind === "csv" && result.errors.length) return;
    if (
      await change((book) => {
        if (JSON.stringify(book) !== JSON.stringify(b))
          throw Error("Data changed. Review the preview again.");
        Object.assign(book, result.book);
        book.user_preferences[0].id = b.user_preferences[0].id;
      })
    ) {
      if (result.kind === "json") {
        const uid = useStore.getState().uid;
        await Storage.multiRemove(
          (await Storage.getAllKeys()).filter(
            (k) => k.startsWith("draft." + uid + ".") || k === "plans." + uid,
          ),
        );
        useStore.setState({ plans: {} });
      }
      set("");
      router.back();
    }
  }
  return (
    <Screen title="Data & backups" back>
      <Hint>
        JSON includes your saved logbook, templates and preferences. CSV uses
        kilograms and combined dumbbell loads. Keep exports private.
      </Hint>
      <Button label="Export JSON" onPress={() => share(true)} />
      <Button label="Export CSV" onPress={() => share(false)} />
      <Section title="Import or restore" />
      <Button label="Choose CSV or JSON" onPress={choose} />
      {result?.kind === "error" && <T color={c.red}>{result.message}</T>}
      {result?.kind === "json" && (
        <Card>
          <T bold>Restore backup</T>
          <Hint>
            {result.book.exercise_logs.length} records ·{" "}
            {result.book.set_logs.length} sets ·{" "}
            {result.book.body_weight_logs.length} weigh-ins
          </Hint>
          <Button
            label="Restore backup"
            kind="danger"
            onPress={() =>
              confirm(
                "Replace this logbook?",
                apply,
                "All existing data, plans and drafts will be replaced. Export a JSON backup first.",
              )
            }
          />
        </Card>
      )}
      {result?.kind === "csv" && (
        <Card>
          <T bold>Import preview</T>
          <Hint>Web export date order</Hint>
          <Chips
            values={["Day first", "Month first"]}
            value={format}
            set={mode}
          />
          <Hint>Web dumbbell weights</Hint>
          <Chips
            values={["Combined", "Per dumbbell"]}
            value={each}
            set={unit}
          />
          <T>
            {result.sets} new sets · {result.body} weigh-ins
          </T>
          <Hint>
            {result.duplicate} duplicate sets · {result.empty} empty rows
          </Hint>
          <Hint>Skipped columns · {result.skipped.join(", ") || "None"}</Hint>
          {result.samples.map((s, i) => (
            <Hint key={i}>{s}</Hint>
          ))}
          {!!result.errors.length && (
            <T color={c.red}>
              Resolve {result.errors.length} errors before importing
            </T>
          )}
          {result.errors.slice(0, 8).map((s, i) => (
            <Hint key={i}>{s}</Hint>
          ))}
          <Button
            label="Import new records"
            kind="main"
            disabled={!!result.errors.length || !(result.sets + result.body)}
            onPress={apply}
          />
        </Card>
      )}
    </Screen>
  );
}
