import { weekdays } from "../../utils/date";
import { Chips } from "../../components/ui";
export function Days({
  days,
  set,
}: {
  days: number[];
  set: (d: number[]) => void;
}) {
  return (
    <Chips
      values={weekdays}
      value={days.map((i) => weekdays[i])}
      set={(label) => {
        const i = weekdays.indexOf(label);
        set(
          days.includes(i) ? days.filter((x) => x !== i) : [...days, i].sort(),
        );
      }}
    />
  );
}
