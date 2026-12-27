import { useState } from "react";
import { router } from "expo-router";
import { Pin, History } from "lucide-react-native";
import {
  Button,
  Chips,
  Icon,
  Metrics,
  Row,
  Section,
  T,
  Hint,
  useBook,
  logPath,
} from "../../components/ui";
import { Chart } from "../../components/chart";
import { display, num, pct } from "../../services/analytics";
import { change } from "../../stores/logbook";
import { fmt, iso, shift } from "../../utils/date";
export function Progress({ id }: { id?: string }) {
  const { a, b, c, val, u, p } = useBook(),
    [metric, setMetric] = useState("Weight"),
    [period, setPeriod] = useState("All time");
  const filters: Record<string, number> = {
    "7 days": 7,
    "30 days": 30,
    "3 months": 91,
    "6 months": 183,
    "1 year": 365,
    "All time": 0,
  };
  const ex =
    b.exercises.find((e) => e.id === id) ??
    b.exercises.find((e) => e.pinned) ??
    a.valid.at(-1)?.e;
  const records = a.valid.filter((r) => r.exercise_id === ex?.id),
    start = filters[period] ? shift(iso(), 1 - filters[period]) : "";
  const list = records.filter((r) => r.log_date >= start),
    last = list.at(-1),
    first = list[0],
    best = ex && a.best.get(ex.id);
  const d = display(p, ex),
    body = ex?.exercise_type === "Bodyweight",
    assist = ex?.exercise_type === "Assisted";
  const metrics = body
    ? ["Reps", "Sets"]
    : assist
      ? ["Assistance", "Reps", "Sets"]
      : ["Weight", "Est. 1RM", "Volume", "Reps", "Sets"];
  const m = metrics.includes(metric) ? metric : metrics[0];
  const result = (n: number) => (body ? n + " reps" : d.w(Math.abs(n)));
  const delta = last ? last.score - first.score : 0,
    percent = last
      ? pct(delta + Math.abs(first.score), Math.abs(first.score))
      : null;
  return (
    <>
      <Row>
        <Button
          grow
          label={ex?.name || "Choose an exercise"}
          onPress={() => router.push("/exercise/pick?mode=progress")}
        />
        {ex && (
          <Icon
            icon={Pin}
            label="Pin graph"
            color={ex.pinned ? c.link : c.dim}
            onPress={() =>
              void change((b) => {
                b.exercises.find((e) => e.id === ex.id)!.pinned = !ex.pinned;
              })
            }
          />
        )}
      </Row>
      {ex && (
        <>
          <Hint>
            {ex.primary_muscle} · {ex.equipment}{" "}
            {assist ? " · Less assistance is better" : ""}
          </Hint>
          <Chips values={metrics} value={m} set={setMetric} />
          <Chips values={Object.keys(filters)} value={period} set={setPeriod} />
          <Chart
            key={period + m + ex.id}
            label={m}
            unit={m === "Reps" || m === "Sets" ? "" : u}
            data={list.map((r) => ({
              day: r.log_date,
              y:
                m === "Reps"
                  ? r.reps
                  : m === "Sets"
                    ? r.sets
                    : m === "Volume"
                      ? +val(r.volume)
                      : +d.val(m === "Est. 1RM" ? r.rm : r.weight),
            }))}
          />
          {last && best && (
            <Metrics
              labels={[
                "Start",
                "Current",
                "All-time best",
                "Change",
                "Last logged",
                "Times in range",
              ]}
              values={[
                result(first.score),
                result(last.score),
                result(best.score),
                (delta > 0 ? "+" : delta < 0 ? "−" : "") +
                  result(delta) +
                  (percent === null ? "" : " (" + num(percent) + "%)"),
                fmt(last.log_date),
                list.length,
              ]}
            />
          )}
          <Button
            label="Exercise history"
            icon={History}
            onPress={() =>
              router.push({ pathname: "/history", params: { id: ex.id } })
            }
          />
          {!ex.is_archived && (
            <Button
              kind="main"
              label="Log exercise"
              onPress={() => router.push(logPath(ex.id))}
            />
          )}
        </>
      )}
      <Section title="Pinned graphs" />
      {!b.exercises.some((e) => e.pinned) && (
        <Hint>Tap the pin beside an exercise to keep its graph here.</Hint>
      )}
      {b.exercises
        .filter((e) => e.pinned)
        .map((e) => (
          <Button
            key={e.id}
            label={e.name}
            icon={Pin}
            onPress={() =>
              router.push({
                pathname: "/exercise/progress",
                params: { id: e.id },
              })
            }
          />
        ))}
    </>
  );
}
