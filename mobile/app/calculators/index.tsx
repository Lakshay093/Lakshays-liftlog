import { useState } from "react";
import { Card, Chips, Field, Hint, Screen, T, useBook } from "@/components/ui";
import { num, epley, plates } from "@/services/analytics";
export default function Calculators() {
  const { u, c } = useBook(),
    [unit, set] = useState<string>(u),
    [weight, W] = useState(""),
    [reps, R] = useState(""),
    [goal, G] = useState(""),
    [bar, B] = useState(u === "kg" ? "20" : "45"),
    [list, L] = useState(
      u === "kg" ? "25,20,20,15,10,5,2.5,1.25" : "45,45,35,25,10,5,2.5",
    );
  const result =
    bar && goal ? plates(+goal, +bar, list.split(",").map(Number)) : null;
  return (
    <Screen back title="Calculators">
      <Chips
        values={["kg", "lb"]}
        value={unit}
        set={(v) => {
          if (v === unit) return;
          set(v);
          W("");
          G("");
          B(v === "kg" ? "20" : "45");
          L(v === "kg" ? "25,20,20,15,10,5,2.5,1.25" : "45,45,35,25,10,5,2.5");
        }}
      />
      <Card>
        <T bold size={17}>
          One-rep max
        </T>
        <Field
          keyboardType="decimal-pad"
          label={"Load · " + unit}
          value={weight}
          onChangeText={W}
        />
        <Field
          keyboardType="number-pad"
          label="Reps"
          value={reps}
          onChangeText={R}
        />
        <T size={23} color={c.link} bold>
          {+weight > 0 && Number.isInteger(+reps) && +reps > 0
            ? num(epley(+weight, +reps)) + " " + unit
            : "—"}
        </T>
        <Hint>Epley estimate</Hint>
      </Card>
      <Card>
        <T bold size={17}>
          Barbell plates
        </T>
        <Field
          keyboardType="decimal-pad"
          label={"Total · " + unit}
          value={goal}
          onChangeText={G}
        />
        <Field
          keyboardType="decimal-pad"
          label="Bar weight"
          value={bar}
          onChangeText={B}
        />
        <Field
          label="Available pairs · Repeat sizes for extra pairs"
          value={list}
          onChangeText={L}
        />
        {result && +bar >= 0 ? (
          <>
            <T color={c.link} bold size={19}>
              {num(result.actual)} {unit}
            </T>
            <T>Each side · {result.perSide.join(" + ") || "Empty"}</T>
            {Math.abs(result.actual - Number(goal)) > 0.0001 && (
              <Hint>Closest available load below the target.</Hint>
            )}
          </>
        ) : (
          <Hint>
            Enter a total at least as heavy as the bar and list the available
            pairs.
          </Hint>
        )}
      </Card>
    </Screen>
  );
}
