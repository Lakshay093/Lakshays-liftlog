import { create } from "zustand";
import * as Secure from "expo-secure-store";
import { Alert, AppState } from "react-native";
import { QueryClient } from "@tanstack/react-query";
import Storage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { randomUUID } from "expo-crypto";
import { Book, bookSchema, Item } from "../types/model";
import { iso } from "../utils/date";
import { supabase, configured } from "../services/supabase/client";
import {
  Cache,
  acknowledge,
  disk,
  enqueue,
} from "../services/synchronization/queue";
import type { Json } from "../types/database";
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity } },
});
type Plan = { routine: string; items: Item[] };
type State = {
  day: string;
  uid: string;
  cache?: Cache;
  status: string;
  plans: Record<string, Plan>;
  ready: boolean;
  auth: boolean;
  conflict?: Cache;
};
export const useStore = create<State>(() => ({
  day: iso(),
  uid: "",
  status: "Connecting",
  plans: {},
  ready: false,
  auth: false,
}));
const state = useStore.getState,
  set = useStore.setState;
let chain = Promise.resolve(),
  running = false,
  online = true,
  again = false;
function request<T>(id: string, task: () => Promise<T>) {
  return queryClient.fetchQuery({
    queryKey: ["liftlog", state().uid, id],
    staleTime: 0,
    gcTime: 0,
    networkMode: "always",
    queryFn: task,
    retry: (count, e) =>
      count < 2 &&
      online &&
      AppState.currentState === "active" &&
      !(e as { code?: string }).code,
  });
}
function serial<T>(fn: () => Promise<T>) {
  const res = chain.then(fn);
  chain = res.then(
    () => {},
    () => {},
  );
  return res;
}
const device = () => disk(Storage, "lift.v1." + state().uid);
export async function plan(day: string, value?: Plan) {
  const plans = { ...state().plans };
  if (value) plans[day] = value;
  else delete plans[day];
  await Storage.setItem("plans." + state().uid, JSON.stringify(plans));
  set({ plans, ...(value ? { day } : {}) });
}
async function commit(c: Cache) {
  await device().write(c);
  set({ cache: c });
}
export async function change(fn: (b: Book) => void) {
  try {
    await serial(async () => {
      const c = state().cache!;
      const next = enqueue(c, fn, randomUUID());
      if (c !== next) await commit(next);
    });
    void sync();
    return true;
  } catch (e) {
    Alert.alert(
      "Not saved",
      e instanceof Error && !e.message.startsWith("[")
        ? e.message
        : "Check the values and available device space.",
    );
    return false;
  }
}
async function read(known: string) {
  const { data, error } = await supabase.rpc("read_liftlog", { known });
  if (error) throw error;
  const raw = data as {
    revision: string;
    unchanged?: boolean;
    empty?: boolean;
  };
  if (raw.unchanged) return;
  if (raw.empty) throw Error("Missing owner data");
  return {
    book: bookSchema.parse(raw),
    revision: raw.revision,
    queue: [],
    last: new Date().toISOString(),
  } as Cache;
}
const zero = "00000000-0000-0000-0000-000000000000";
export async function sync() {
  if (running) {
    again = true;
    return;
  }
  if (
    !state().uid ||
    state().auth ||
    state().conflict ||
    AppState.currentState === "background"
  )
    return;
  if (!online) {
    set({ status: "Offline" });
    return;
  }
  running = true;
  set({ status: "Syncing" });
  try {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    if (error || !session) {
      if (!error || error.status === 400 || error.status === 401)
        set({ auth: true });
      throw Error("Session unavailable");
    }
    if (session.user.id !== state().uid) throw Error("Wrong owner");
    let sent = false;
    while (state().cache?.queue.length) {
      const c = state().cache!,
        batch = c.queue[0];
      const data = await request(batch.token, async () => {
        const { data, error } = await supabase.rpc("sync_liftlog", {
          expected: c.revision,
          token: batch.token,
          changes: batch.changes as Json,
        });
        if (error) throw error;
        return data;
      });
      if (data === "conflict") {
        set({ conflict: await read(zero), status: "Conflict" });
        return;
      }
      if (data !== "ok") throw Error("Unknown response");
      await serial(() => commit(acknowledge(state().cache!, batch.token)));
      sent = true;
    }
    if (!sent) {
      const base = state().cache;
      const remote = await request(
        "read",
        async () => (await read(base?.revision ?? zero)) ?? null,
      );
      await serial(async () => {
        if (base === state().cache) {
          if (remote) await commit(remote);
          else if (base)
            await commit({ ...base, last: new Date().toISOString() });
        }
      });
    }
    set({ status: "Synced" });
  } catch (e) {
    const err = e as { code?: string; message?: string };
    if (
      err.code === "PGRST301" ||
      err.code === "PGRST303" ||
      err.message?.includes("Private account")
    )
      set({ auth: true });
    set({ status: online ? "Sync failed" : "Offline" });
  } finally {
    running = false;
    if (again) {
      again = false;
      void sync();
    }
  }
}
export async function resolve(keepDevice: boolean) {
  await serial(async () => {
    const remote = state().conflict!;
    const local = state().cache!.book;
    await commit(
      keepDevice
        ? enqueue(remote, (b) => Object.assign(b, local), randomUUID())
        : remote,
    );
    set({ conflict: undefined });
  });
  void sync();
}
export async function openBook(uid: string) {
  const cache = await disk(Storage, "lift.v1." + uid).read();
  const plans = JSON.parse((await Storage.getItem("plans." + uid)) ?? "{}");
  set({ uid, cache: cache ?? undefined, plans, ready: true, auth: false });
  void sync();
}
export function boot() {
  if (!configured) {
    set({ ready: true, auth: true });
    return () => {};
  }
  let lastDay = iso();
  const initialize = async () => {
    // Restore the cached identity even while refresh is offline.
    const cachedId = await Secure.getItemAsync("lift-owner");
    const uid =
      cachedId ?? (await supabase.auth.getSession()).data.session?.user.id;
    if (!uid) {
      set({ ready: true, auth: true });
      return;
    }
    await openBook(uid);
  };
  initialize().catch(() =>
    set({ ready: true, status: "Cannot open local data" }),
  );
  const stop = NetInfo.addEventListener((s) => {
    const before = online;
    online = s.isConnected !== false && s.isInternetReachable !== false;
    if (!online) set({ status: "Offline" });
    else if (!before || state().status === "Sync failed") void sync();
  });
  const sub = AppState.addEventListener("change", (s) => {
    if (s === "active") {
      if (lastDay !== iso() && state().day === lastDay) set({ day: iso() });
      lastDay = iso();
      void sync();
    }
  });
  return () => {
    stop();
    sub.remove();
  };
}
