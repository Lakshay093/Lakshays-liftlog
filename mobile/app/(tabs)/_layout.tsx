import { Tabs, router } from "expo-router";
import { useState } from "react";
import { View, Modal, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  House,
  ChartNoAxesCombined,
  LibraryBig,
  Settings2,
  Plus,
  Dumbbell,
  Layers3,
  SquarePlus,
  ListPlus,
  Scale,
  ChevronRight,
} from "lucide-react-native";
import { T, styles, useColors } from "@/components/ui";
export default function Navigation() {
  const c = useColors(),
    insets = useSafeAreaInsets(),
    [show, toggle] = useState(false);
  const actions = [
    ["Log Exercise", Dumbbell, "/exercise/pick"],
    ["Log Saved Routine", Layers3, "/routines/pick"],
    ["Create Exercise", SquarePlus, "/exercise/edit"],
    ["Create Routine", ListPlus, "/routines/edit"],
    ["Record Body Weight", Scale, "/body"],
  ] as const;
  return (
    <>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={({ state, navigation }) => (
          <View
            style={[
              styles.row,
              {
                paddingBottom: Math.max(8, insets.bottom),
                paddingTop: 9,
                gap: 0,
                borderTopWidth: 1,
                borderColor: c.line,
                backgroundColor: c.panel,
              },
            ]}
          >
            {(["index", "stats", "add", "library", "settings"] as const).map(
              (name, i) => {
                if (i === 2)
                  return (
                    <Pressable
                      key={name}
                      accessibilityRole="button"
                      accessibilityLabel="Add"
                      onPress={() => toggle(true)}
                      style={[
                        styles.center,
                        {
                          borderRadius: 30,
                          width: 58,
                          height: 58,
                          marginTop: -24,
                          backgroundColor: c.accent,
                          borderWidth: 3,
                          borderColor: c.bg,
                          elevation: 6,
                        },
                      ]}
                    >
                      <Plus color="white" size={29} />
                    </Pressable>
                  );
                const I = [
                    House,
                    ChartNoAxesCombined,
                    Plus,
                    LibraryBig,
                    Settings2,
                  ][i],
                  active = state.routes[state.index].name === name,
                  color = active ? c.link : c.dim;
                return (
                  <Pressable
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    key={name}
                    onPress={() => navigation.navigate(name)}
                    style={[styles.grow, styles.center, { gap: 4, height: 52 }]}
                  >
                    <I color={color} size={21} />
                    <T color={color} size={11} bold>
                      {["Home", "Stats", "", "Library", "Settings"][i]}
                    </T>
                  </Pressable>
                );
              },
            )}
          </View>
        )}
      >
        {["index", "stats", "library", "settings"].map((name) => (
          <Tabs.Screen name={name} key={name} />
        ))}
      </Tabs>
      <Modal
        visible={show}
        animationType="slide"
        transparent
        onRequestClose={() => toggle(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: "#0008",
            justifyContent: "flex-end",
          }}
          onPress={() => toggle(false)}
        >
          <View
            style={{
              backgroundColor: c.card,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              padding: 21,
              paddingBottom: insets.bottom + 20,
            }}
          >
            <View
              style={{
                width: 38,
                height: 4,
                borderRadius: 4,
                alignSelf: "center",
                backgroundColor: c.dim,
                marginBottom: 16,
              }}
            />
            {actions.map(([title, I, path]) => (
              <Pressable
                key={title}
                style={[styles.row, { paddingVertical: 15, gap: 16 }]}
                onPress={() => {
                  toggle(false);
                  router.push(path);
                }}
              >
                <I color={c.link} size={22} />
                <T bold size={16} style={styles.grow}>
                  {title}
                </T>
                <ChevronRight color={c.dim} size={18} />
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
