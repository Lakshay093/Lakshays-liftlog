import { useLocalSearchParams } from "expo-router";
import { Progress } from "@/features/analytics/Progress";
import { Screen } from "@/components/ui";
export default function Graph() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Screen back title="Exercise progress">
      <Progress id={id} />
    </Screen>
  );
}
