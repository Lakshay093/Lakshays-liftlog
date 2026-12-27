import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, View } from "react-native";
import { ChevronRight, Plus } from "lucide-react-native";
import {
  Card,
  Field,
  Button,
  T,
  Hint,
  Screen,
  styles,
  useBook,
  logPath,
  progressPath,
} from "@/components/ui";
export default function Pick() {
  const { b, c, a } = useBook(),
    { mode } = useLocalSearchParams<{ mode: string }>(),
    [q, search] = useState("");
  const list = b.exercises
    .filter(
      (e) => !e.is_archived && e.name.toLowerCase().includes(q.toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.is_favorite) - Number(a.is_favorite) ||
        a.name.localeCompare(b.name),
    );
  return (
    <Screen back title={mode ? "Choose exercise" : "Log exercise"}>
      <Field
        autoFocus
        placeholder="Search exercises"
        value={q}
        onChangeText={search}
      />
      {!mode && (
        <Button
          label="Create exercise"
          icon={Plus}
          onPress={() => router.push("/exercise/edit")}
        />
      )}
      {list.map((e) => (
        <Pressable
          key={e.id}
          onPress={() =>
            router.replace(mode ? progressPath(e.id) : logPath(e.id))
          }
        >
          <Card style={styles.row}>
            <View style={styles.grow}>
              <T bold>{e.name}</T>
              <Hint>
                {e.primary_muscle} · {e.equipment}
              </Hint>
            </View>
            <ChevronRight size={18} color={c.link} />
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
