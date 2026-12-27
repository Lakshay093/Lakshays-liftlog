import "react-native-url-polyfill/auto";
import { createClient, processLock } from "@supabase/supabase-js";
import * as Secure from "expo-secure-store";
import type { Database } from "../../types/database";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL,
  key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const configured = !!(url && key?.startsWith("sb_publishable_"));
// Chunk session JSON to fit small Keychain values. Keep the previous generation until commit.
const secure = {
  async getItem(k: string) {
    const meta = await Secure.getItemAsync(k);
    if (!meta) return null;
    const keys = JSON.parse(meta) as string[];
    const parts = await Promise.all(keys.map((x) => Secure.getItemAsync(x)));
    return parts.includes(null) ? null : parts.join("");
  },
  async setItem(k: string, v: string) {
    const old = JSON.parse((await Secure.getItemAsync(k)) ?? "[]") as string[];
    const slot = old[0]?.startsWith(k + "-a") ? "b" : "a",
      keys: string[] = [];
    for (let i = 0; i < v.length;) {
      let end = i + 450;
      if (/[\uD800-\uDBFF]/.test(v[end - 1] ?? "")) end--;
      const name = k + "-" + slot + keys.length;
      keys.push(name);
      await Secure.setItemAsync(name, v.slice(i, end), {
        keychainAccessible: Secure.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      i = end;
    }
    await Secure.setItemAsync(k, JSON.stringify(keys));
    await Promise.all(old.map((x) => Secure.deleteItemAsync(x)));
  },
  async removeItem(k: string) {
    const old = JSON.parse((await Secure.getItemAsync(k)) ?? "[]") as string[];
    await Secure.deleteItemAsync(k);
    await Promise.all(old.map((x) => Secure.deleteItemAsync(x)));
  },
};
export const supabase = createClient<Database>(
  url || "https://invalid.supabase.co",
  key || "missing",
  {
    auth: {
      storage: secure,
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      lock: processLock,
    },
  },
);
