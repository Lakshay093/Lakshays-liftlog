import { router } from "expo-router";
import { View, Pressable, ScrollView } from "react-native";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Dumbbell,
  Layers3,
  CloudCheck,
  CloudOff,
} from "lucide-react-native";
import {
  Button,
  Card,
  Hint,
  Icon,
  Metrics,
  Row,
  Screen,
  Section,
  T,
  styles,
  useBook,
  logPath,
  progressPath,
  confirm,
} from "@/components/ui";
import { Chart } from "@/components/chart";
import { Training } from "@/features/dashboard/Training";
import { scheduled } from "@/features/routines/load";
import { useLoad } from "@/features/routines/useLoad";
import { plan, useStore } from "@/stores/logbook";
import { iso, week, weekdays, shift, range, fmt, date } from "@/utils/date";
import { totals, streak, sum, display } from "@/services/analytics";
export default function Home() {
  const { c, p, b, a, day, w, val, u } = useBook(),
    { plans, cache, status } = useStore(),
    load = useLoad();
  const today = iso(),
    start = week(day),
    days = range(7).map((i) => shift(start, i)),
    hour = new Date().getHours();
  const choose = (d: string) => useStore.setState({ day: d });
  const records = a.records.filter((x) => x.log_date === day),
    pending =
      plans[day]?.items.filter(
        (x) => !records.some((r) => r.exercise_id === x.exercise_id),
      ) ?? [];
  const routine = b.routines.find(
    (x) =>
      x.id === plans[day]?.routine ||
      (!plans[day] && records.some((r) => r.routine_id === x.id)),
  );
  const history = a.valid.filter((x) => x.log_date <= today),
    weekData = history.filter((x) => days.includes(x.log_date));
  const stats = totals(weekData),
    before = totals(
      history.filter(
        (x) => x.log_date >= shift(start, -7) && x.log_date < start,
      ),
    );
  const frequent = new Map<string, number>();
  history.forEach((x) =>
    frequent.set(x.exercise_id, (frequent.get(x.exercise_id) ?? 0) + 1),
  );
  const quick = b.exercises
    .filter((e) => !e.is_archived && (e.is_favorite || frequent.has(e.id)))
    .sort(
      (a, b) =>
        Number(b.is_favorite) - Number(a.is_favorite) ||
        (frequent.get(b.id) ?? 0) - (frequent.get(a.id) ?? 0),
    )
    .slice(0, 8);
  const due = scheduled(b, day),
    routines = [
      ...new Set([...due, ...b.routines.filter((x) => x.is_favorite)]),
    ];
  const run = streak(history),
    synced = status === "Synced" && !cache?.queue.length;
  const improvements = history
    .filter((x) => x.pr)
    .slice(-4)
    .reverse();
  return (
    <Screen>
      <Row>
        <View style={styles.grow}>
          <Hint>
            {date(today)
              .toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })
              .toUpperCase()}
          </Hint>
          <T bold size={23}>
            Good {hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"},{" "}
            {p.display_name.split(" ")[0]}
          </T>
        </View>
        <Icon
          icon={CalendarDays}
          label="History"
          color={c.link}
          onPress={() => router.push("/history")}
        />
      </Row>
      <Card style={{ padding: 10, gap: 5 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <Icon
            icon={ChevronLeft}
            label="Previous week"
            onPress={() => choose(shift(day, -7))}
          />
          <Pressable onPress={() => choose(today)}>
            <T bold>
              {date(day).toLocaleDateString("en-GB", {
                month: "long",
                year: "numeric",
              })}
              {day === today ? "" : "  ·  Today"}
            </T>
          </Pressable>
          <Icon
            icon={ChevronRight}
            label="Next week"
            onPress={() => choose(shift(day, 7))}
          />
        </Row>
        <Row style={{ gap: 3 }}>
          {days.map((x, i) => (
            <Pressable
              key={x}
              accessibilityLabel={fmt(x)}
              onPress={() => choose(x)}
              style={[
                styles.grow,
                styles.center,
                {
                  gap: 6,
                  paddingVertical: 10,
                  borderRadius: 14,
                  backgroundColor: x === day ? c.accent : "transparent",
                  borderWidth: 1,
                  borderColor: x === today ? c.violet : "transparent",
                },
              ]}
            >
              <T size={11} color={x === day ? "white" : c.dim}>
                {weekdays[i]}
              </T>
              <T bold size={17} color={x === day ? "white" : c.text}>
                {+x.slice(-2)}
              </T>
              <View
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: a.days.has(x) ? c.good : "transparent",
                }}
              />
            </Pressable>
          ))}
        </Row>
      </Card>
      <Section title={day === today ? "Today’s training" : fmt(day)}>
        <Pressable
          style={styles.row}
          onPress={() => router.navigate("/settings")}
        >
          {synced ? (
            <CloudCheck size={17} color={c.good} />
          ) : (
            <CloudOff size={17} color={c.warn} />
          )}
          <Hint>
            {synced ? "Synced" : cache?.queue.length ? "On device" : status}
          </Hint>
        </Pressable>
      </Section>
      {routine && (
        <Row>
          <T bold color={c.link} style={styles.grow}>
            {routine.name}
          </T>
          {plans[day] && (
            <Button
              kind="link"
              label="Clear plan"
              onPress={() =>
                confirm(
                  "Clear planned exercises?",
                  () => void plan(day),
                  "Saved sets will stay in place.",
                )
              }
            />
          )}
        </Row>
      )}
      {records.map((r) => (
        <Training key={r.id} r={r} />
      ))}
      {pending.map((x) => {
        const e = b.exercises.find((y) => y.id === x.exercise_id);
        return (
          e && (
            <Pressable key={x.id} onPress={() => router.push(logPath(e.id))}>
              <Card style={styles.row}>
                <View style={styles.grow}>
                  <T bold>{e.name}</T>
                  <Hint>Planned · {x.target_reps.join(" / ")} reps</Hint>
                </View>
                <Plus size={18} color={c.link} />
              </Card>
            </Pressable>
          )
        );
      })}
      {!records.length && !pending.length && (
        <Hint>
          No exercises saved for {day === today ? "today" : fmt(day)}.
        </Hint>
      )}
      <Button
        kind="main"
        icon={Plus}
        label="Add Exercise"
        onPress={() => router.push("/exercise/pick")}
      />
      {routines.length + quick.length > 0 && (
        <>
          <Section title="Quick access" />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10 }}
          >
            {routines.map((r) => (
              <Pressable key={r.id} onPress={() => load(r)}>
                <Card style={{ minWidth: 138, gap: 6 }}>
                  <Layers3 size={20} color={c.link} />
                  <T bold>{r.name}</T>
                  <Hint>
                    {due.includes(r) ? "Scheduled · " : ""}
                    {
                      b.routine_exercises.filter((x) => x.routine_id === r.id)
                        .length
                    }{" "}
                    exercises
                  </Hint>
                </Card>
              </Pressable>
            ))}
            {quick.map((e) => (
              <Pressable key={e.id} onPress={() => router.push(logPath(e.id))}>
                <Card style={{ gap: 6 }}>
                  <Dumbbell size={20} color={c.link} />
                  <T bold>{e.name}</T>
                  <Hint>{e.primary_muscle}</Hint>
                </Card>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
      <Section title="Weekly overview" />
      <Metrics
        labels={[
          "Training days",
          "Volume",
          "Repetitions",
          "Working sets",
          "Heaviest lift",
          "New records",
        ]}
        values={stats.map((v, i) => (i === 1 || i === 4 ? w(v) : v))}
        raw={stats}
        previous={before[0] ? before : undefined}
      />
      <Chart
        bars
        label="Daily volume"
        unit={u}
        data={days.map((day) => ({
          day,
          y: +val(
            sum(
              weekData.filter((x) => x.log_date === day),
              (x) => x.volume,
            ),
          ),
        }))}
      />
      {!!improvements.length && (
        <>
          <Section title="Recent progress" />
          {improvements.map((r) => {
            const d = display(p, r.e),
              f = (n: number) => (r.body ? n + " reps" : d.w(Math.abs(n)));
            return (
              <Pressable
                key={r.id}
                onPress={() => router.push(progressPath(r.e.id))}
              >
                <Card>
                  <T bold>{r.e.name}</T>
                  <T color={c.good}>
                    {f(r.previous!)} → {f(r.score)} {r.assisted ? "assist" : ""}{" "}
                    · +{f(r.score - r.previous!)}
                  </T>
                </Card>
              </Pressable>
            );
          })}
        </>
      )}
      <Section title="Consistency" />
      <Card>
        <T bold>
          {
            history
              .filter((x) => x.log_date >= week(today))
              .reduce((s, x) => s.add(x.log_date), new Set()).size
          }{" "}
          / {p.weekly_goal} days this week
        </T>
        <Hint>
          {run.current} weeks running · Longest {run.longest} weeks
        </Hint>
      </Card>
    </Screen>
  );
}
