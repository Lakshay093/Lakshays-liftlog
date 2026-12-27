import { Book, tables, bookSchema } from "../../types/model";
type Patch = Partial<
  Record<keyof Book, { put: { id: string }[]; remove: string[] }>
>;
export type Batch = { token: string; changes: Patch };
export type Cache = {
  book: Book;
  revision: string;
  queue: Batch[];
  last: string;
};
export function diff(before: Book, after: Book) {
  const patch: Patch = {};
  for (const table of tables) {
    const a = new Map<string, unknown>(before[table].map((x) => [x.id, x])),
      ids = new Set(after[table].map((x) => x.id));
    const put = after[table].filter(
      (x) => JSON.stringify(a.get(x.id)) !== JSON.stringify(x),
    );
    const remove = [...a.keys()].filter((id) => !ids.has(id));
    if (remove.length || put.length) patch[table] = { put, remove };
  }
  return patch;
}
export function enqueue(
  cache: Cache,
  mutate: (b: Book) => void,
  token: string,
) {
  const next = JSON.parse(JSON.stringify(cache.book)) as Book;
  mutate(next);
  const book = bookSchema.parse(next),
    changes = diff(cache.book, book);
  return Object.keys(changes).length
    ? { ...cache, book, queue: [...cache.queue, { token, changes }] }
    : cache;
}
export function acknowledge(c: Cache, token: string) {
  if (c.queue[0]?.token !== token) throw Error("Out-of-order acknowledgement");
  return {
    ...c,
    revision: token,
    last: new Date().toISOString(),
    queue: c.queue.slice(1),
  };
}
type Storage = {
  getItem: (k: string) => Promise<string | null>;
  setItem: (k: string, v: string) => Promise<void>;
  multiSet: (a: [string, string][]) => Promise<void>;
  multiRemove: (a: string[]) => Promise<void>;
};
// Publish a pointer only after every chunk is durable. Stay below Android's row size.
export function disk(storage: Storage, key: string) {
  const pointer = async () =>
    JSON.parse((await storage.getItem(key)) ?? "null") as string[] | null;
  return {
    async read(): Promise<Cache | null> {
      const keys = await pointer();
      if (!keys) return null;
      const parts = await Promise.all(keys.map((k) => storage.getItem(k)));
      if (parts.includes(null)) throw Error("Incomplete local cache");
      const cache = JSON.parse(parts.join("")) as Cache;
      cache.book = bookSchema.parse(cache.book);
      return cache;
    },
    async write(cache: Cache) {
      const old = await pointer(),
        slot = old?.[0].startsWith(key + "A") ? "B" : "A";
      const value = JSON.stringify(cache),
        parts: [string, string][] = [];
      for (let i = 0; i < value.length;) {
        let end = i + 250000;
        if (/[\uD800-\uDBFF]/.test(value[end - 1] ?? "")) end--;
        parts.push([key + slot + parts.length, value.slice(i, end)]);
        i = end;
      }
      await storage.multiSet(parts);
      await storage.setItem(key, JSON.stringify(parts.map((x) => x[0])));
      if (old) await storage.multiRemove(old).catch(() => {});
    },
  };
}
