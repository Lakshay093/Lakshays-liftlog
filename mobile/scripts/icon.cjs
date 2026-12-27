// Render the original L/barbell mark at launcher resolution.
const { PNG } = require("pngjs"),
  fs = require("fs");
fs.mkdirSync("assets", { recursive: true });
for (const full of [true, false]) {
  const image = new PNG({ width: 1024, height: 1024 });
  for (let j = 0; j < 1024; j++)
    for (let i = 0; i < 1024; i++) {
      const x = (i - 512) / (full ? 1.2 : 1),
        y = (j - 512) / (full ? 1.2 : 1);
      const pill = (cx, cy, w, h, r) =>
        Math.hypot(
          Math.max(0, Math.abs(x - cx) - w / 2 + r),
          Math.max(0, Math.abs(y - cy) - h / 2 + r),
        ) <= r;
      const shaft =
        pill(-15, 119, 405, 53, 16) ||
        pill(-111, -38, 85, 364, 21) ||
        pill(-64, -187, 169, 66, 18);
      const plates =
        pill(173, 117, 66, 248, 23) ||
        pill(240, 117, 35, 142, 14) ||
        pill(-211, 117, 54, 185, 18) ||
        pill(-268, 117, 27, 100, 11);
      const shade = Math.max(0, 1 - Math.hypot(x - 140, y - 102) / 440);
      const rgb = plates
        ? [147 - y * 0.13, 86 - y * 0.12, 249, 255]
        : shaft
          ? [243, 242, 255, 255]
          : full
            ? [10 + 18 * shade, 10 + 7 * shade, 15 + 40 * shade, 255]
            : [0, 0, 0, 0];
      image.data.set(rgb, 4 * (j * 1024 + i));
    }
  fs.writeFileSync(
    "assets/" + (full ? "icon" : "mark") + ".png",
    PNG.sync.write(image),
  );
}
