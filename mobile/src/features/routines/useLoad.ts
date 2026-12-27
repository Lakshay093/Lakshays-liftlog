import { router } from "expo-router";
import { Alert } from "react-native";
import { useBook, confirm } from "../../components/ui";
import { plan, useStore } from "../../stores/logbook";
import { Routine } from "../../types/model";
import { template } from "./load";
export function useLoad() {
  const { b, day } = useBook();
  return (r: Routine) => {
    const data = template(b, r);
    if (!data.items.length)
      return Alert.alert("Add an exercise to this routine first.");
    const load = async () => {
      await plan(day, data);
      if (router.canDismiss()) router.dismissAll();
      router.navigate("/");
    };
    if (
      useStore.getState().plans[day] &&
      useStore.getState().plans[day].routine !== r.id
    )
      confirm(
        "Replace planned exercises?",
        load,
        "All saved records stay on this date.",
      );
    else void load();
  };
}
