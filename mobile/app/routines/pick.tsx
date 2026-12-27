import { Screen, Button, Hint, useBook } from "@/components/ui";
import { router } from "expo-router";
import { useLoad } from "@/features/routines/useLoad";
import { fmt } from "@/utils/date";
export default function Pick() {
  const { b, day } = useBook(),
    load = useLoad();
  return (
    <Screen back title="Saved routines">
      <Hint>Plan exercises for {fmt(day)}</Hint>
      {b.routines.map((r) => (
        <Button key={r.id} label={r.name} onPress={() => load(r)} />
      ))}
      <Button
        label="Create routine"
        kind="link"
        onPress={() => router.replace("/routines/edit")}
      />
    </Screen>
  );
}
