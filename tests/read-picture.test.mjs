import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  colourAt,
  cropPicture,
  decodePng,
  encodePng,
  mainColours,
  readPicture,
  scaleOf,
} from "../scripts/read-picture.mjs";

/** A 30 × 60 picture: navy top third, white below, a coral square at 10,40. */
function sample() {
  const width = 30;
  const height = 60;
  const rgba = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      const coral = x >= 10 && x < 16 && y >= 40 && y < 46;
      const [r, g, b] = coral ? [255, 111, 97] : y < 20 ? [20, 33, 61] : [255, 255, 255];
      rgba.set([r, g, b, 255], o);
    }
  }
  return { width, height, rgba };
}

test("a picture written and read again is the same, pixel for pixel", () => {
  const picture = sample();
  const again = decodePng(encodePng(picture.width, picture.height, picture.rgba));
  assert.equal(again.width, 30);
  assert.equal(again.height, 60);
  assert.ok(again.rgba.equals(picture.rgba));
});

test("main colours come out with their share and where they sit", () => {
  const colours = mainColours(sample());
  assert.deepEqual(
    colours.map((c) => c.hex),
    ["#ffffff", "#14213d", "#ff6f61"],
  );
  assert.equal(colours[1].share, 33.3);
  assert.deepEqual(colours[2].box, [10, 40, 5, 5]);
});

test("a point, a crop, and the scale of a phone screenshot", () => {
  const picture = sample();
  assert.equal(colourAt(picture, 12, 42).hex, "#ff6f61");
  const crop = decodePng(cropPicture(picture, 10, 40, 6, 6));
  assert.equal(crop.width, 6);
  assert.equal(colourAt(crop, 0, 0).hex, "#ff6f61");
  assert.equal(scaleOf(1179), 3);
  assert.equal(scaleOf(828), 2);
});

test("a JPEG is read through the Mac's own converter", { skip: process.platform !== "darwin" }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "read-picture-test-"));
  try {
    const png = path.join(dir, "a.png");
    fs.writeFileSync(png, encodePng(30, 60, sample().rgba));
    const jpg = path.join(dir, "a.jpg");
    execFileSync("sips", ["-s", "format", "jpeg", png, "--out", jpg], { stdio: "ignore" });
    const picture = readPicture(jpg);
    assert.equal(picture.width, 30);
    const [r] = Buffer.from(colourAt(picture, 2, 2).hex.slice(1, 3), "hex");
    assert.ok(r < 40, "the navy top stays navy");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});


test("a PNG claiming a huge size, unpacking past its size, or cut short is refused", () => {
  const small = encodePng(2, 2, Buffer.alloc(16, 255));
  const huge = Buffer.from(small);
  huge.writeUInt32BE(100_000, 16); // IHDR width
  assert.throws(() => decodePng(huge), /too large/);
  // A 1×1 picture whose data unpacks to far more than one row.
  const bomb = Buffer.from(encodePng(1000, 1000, Buffer.alloc(1000 * 1000 * 4)));
  bomb.writeUInt32BE(1, 16);
  bomb.writeUInt32BE(1, 20);
  assert.throws(() => decodePng(bomb));
  assert.throws(() => decodePng(small.subarray(0, small.length - 20)), /cut short|damaged/);
});
