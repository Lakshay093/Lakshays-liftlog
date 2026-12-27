import "react-native-reanimated";
import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, View, Image } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Secure from "expo-secure-store";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { boot, openBook, queryClient, sync, useStore } from "@/stores/logbook";
import { supabase, configured } from "@/services/supabase/client";
import {
  Button,
  Card,
  Field,
  Hint,
  Screen,
  T,
  dark,
  useColors,
} from "@/components/ui";
function Login() {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false);
  async function login(setup = false) {
    setBusy(true);
    try {
      const credentials = { email: email.trim(), password };
      const { data, error } = setup
        ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials);
      if (error) throw error;
      if (!data.session) {
        Alert.alert(
          "Verify your email",
          "Open the confirmation link in the email, then return here and sign in.",
        );
        return;
      }
      await Secure.setItemAsync("lift-owner", data.session.user.id, {
        keychainAccessible: Secure.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      await openBook(data.session.user.id);
    } catch (e) {
      Alert.alert("Could not sign in", (e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <View style={{ height: 46 }} />
      <Image
        source={require("../assets/icon.png")}
        style={{ width: 80, height: 80, borderRadius: 20 }}
      />
      <T size={30} bold>
        Lakshay’s LiftLog
      </T>
      {configured ? (
        <Card>
          <T size={18} bold>
            Private sign-in
          </T>
          <Field
            label="Owner email"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Field
            label="Password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <Button
            kind="main"
            label={busy ? "Connecting…" : "Sign in"}
            disabled={busy || !email || !password}
            onPress={() => login()}
          />
          <Button
            label="First device · Set up private access"
            disabled={busy || !email || !password}
            kind="link"
            onPress={() => login(true)}
          />
          <Hint>
            Use your approved address and choose a password on first setup.
            Verify the email once.
          </Hint>
        </Card>
      ) : (
        <Hint>Set the Supabase URL and publishable key before building.</Hint>
      )}
    </Screen>
  );
}
export default function Root() {
  const [loaded, error] = useFonts({
    Inter: Inter_500Medium,
    InterBold: Inter_700Bold,
  });
  const { ready, cache, auth, status, uid } = useStore(),
    c = useColors();
  useEffect(boot, []);
  if ((!loaded && !error) || !ready)
    return (
      <View
        style={{ flex: 1, backgroundColor: c.bg, justifyContent: "center" }}
      >
        <ActivityIndicator color={c.violet} />
      </View>
    );
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style={c === dark ? "light" : "dark"} />
      {auth ? (
        <Login />
      ) : !cache ? (
        <Screen title="LiftLog">
          <T>{status}</T>
          <Button
            label="Retry connection"
            onPress={() =>
              uid ? void sync() : useStore.setState({ auth: true })
            }
          />
        </Screen>
      ) : (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: c.bg },
            animation: "slide_from_right",
          }}
        />
      )}
    </QueryClientProvider>
  );
}
