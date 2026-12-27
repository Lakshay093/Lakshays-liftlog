import { useState } from "react";
import { Pressable, View } from "react-native";
import {
  ChevronDown,
  ChevronUp,
  Trash2,
  History,
  ChartSpline,
  Pencil,
  Plus,
} from "lucide-react-native";
import { router } from "expo-router";
import { Rec, display } from "../../services/analytics";
import { load } from "../../services/progression";
import { saveEntry } from "../../types/model";
import { change } from "../../stores/logbook";
import {
  Button,
  Card,
  Row,
  Hint,
  Icon,
  T,
  useBook,
  styles,
  logPath,
  confirm,
  progressPath,
} from "../../components/ui";
export function Training({ r }: { r: Rec }) {
  const [open, toggle] = useState(false),
    { c, p } = useBook(),
    d = display(p, r.e);
  function remove(i?: number) {
    confirm(
      i === undefined ? "Remove this record?" : "Delete this set?",
      () =>
        void change((b) =>
          saveEntry(
            b,
            b.exercise_logs.find((x) => x.id === r.id)!,
            i === undefined ? [] : r.all.filter((_, j) => i !== j),
          ),
        ),
    );
  }
  return (
    <Card>
      <Pressable style={styles.row} onPress={() => toggle(!open)}>
        <View style={styles.grow}>
          <T bold size={16}>
            {r.exercise_name_snapshot}
          </T>
          <Hint>
            {r.sets} working sets · {r.reps} reps{" "}
            {r.body
              ? ""
              : " · " + d.w(r.weight) + (r.assisted ? " assist" : "")}
          </Hint>
        </View>
        {r.pr && (
          <T bold color={c.good}>
            PR
          </T>
        )}
        {open ? (
          <ChevronUp size={18} color={c.dim} />
        ) : (
          <ChevronDown size={18} color={c.dim} />
        )}
      </Pressable>
      {open && (
        <>
          {r.all.map((s, i) => (
            <Row key={s.id}>
              <Hint>{s.set_type === "warmup" ? "W" : s.set_number}</Hint>
              <T style={styles.grow} bold>
                {r.body ? "" : d.w(load(s)) + " × "}
                {s.reps} reps
              </T>
              <Icon
                label="Delete set"
                icon={Trash2}
                onPress={() => remove(i)}
              />
            </Row>
          ))}
          {r.notes && <Hint>{r.notes}</Hint>}
          <Row style={{ justifyContent: "space-between", gap: 4 }}>
            <Button
              label="Edit sets"
              icon={Pencil}
              onPress={() => router.push(logPath(r.exercise_id))}
            />
            <Icon
              icon={History}
              label="History"
              onPress={() =>
                router.push({
                  pathname: "/history",
                  params: { id: r.exercise_id },
                })
              }
            />
            <Icon
              label="Progress"
              icon={ChartSpline}
              onPress={() => router.push(progressPath(r.exercise_id))}
            />
            <Icon
              label="Remove exercise"
              color={c.red}
              icon={Trash2}
              onPress={() => remove()}
            />
          </Row>
        </>
      )}
    </Card>
  );
}
