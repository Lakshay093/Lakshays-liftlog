import { useState } from "react";
import { randomUUID } from "expo-crypto";
import {
  Button,
  Card,
  Day,
  Field,
  Hint,
  Row,
  Screen,
  Section,
  T,
  confirm,
  styles,
  useBook,
} from "@/components/ui";
import { Chart } from "@/components/chart";
import { fmt, iso, week } from "@/utils/date";
import { change } from "@/stores/logbook";
import { upsert } from "@/types/model";
import { sum } from "@/services/analytics";
export default function Body() {
  const { b, val, w, u, parse } = useBook(),
    logs = b.body_weight_logs
      .slice()
      .sort((a, b) => a.recorded_date.localeCompare(b.recorded_date));
  const [day, pick] = useState(iso()),
    [v, set] = useState("");
  const entry = logs.find((x) => x.recorded_date === day);
  function select(day: string) {
    pick(day);
    set("");
  }
  async function save() {
    if (
      await change((b) =>
        upsert(b.body_weight_logs, {
          id: entry?.id ?? randomUUID(),
          recorded_date: day,
          weight_kg: parse(v),
        }),
      )
    )
      set("");
  }
  return (
    <Screen back title="Body weight">
      <Day day={day} set={select} />
      <Field
        keyboardType="decimal-pad"
        label={"Weight · " + u}
        value={v}
        placeholder={entry ? val(entry.weight_kg) : "Enter weight"}
        onChangeText={set}
      />
      <Button
        label={entry ? "Update weight" : "Record weight"}
        kind="main"
        disabled={!(parse(v) > 0)}
        onPress={save}
      />
      {entry && (
        <Button
          kind="danger"
          label="Delete entry"
          onPress={() =>
            confirm(
              "Delete weight?",
              () =>
                void change((b) => {
                  b.body_weight_logs = b.body_weight_logs.filter(
                    (x) => x.id !== entry.id,
                  );
                }),
            )
          }
        />
      )}
      <Chart
        data={logs.map((x) => ({ day: x.recorded_date, y: +val(x.weight_kg) }))}
        label="Body weight"
        unit={u}
      />
      <Section title="Weekly averages" />
      {[...new Set(logs.map((x) => week(x.recorded_date)))]
        .reverse()
        .map((k) => {
          const rows = logs.filter((x) => week(x.recorded_date) === k);
          return (
            <Card key={k}>
              <T bold>
                {fmt(k)} · {w(sum(rows, (x) => x.weight_kg) / rows.length)}
              </T>
              {rows.map((x) => {
                const prev = logs[logs.indexOf(x) - 1],
                  delta = prev ? x.weight_kg - prev.weight_kg : 0;
                return (
                  <Row key={x.id}>
                    <Button
                      kind="link"
                      label={fmt(x.recorded_date)}
                      onPress={() => select(x.recorded_date)}
                    />
                    <T style={styles.grow}>{w(x.weight_kg)}</T>
                    <Hint>
                      {prev ? (delta > 0 ? "+" : "") + val(delta) : "—"}
                    </Hint>
                  </Row>
                );
              })}
            </Card>
          );
        })}
    </Screen>
  );
}
