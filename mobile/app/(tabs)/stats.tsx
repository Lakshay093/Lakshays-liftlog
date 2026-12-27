import { useState } from "react";
import { View, Pressable } from "react-native";
import { router } from "expo-router";
import { CalendarDays } from "lucide-react-native";
import {
  Screen,
  T,
  Row,
  Button,
  Card,
  Field,
  Chips,
  Metrics,
  Section,
  Hint,
  styles,
  useBook,
  progressPath,
} from "@/components/ui";
import { Progress } from "@/features/analytics/Progress";
import { groups } from "@/types/model";
import { iso, fmt, shift, week } from "@/utils/date";
import { display, totals, streak, num, max, sum } from "@/services/analytics";
import { load } from "@/services/progression";
export default function Stats() {
  const [tab, set] = useState("Overview"),
    [window, filter] = useState("7 days"),
    [q, search] = useState("");
  const { a, c, p, w } = useBook(),
    t = totals(a.valid),
    s = streak(a.valid);
  const muscles = groups.map((label) => {
    const all = a.valid.filter(
      (x) =>
        x.e.primary_muscle === label || x.e.secondary_muscles.includes(label),
    );
    const list = all.filter(
      (x) => x.log_date >= shift(iso(), 1 - parseInt(window)),
    );
    return {
      label,
      total: sum(list, (x) => x.sets),
      thisWeek: sum(
        all.filter((x) => x.log_date >= week(iso())),
        (x) => x.sets,
      ),
      volume: w(sum(list, (x) => x.volume)),
      frequency: new Set(list.map((x) => x.log_date)).size,
      last: all.at(-1)?.log_date,
    };
  });
  return (
    <Screen
      title="Stats"
      right={
        <Button
          kind="link"
          label="History"
          icon={CalendarDays}
          onPress={() => router.push("/history")}
        />
      }
    >
      <Chips values={["Overview", "Exercise Progress"]} value={tab} set={set} />
      {tab !== "Overview" ? (
        <Progress />
      ) : (
        <>
          <Metrics
            labels={[
              "Training days",
              "Exercises logged",
              "Working sets",
              "Repetitions",
              "Volume",
              "New records",
              "Days / week",
              "Current streak",
              "Longest streak",
            ]}
            values={[
              t[0],
              a.valid.length,
              t[3],
              t[2],
              w(t[1]),
              t[5],
              num(s.average),
              s.current + " weeks",
              s.longest + " weeks",
            ]}
          />
          <Section title="Personal records" />
          <Field placeholder="Find a record" value={q} onChangeText={search} />
          {!a.best.size && (
            <Hint>Save working sets to see your first results.</Hint>
          )}
          {[...a.best.values()]
            .filter((x) => x.e.name.toLowerCase().includes(q.toLowerCase()))
            .map((r) => {
              const history = a.valid.filter(
                  (x) => x.exercise_id === r.exercise_id,
                ),
                d = display(p, r.e);
              const reps = new Map<number, number>();
              history.forEach((h) =>
                h.work.forEach((s) =>
                  reps.set(load(s), Math.max(reps.get(load(s)) || 0, s.reps)),
                ),
              );
              const result = (n: number) =>
                r.body
                  ? n + " reps"
                  : d.w(Math.abs(n)) + (r.assisted ? " assist" : "");
              return (
                <Pressable
                  key={r.id}
                  onPress={() => router.push(progressPath(r.exercise_id))}
                >
                  <Card>
                    <Row>
                      <T style={styles.grow} bold>
                        {r.e.name}
                      </T>
                      <T bold color={c.good}>
                        {result(r.score)}
                      </T>
                    </Row>
                    <Hint>
                      {fmt(r.log_date)}
                      {r.previous !== null
                        ? " · Previous " +
                          result(r.previous) +
                          " · +" +
                          result(r.score - r.previous)
                        : ""}
                    </Hint>
                    {!r.body && !r.assisted && (
                      <T size={13}>
                        Est. 1RM {d.w(max(history, (x) => x.rm))} · Best volume{" "}
                        {w(max(history, (x) => x.volume))}
                      </T>
                    )}
                    {!r.body && (
                      <Hint>
                        Best reps ·{" "}
                        {[...reps]
                          .sort((a, b) => b[0] - a[0])
                          .map(([k, v]) => d.val(k) + " × " + v)
                          .join("   /   ")}
                      </Hint>
                    )}
                  </Card>
                </Pressable>
              );
            })}
          <Section title="Muscle groups" />
          <Chips
            values={["7 days", "30 days", "90 days"]}
            value={window}
            set={filter}
          />
          <Hint>
            Sets include primary and secondary muscles. Volume uses recorded
            external weight.
          </Hint>
          <Card>
            {muscles.map((x) => (
              <View key={x.label} style={{ gap: 6 }}>
                <Row>
                  <T bold style={styles.grow}>
                    {x.label}
                  </T>
                  <Hint>
                    {x.total} sets · {x.frequency} days · {x.volume}
                  </Hint>
                </Row>
                <View
                  style={{
                    height: 6,
                    backgroundColor: c.raise,
                    borderRadius: 4,
                  }}
                >
                  <View
                    style={{
                      height: 6,
                      borderRadius: 4,
                      width: ((100 * x.total) /
                        Math.max(
                          1,
                          max(muscles, (x) => x.total),
                        ) +
                        "%") as `${number}%`,
                      backgroundColor: c.violet,
                    }}
                  />
                </View>
                <Hint>
                  {x.thisWeek} sets this week · Last{" "}
                  {x.last ? fmt(x.last) : "—"}
                </Hint>
              </View>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}
