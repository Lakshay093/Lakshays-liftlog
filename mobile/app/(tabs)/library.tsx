import { useState } from "react";
import { View, Pressable } from "react-native";
import { router } from "expo-router";
import { Star, Pencil, Plus, ChartSpline } from "lucide-react-native";
import {
  Button,
  Card,
  Chips,
  Field,
  Icon,
  Hint,
  Screen,
  Row,
  T,
  styles,
  useBook,
  logPath,
  progressPath,
} from "@/components/ui";
import { gear, groups, kinds } from "@/types/model";
import { change } from "@/stores/logbook";
import { useLoad } from "@/features/routines/useLoad";
import { weekdays } from "@/utils/date";
import { display } from "@/services/analytics";
export default function Library() {
  const { b, p, c } = useBook(),
    load = useLoad();
  const [tab, set] = useState("Exercises"),
    [q, search] = useState(""),
    [fav, favorite] = useState(false),
    [muscle, m] = useState("All muscles"),
    [equipment, g] = useState("All equipment"),
    [type, t] = useState("All types"),
    [scope, s] = useState("Available");
  const ex = tab === "Exercises",
    routine = tab === "Routines",
    table = ex ? "exercises" : routine ? "routines" : "programs";
  const list = b[table]
    .filter(
      (x) =>
        (!fav || x.is_favorite) &&
        x.name.toLowerCase().includes(q.toLowerCase()) &&
        (!("equipment" in x) ||
          ((equipment === "All equipment" || equipment === x.equipment) &&
            (muscle === "All muscles" ||
              muscle === x.primary_muscle ||
              x.secondary_muscles.includes(muscle)) &&
            (type === "All types" || type === x.exercise_type) &&
            (scope === "Archived"
              ? x.is_archived
              : !x.is_archived && (scope !== "Custom" || x.is_custom)))),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  function edit(id?: string) {
    router.push({
      pathname: ex
        ? "/exercise/edit"
        : routine
          ? "/routines/edit"
          : "/programs/edit",
      params: id ? { id } : {},
    });
  }
  return (
    <Screen
      title="Library"
      right={
        <Icon
          icon={Plus}
          color={c.link}
          label={"Create " + tab.slice(0, -1)}
          onPress={() => edit()}
        />
      }
    >
      <Chips
        values={["Programs", "Routines", "Exercises"]}
        value={tab}
        set={(v) => {
          set(v);
          search("");
        }}
      />
      <Row>
        <Field
          placeholder={"Search " + tab.toLowerCase()}
          value={q}
          onChangeText={search}
        />
        <Icon
          label="Favorites"
          color={fav ? c.warn : c.dim}
          icon={Star}
          onPress={() => favorite(!fav)}
        />
      </Row>
      {ex && (
        <>
          <Chips
            values={["Available", "Custom", "Archived"]}
            value={scope}
            set={s}
          />
          <Chips values={["All muscles", ...groups]} value={muscle} set={m} />
          <Chips
            values={["All equipment", ...gear]}
            value={equipment}
            set={g}
          />
          <Chips values={["All types", ...kinds]} value={type} set={t} />
        </>
      )}
      {!list.length && (
        <Hint>No matches. Change a filter or use + to create one.</Hint>
      )}
      {list.map((x) => {
        const e = "equipment" in x ? x : null,
          r = "program_id" in x ? x : null;
        return (
          <Card key={x.id} style={{ gap: 6 }}>
            <Row style={{ gap: 4 }}>
              <Pressable
                style={styles.grow}
                onPress={() =>
                  e && !e.is_archived
                    ? router.push(logPath(e.id))
                    : r
                      ? load(r)
                      : edit(x.id)
                }
              >
                <T bold size={16}>
                  {x.name}
                </T>
                <Hint>
                  {e
                    ? e.primary_muscle + " · " + e.equipment
                    : "training_days" in x && x.training_days.length
                      ? x.training_days.map((n) => weekdays[n]).join(" · ")
                      : "Flexible days"}
                </Hint>
              </Pressable>
              <Icon
                icon={Star}
                label="Toggle favorite"
                color={x.is_favorite ? c.warn : c.dim}
                onPress={() =>
                  void change((b) => {
                    const a = b[table].find((y) => y.id === x.id)!;
                    a.is_favorite = !a.is_favorite;
                  })
                }
              />
              <Icon icon={Pencil} label="Edit" onPress={() => edit(x.id)} />
            </Row>
            {e ? (
              <Row>
                <View style={styles.grow}>
                  <Hint>
                    {e.default_sets} sets · {e.min_reps}–{e.max_reps} reps · +
                    {display(p, e).w(e.weight_increment)}
                  </Hint>
                </View>
                <Icon
                  icon={ChartSpline}
                  label="Records and graphs"
                  color={c.link}
                  onPress={() => router.push(progressPath(e.id))}
                />
              </Row>
            ) : r ? (
              <Button
                label={
                  "Load " +
                  b.routine_exercises.filter((y) => y.routine_id === x.id)
                    .length +
                  " exercises"
                }
                onPress={() => load(r)}
              />
            ) : (
              <Hint>
                {b.routines
                  .filter((y) => y.program_id === x.id)
                  .map((y) => y.name)
                  .join(" · ") || "Add a routine"}
              </Hint>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
