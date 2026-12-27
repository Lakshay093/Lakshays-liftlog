import React, { ReactNode, useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  TextInputProps,
  KeyboardAvoidingView,
  Platform,
  Alert,
  useColorScheme,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  LucideIcon,
} from "lucide-react-native";
import { router } from "expo-router";
import { useStore } from "../stores/logbook";
import { analyze, display, num, pct } from "../services/analytics";
import { fmt, shift, iso } from "../utils/date";
export const dark = {
  bg: "#0A0A0F",
  panel: "#111118",
  card: "#16161F",
  raise: "#1C1C28",
  line: "#2A2A3A",
  text: "#F0F0FF",
  dim: "#9898B0",
  accent: "#7C3AED",
  violet: "#8B5CF6",
  link: "#B79BFF",
  good: "#22C55E",
  warn: "#EAB308",
  red: "#EF4444",
};
const light = {
  ...dark,
  bg: "#F6F6FA",
  panel: "#FFFFFF",
  card: "#FFFFFF",
  raise: "#F1EFF9",
  line: "#E2DFED",
  text: "#161420",
  dim: "#625E73",
  link: "#6832C3",
  good: "#138045",
  warn: "#976300",
  red: "#C6323A",
};
export function useColors() {
  const theme = useStore((s) => s.cache?.book.user_preferences[0].theme),
    mode = useColorScheme();
  return theme === "Light" || (theme === "System" && mode === "light")
    ? light
    : dark;
}
const memo = new WeakMap<object, ReturnType<typeof analyze>>();
export function useBook() {
  const b = useStore((s) => s.cache!.book),
    day = useStore((s) => s.day),
    c = useColors();
  const a = useMemo(() => {
    if (!memo.has(b)) memo.set(b, analyze(b));
    return memo.get(b)!;
  }, [b]);
  const p = b.user_preferences[0];
  return { b, p, c, day, a, ...display(p) };
}
export function T({
  children,
  size = 14,
  bold = false,
  color,
  style,
  lines,
}: {
  children: ReactNode;
  size?: number;
  bold?: boolean;
  color?: string;
  style?: TextStyle;
  lines?: number;
}) {
  const c = useColors();
  return (
    <Text
      numberOfLines={lines}
      style={[
        {
          fontFamily: bold ? "InterBold" : "Inter",
          fontSize: size,
          color: color ?? c.text,
          lineHeight: Math.ceil(size * 1.38),
          letterSpacing: size > 20 ? -0.7 : 0,
          fontVariant: ["tabular-nums"],
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Hint({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <T size={12} color={c.dim}>
      {children}
    </T>
  );
}
export const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  grow: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
});
export function Row({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[styles.row, style]}>{children}</View>;
}
export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  const c = useColors();
  return (
    <View
      style={[
        {
          backgroundColor: c.card,
          borderColor: c.line,
          borderWidth: 1,
          padding: 15,
          borderRadius: 19,
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Section({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <Row style={{ marginTop: 12 }}>
      <T bold size={17} style={styles.grow}>
        {title}
      </T>
      {children}
    </Row>
  );
}
type Action = { onPress: () => void; disabled?: boolean };
export function Icon({
  icon: I,
  label,
  onPress,
  color,
  disabled,
}: { icon: LucideIcon; label: string; color?: string } & Action) {
  const c = useColors();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.center,
        {
          width: 36,
          height: 40,
          opacity: disabled ? 0.25 : pressed ? 0.55 : 1,
        },
      ]}
    >
      <I size={20} color={color || c.dim} />
    </Pressable>
  );
}
export function Button({
  label,
  icon: I,
  onPress,
  disabled,
  kind = "soft",
  grow = false,
}: Action & {
  label: string;
  icon?: LucideIcon;
  kind?: "main" | "soft" | "link" | "danger";
  grow?: boolean;
}) {
  const c = useColors(),
    color =
      kind === "danger"
        ? c.red
        : kind === "main"
          ? "white"
          : kind === "link"
            ? c.link
            : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        styles.center,
        {
          flex: grow ? 1 : undefined,
          opacity: disabled ? 0.38 : pressed ? 0.65 : 1,
          paddingHorizontal: kind === "link" ? 3 : 12,
          borderRadius: 14,
          backgroundColor:
            kind === "main"
              ? c.accent
              : kind === "soft"
                ? c.raise
                : "transparent",
          minHeight: kind === "link" ? 40 : 48,
          gap: 7,
        },
      ]}
    >
      {I && <I size={18} color={color} />}
      <T
        size={14}
        style={{ flexShrink: 1, textAlign: "center" }}
        bold
        color={color}
      >
        {label}
      </T>
    </Pressable>
  );
}
export function Chips({
  values,
  value,
  set,
}: {
  values: readonly string[];
  value: string | string[];
  set: (x: string) => void;
}) {
  const c = useColors();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 7 }}
      style={{ flexGrow: 0 }}
    >
      {values.map((x) => {
        const active = Array.isArray(value) ? value.includes(x) : x === value;
        return (
          <Pressable
            key={x}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => set(x)}
            style={[
              styles.center,
              {
                minHeight: 40,
                paddingHorizontal: 14,
                borderRadius: 13,
                backgroundColor: active ? c.accent : c.raise,
              },
            ]}
          >
            <T size={13} bold color={active ? "#fff" : c.dim}>
              {x}
            </T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
export function Field({
  label,
  fieldRef,
  ...props
}: TextInputProps & { label?: string; fieldRef?: React.Ref<TextInput> }) {
  const c = useColors();
  return (
    <View style={{ gap: 5, flexGrow: 1, flexShrink: 1 }}>
      {label && <Hint>{label}</Hint>}
      <TextInput
        ref={fieldRef}
        selectionColor={c.violet}
        placeholderTextColor={c.dim}
        accessibilityLabel={label || props.placeholder}
        {...props}
        style={[
          {
            backgroundColor: c.raise,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: c.line,
            paddingHorizontal: 12,
            minHeight: 49,
            fontFamily: "Inter",
            fontSize: 16,
            color: c.text,
          },
          props.style,
        ]}
      />
    </View>
  );
}
export function Screen({
  children,
  title,
  back = false,
  right,
}: {
  children?: ReactNode;
  title?: string;
  back?: boolean;
  right?: ReactNode;
}) {
  const c = useColors();
  return (
    <SafeAreaView
      edges={
        back ? ["top", "left", "right", "bottom"] : ["top", "left", "right"]
      }
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <KeyboardAvoidingView
        style={styles.grow}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 14,
            paddingBottom: 50,
            width: "100%",
            maxWidth: 670,
            alignSelf: "center",
            gap: 12,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {title && (
            <Row>
              {back && (
                <Icon
                  label="Back"
                  icon={ArrowLeft}
                  onPress={() =>
                    router.canGoBack() ? router.back() : router.replace("/")
                  }
                />
              )}
              <T bold size={back ? 21 : 27} style={styles.grow}>
                {title}
              </T>
              {right}
            </Row>
          )}
          <Animated.View entering={FadeIn.duration(160)} style={{ gap: 12 }}>
            {children}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Day({ day, set }: { day: string; set: (d: string) => void }) {
  const c = useColors();
  return (
    <Row style={{ justifyContent: "space-between" }}>
      <Icon
        label="Previous day"
        icon={ChevronLeft}
        onPress={() => set(shift(day, -1))}
      />
      <Pressable onPress={() => set(iso())}>
        <T color={c.link} bold>
          {day === iso() ? "Today · " : ""}
          {fmt(day)}
        </T>
      </Pressable>
      <Icon
        disabled={day >= iso()}
        label="Next day"
        icon={ChevronRight}
        onPress={() => set(shift(day, 1))}
      />
    </Row>
  );
}
export function Metrics({
  labels,
  values,
  previous,
  raw,
}: {
  labels: string[];
  values: (number | string)[];
  previous?: number[];
  raw?: number[];
}) {
  const c = useColors();
  return (
    <View style={styles.wrap}>
      {labels.map((label, i) => {
        const delta = raw && previous ? pct(raw[i], previous[i]) : null;
        return (
          <Card
            key={label}
            style={{ width: "48%", flexGrow: 1, padding: 13, gap: 4 }}
          >
            <Hint>{label}</Hint>
            <T bold size={19}>
              {values[i]}
            </T>
            {delta !== null && (
              <T
                size={11}
                color={delta > 0 ? c.good : delta < 0 ? c.warn : c.dim}
              >
                {delta > 0 ? "+" : ""}
                {num(delta)}% vs last week
              </T>
            )}
          </Card>
        );
      })}
    </View>
  );
}
export function confirm(
  title: string,
  action: () => void,
  message = "This change will sync to your other devices.",
) {
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: "Confirm", style: "destructive", onPress: action },
  ]);
}
export const logPath = (id: string) => "/exercise/" + id;
export const progressPath = (id: string) => ({
  pathname: "/exercise/progress" as const,
  params: { id },
});
