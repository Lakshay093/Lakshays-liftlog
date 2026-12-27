export const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function iso(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const date = (d: string) => new Date(d + "T12:00:00");
export const shift = (s: string, n: number) => {
  const d = date(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const week = (d: string) => shift(d, -date(d).getDay());
export const fmt = (d: string) =>
  date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const distance = (a: string, b: string) =>
  Math.round((+date(b) - +date(a)) / 86400000);
