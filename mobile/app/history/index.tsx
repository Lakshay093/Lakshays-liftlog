import { useState } from "react";
import { View, Pressable } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import {
  useBook,
  Screen,
  Card,
  Button,
  Chips,
  Field,
  Hint,
  Icon,
  T,
  Row,
  styles,
  logPath,
} from "@/components/ui";
import { date, fmt, iso, shift, weekdays, range } from "@/utils/date";
import { useStore } from "@/stores/logbook";
export default function History() {
  const { id } = useLocalSearchParams<{ id?: string }>(),
    { a, b, c, day } = useBook();
  const [month, move] = useState(day.slice(0, 7) + "-01"),
    [picked, pick] = useState(""),
    [q, search] = useState(""),
    [routine, filter] = useState("All routines"),
    [count, more] = useState(25),
    [scope, setScope] = useState("All dates");
  function step(n: number) {
    const d = date(month);
    d.setMonth(d.getMonth() + n);
    move(iso(d));
    pick("");
    setScope("This month");
  }
  function open(d: string, e?: string) {
    useStore.setState({ day: d });
    if (e) router.push(logPath(e));
    else {
      router.dismissAll();
      router.navigate("/");
    }
  }
  const first = date(month).getDay(),
    list = a.records.filter(
      (r) =>
        (!id || r.exercise_id === id) &&
        r.exercise_name_snapshot.toLowerCase().includes(q.toLowerCase()) &&
        (routine === "All routines" ||
          b.routines.find((x) => x.id === r.routine_id)?.name === routine),
    );
  const days = new Set(list.filter((r) => r.sets).map((r) => r.log_date));
  const matches = list
    .filter((r) =>
      picked
        ? r.log_date === picked
        : scope === "All dates" || r.log_date.startsWith(month.slice(0, 7)),
    )
    .reverse();
  return (
    <Screen title="History" back>
      <Field
        value={q}
        onChangeText={search}
        placeholder="Search exercise history"
      />
      <Chips
        values={["All routines", ...new Set(b.routines.map((r) => r.name))]}
        value={routine}
        set={filter}
      />
      <Card>
        <Row style={{ justifyContent: "space-between" }}>
          <Icon
            icon={ChevronLeft}
            label="Previous month"
            onPress={() => step(-1)}
          />
          <T bold>
            {date(month).toLocaleDateString("en-GB", {
              month: "long",
              year: "numeric",
            })}
          </T>
          <Icon
            icon={ChevronRight}
            label="Next month"
            onPress={() => step(1)}
          />
        </Row>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {weekdays.map((x) => (
            <View
              key={x}
              style={[styles.center, { width: "14.28%", height: 26 }]}
            >
              <Hint>{x}</Hint>
            </View>
          ))}
          {range(42).map((i) => {
            const d = shift(month, i - first),
              active = d.startsWith(month.slice(0, 7));
            return (
              <Pressable
                key={i}
                disabled={!active}
                onPress={() => pick(d)}
                style={[
                  styles.center,
                  {
                    width: "14.28%",
                    height: 42,
                    borderRadius: 11,
                    backgroundColor: picked === d ? c.accent : "transparent",
                  },
                ]}
              >
                {active && (
                  <>
                    <T color={picked === d ? "white" : c.text}>
                      {+d.slice(-2)}
                    </T>
                    <View
                      style={{
                        height: 4,
                        width: 4,
                        borderRadius: 2,
                        backgroundColor: days.has(d) ? c.good : "transparent",
                      }}
                    />
                  </>
                )}
              </Pressable>
            );
          })}
        </View>
      </Card>
      <Chips
        values={["All dates", "This month"]}
        value={picked ? "" : scope}
        set={(v) => {
          pick("");
          setScope(v);
        }}
      />
      {picked && (
        <Button label={"Open " + fmt(picked)} onPress={() => open(picked)} />
      )}
      {!matches.length && <Hint>No matching records.</Hint>}
      {matches.slice(0, count).map((r) => (
        <Pressable key={r.id} onPress={() => open(r.log_date, r.exercise_id)}>
          <Card>
            <T bold>{r.exercise_name_snapshot}</T>
            <Hint>
              {fmt(r.log_date)} · {r.sets} sets · {r.reps} reps
            </Hint>
            {r.notes && <Hint>{r.notes}</Hint>}
          </Card>
        </Pressable>
      ))}
      {matches.length > count && (
        <Button label="Show more" onPress={() => more(count + 25)} />
      )}
    </Screen>
  );
}
