import { useState } from "react";
import { View, Pressable } from "react-native";
import Svg, { Path, Line, Circle, Rect } from "react-native-svg";
import { Card, Hint, T, Row, useColors, styles } from "./ui";
import { fmt, weekdays } from "../utils/date";
import { num } from "../services/analytics";
export function Chart({
  data,
  unit = "",
  bars = false,
  label,
}: {
  data: { day: string; y: number }[];
  unit?: string;
  bars?: boolean;
  label: string;
}) {
  const [selection, select] = useState(-1),
    c = useColors();
  const [width, measure] = useState(300);
  if (!data.length)
    return (
      <Card>
        <Hint>No records in this range.</Hint>
      </Card>
    );
  const n = data.length,
    i = selection >= 0 && selection < n ? selection : n - 1;
  const high = data.reduce((a, d) => Math.max(a, d.y), 0),
    low = bars ? 0 : data.reduce((a, d) => Math.min(a, d.y), high);
  const x = (j: number) =>
      bars ? ((j + 0.5) * 300) / n : n === 1 ? 150 : 6 + (j * 288) / (n - 1),
    y = (v: number) => 126 - ((v - low) / (high - low || 1)) * 114;
  const marks = data.map((d, j) => [x(j), y(d.y)]);
  const v = marks[i],
    point = data[i];

  return (
    <Card>
      <Row>
        <Hint>{label}</Hint>
        <View style={styles.grow} />
        <T bold color={c.link}>
          {num(point.y)} {unit}
        </T>
      </Row>
      <Row>
        <Hint>{fmt(point.day)}</Hint>
        <View style={styles.grow} />
        <Hint>Peak {num(high)}</Hint>
      </Row>
      <Pressable
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{
          text: fmt(point.day) + " " + num(point.y) + unit,
        }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) =>
          select(
            Math.max(
              0,
              Math.min(
                n - 1,
                i + (e.nativeEvent.actionName === "increment" ? 1 : -1),
              ),
            ),
          )
        }
        onLayout={(e) => measure(e.nativeEvent.layout.width)}
        onPress={(e) => {
          const a = (e.nativeEvent.locationX / width) * 300;
          select(
            marks.reduce(
              (k, p, j) =>
                Math.abs(p[0] - a) < Math.abs(marks[k][0] - a) ? j : k,
              0,
            ),
          );
        }}
      >
        <Svg
          pointerEvents="none"
          width="100%"
          height={134}
          viewBox="0 0 300 134"
          preserveAspectRatio="none"
        >
          {[12, 50, 88, 126].map((h) => (
            <Line
              key={h}
              x1="0"
              x2="300"
              y1={h}
              y2={h}
              stroke={c.line}
              strokeDasharray="3,4"
            />
          ))}
          {bars ? (
            marks.map(([a, b], j) => (
              <Rect
                key={j}
                x={a - 11}
                y={b}
                width={22}
                height={126 - b}
                rx={4}
                fill={i === j ? c.link : c.violet}
              />
            ))
          ) : (
            <>
              <Path
                d={"M" + marks.map((m) => m.join(" ")).join(" L")}
                fill="none"
                strokeWidth={2.8}
                stroke={c.violet}
                strokeLinejoin="round"
              />
              <Line
                x1={v[0]}
                x2={v[0]}
                y1={4}
                y2={130}
                stroke={c.link}
                strokeDasharray="3,4"
              />
              <Circle
                cx={v[0]}
                cy={v[1]}
                r={5}
                strokeWidth={2}
                fill={c.bg}
                stroke={c.link}
              />
            </>
          )}
        </Svg>
      </Pressable>
      <Row style={{ justifyContent: "space-between" }}>
        {bars ? (
          weekdays.map((x) => <Hint key={x}>{x}</Hint>)
        ) : (
          <>
            <Hint>{fmt(data[0].day)}</Hint>
            <Hint>{fmt(data[n - 1].day)}</Hint>
          </>
        )}
      </Row>
    </Card>
  );
}
