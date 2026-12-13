// Reads a designer's screenshot exactly, so an import takes real values instead of guesses:
// the main colours and where they sit, the colour at a point, a region saved as its own picture,
// and the picture's size in points. No dependencies: PNG is read here; on a Mac other formats
// (JPEG, HEIC, WebP) are turned into PNG first with the system's own `sips`.
//
//   npm run read-picture -- size    <picture>
//   npm run read-picture -- colours <picture> [--top 12]
//   npm run read-picture -- at      <picture> <x,y> [x,y …]        (points, or pixels with --px)
//   npm run read-picture -- crop    <picture> <x,y,w,h> <out.png>  (points, or pixels with --px)
//   --scale 3 says how many pixels make a point when the width does not tell (a cut-out region).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

/** Width of a phone screenshot in pixels → its scale (iPhone @3x/@2x, Android ~2.6x–3.5x). */
const KNOWN_WIDTHS = new Map([
  [1320, 3], [1290, 3], [1284, 3], [1206, 3], [1179, 3], [1170, 3], [1125, 3], [1080, 3],
  [1242, 3], [828, 2], [750, 2], [640, 2], [1440, 3.5], [1344, 3.5], [1008, 2.625],
]);

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

/** The largest picture read here: well beyond any phone or desktop screenshot. */
const MAX_SIDE = 16384;
const MAX_PIXELS = 64 * 1024 * 1024;

/** Decodes a PNG into { width, height, rgba } (8 bits a channel). */
export function decodePng(buffer) {
  if (!buffer.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error("Not a PNG picture.");
  let offset = 8;
  let header = null;
  let palette = null;
  let paletteAlpha = null;
  const data = [];
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    if (offset + 12 + length > buffer.length) throw new Error("The PNG is cut short or damaged.");
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const body = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      if (length < 13) throw new Error("The PNG header is damaged.");
      header = {
        width: body.readUInt32BE(0),
        height: body.readUInt32BE(4),
        depth: body[8],
        colourType: body[9],
        interlace: body[12],
      };
    } else if (type === "PLTE") palette = body;
    else if (type === "tRNS") paletteAlpha = body;
    else if (type === "IDAT") data.push(body);
    else if (type === "IEND") break;
    offset += 12 + length;
  }
  if (!header) throw new Error("The PNG has no header.");
  const { width, height, depth, colourType, interlace } = header;
  if (!width || !height || width > MAX_SIDE || height > MAX_SIDE || width * height > MAX_PIXELS) {
    throw new Error(`The picture is ${width}×${height}: too large to read here.`);
  }
  if (interlace) throw new Error("Interlaced PNG: save it again without interlacing.");
  if (depth !== 8 && depth !== 16 && !(colourType === 3 && depth <= 8)) {
    throw new Error(`PNG with ${depth}-bit ${colourType === 0 ? "grey" : "colour"} is not read here.`);
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colourType];
  if (!channels) throw new Error(`Unknown PNG colour type ${colourType}.`);
  const bitsPerPixel = channels * depth;
  const bytesPerPixel = Math.max(1, bitsPerPixel >> 3);
  const stride = Math.ceil((width * bitsPerPixel) / 8);
  // The unpacked picture can be no larger than its rows: a small file cannot unpack into gigabytes.
  const raw = zlib.inflateSync(Buffer.concat(data), { maxOutputLength: (stride + 1) * height });
  const rows = Buffer.alloc(stride * height);
  let previous = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = rows.subarray(y * stride, (y + 1) * stride);
    for (let i = 0; i < stride; i++) {
      const left = i >= bytesPerPixel ? out[i - bytesPerPixel] : 0;
      const up = previous[i];
      const upLeft = i >= bytesPerPixel ? previous[i - bytesPerPixel] : 0;
      const value = line[i];
      out[i] =
        filter === 0 ? value
        : filter === 1 ? value + left
        : filter === 2 ? value + up
        : filter === 3 ? value + ((left + up) >> 1)
        : value + paeth(left, up, upLeft);
    }
    previous = out;
  }
  const rgba = Buffer.alloc(width * height * 4);
  const sample = (row, index) => {
    if (depth === 16) return rows[row * stride + index * 2];
    if (depth === 8) return rows[row * stride + index];
    const perByte = 8 / depth;
    const byte = rows[row * stride + Math.floor(index / perByte)];
    const shift = 8 - depth * ((index % perByte) + 1);
    return (byte >> shift) & ((1 << depth) - 1);
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      const base = x * channels;
      if (colourType === 3) {
        const i = sample(y, x);
        rgba[o] = palette[i * 3];
        rgba[o + 1] = palette[i * 3 + 1];
        rgba[o + 2] = palette[i * 3 + 2];
        rgba[o + 3] = paletteAlpha && i < paletteAlpha.length ? paletteAlpha[i] : 255;
      } else if (colourType === 0 || colourType === 4) {
        const g = sample(y, base);
        rgba[o] = rgba[o + 1] = rgba[o + 2] = g;
        rgba[o + 3] = colourType === 4 ? sample(y, base + 1) : 255;
      } else {
        rgba[o] = sample(y, base);
        rgba[o + 1] = sample(y, base + 1);
        rgba[o + 2] = sample(y, base + 2);
        rgba[o + 3] = colourType === 6 ? sample(y, base + 3) : 255;
      }
    }
  }
  return { width, height, rgba };
}

/** Encodes RGBA pixels as a PNG. */
export function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const chunk = (type, body) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length, 0);
    head.write(type, 4, "ascii");
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(Buffer.concat([head.subarray(4), body])) >>> 0, 0);
    return Buffer.concat([head, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    PNG_SIGNATURE,
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Reads any picture: PNG directly, other formats through macOS `sips`. */
export function readPicture(file) {
  const buffer = fs.readFileSync(file);
  if (buffer.subarray(0, 8).equals(PNG_SIGNATURE)) return decodePng(buffer);
  if (process.platform !== "darwin") {
    throw new Error("Only PNG is read here: save the screenshot as PNG and try again.");
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "read-picture-"));
  try {
    const out = path.join(dir, "picture.png");
    // A full path, so a file name starting with "-" is never read as an option.
    execFileSync("sips", ["-s", "format", "png", path.resolve(file), "--out", out], { stdio: "ignore" });
    return decodePng(fs.readFileSync(out));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** The picture's scale: pixels per point, from its width (1 when it is not a known phone). */
export function scaleOf(width) {
  if (KNOWN_WIDTHS.has(width)) return KNOWN_WIDTHS.get(width);
  if (width >= 1000) return 3;
  if (width >= 600) return 2;
  return 1;
}

const hex = (r, g, b) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;

/** The main colours: share of the picture, and where most of each sits (in points). */
export function mainColours(picture, { top = 12, scale = 1 } = {}) {
  const { width, height, rgba } = picture;
  const buckets = new Map();
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 400_000)));
  let counted = 0;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const o = (y * width + x) * 4;
      if (rgba[o + 3] < 200) continue;
      const key = ((rgba[o] >> 3) << 10) | ((rgba[o + 1] >> 3) << 5) | (rgba[o + 2] >> 3);
      let b = buckets.get(key);
      if (!b) buckets.set(key, (b = { n: 0, r: 0, g: 0, b: 0, x0: x, x1: x, y0: y, y1: y, ys: [] }));
      b.n++;
      b.r += rgba[o];
      b.g += rgba[o + 1];
      b.b += rgba[o + 2];
      if (x < b.x0) b.x0 = x;
      if (x > b.x1) b.x1 = x;
      if (y < b.y0) b.y0 = y;
      if (y > b.y1) b.y1 = y;
      if (b.ys.length < 4000) b.ys.push(y);
      counted++;
    }
  }
  const sorted = [...buckets.values()].sort((a, b) => b.n - a.n);
  const merged = [];
  for (const b of sorted) {
    const colour = [b.r / b.n, b.g / b.n, b.b / b.n];
    const near = merged.find(
      (m) => Math.hypot(m.colour[0] - colour[0], m.colour[1] - colour[1], m.colour[2] - colour[2]) < 10,
    );
    if (near) {
      near.n += b.n;
      near.x0 = Math.min(near.x0, b.x0);
      near.x1 = Math.max(near.x1, b.x1);
      near.y0 = Math.min(near.y0, b.y0);
      near.y1 = Math.max(near.y1, b.y1);
      continue;
    }
    merged.push({ ...b, colour });
  }
  return merged
    .filter((m) => m.n / counted >= 0.002)
    .slice(0, top)
    .map((m) => {
      const ys = [...m.ys].sort((a, b) => a - b);
      const mid = ys[Math.floor(ys.length / 2)] ?? m.y0;
      return {
        hex: hex(...m.colour.map(Math.round)),
        share: Math.round((m.n / counted) * 1000) / 10,
        box: [m.x0, m.y0, m.x1 - m.x0, m.y1 - m.y0].map((v) => Math.round(v / scale)),
        mostlyAt: Math.round(mid / scale),
      };
    });
}

export function colourAt(picture, x, y) {
  const { width, height, rgba } = picture;
  const px = Math.min(width - 1, Math.max(0, Math.round(x)));
  const py = Math.min(height - 1, Math.max(0, Math.round(y)));
  const o = (py * width + px) * 4;
  return { hex: hex(rgba[o], rgba[o + 1], rgba[o + 2]), alpha: rgba[o + 3] };
}

export function cropPicture(picture, x, y, w, h) {
  const left = Math.max(0, Math.round(x));
  const top = Math.max(0, Math.round(y));
  const width = Math.min(picture.width - left, Math.round(w));
  const height = Math.min(picture.height - top, Math.round(h));
  if (width <= 0 || height <= 0) throw new Error("The region is outside the picture.");
  const out = Buffer.alloc(width * height * 4);
  for (let row = 0; row < height; row++) {
    picture.rgba.copy(
      out,
      row * width * 4,
      ((top + row) * picture.width + left) * 4,
      ((top + row) * picture.width + left + width) * 4,
    );
  }
  return encodePng(width, height, out);
}

const numbers = (text) => String(text).split(",").map(Number);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const inPixels = args.includes("--px");
  const valueOf = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 ? Number(args[i + 1]) : null;
  };
  const top = valueOf("--top") ?? 12;
  const givenScale = valueOf("--scale");
  const rest = args.filter((a, i) => {
    if (a === "--px") return false;
    if (a === "--top" || a === "--scale") return false;
    return !(i > 0 && (args[i - 1] === "--top" || args[i - 1] === "--scale"));
  });
  const [command, file, ...more] = rest;
  const usage =
    "Usage: npm run read-picture -- <size | colours | at | crop> <picture> …  (see scripts/read-picture.mjs)";
  try {
    if (!command || !file) throw new Error(usage);
    const picture = readPicture(file);
    const scale = givenScale ?? scaleOf(picture.width);
    const unit = inPixels ? 1 : scale;
    if (command === "size") {
      console.log(
        `${picture.width} × ${picture.height} px at ${scale}x: ${Math.round(picture.width / scale)} × ${Math.round(picture.height / scale)} pt`,
      );
    } else if (command === "colours" || command === "colors") {
      console.log(
        `${inPixels ? "Pixels" : `Points at ${scale}x`}. Share of the picture, box x,y,w,h, and the line where it mostly sits.`,
      );
      for (const c of mainColours(picture, { top, scale: unit })) {
        console.log(`${c.hex}  ${String(c.share).padStart(5)}%  box ${c.box.join(",")}  mostly at y ${c.mostlyAt}`);
      }
    } else if (command === "at") {
      if (!more.length) throw new Error(usage);
      for (const point of more) {
        const [x, y] = numbers(point);
        const c = colourAt(picture, x * unit, y * unit);
        console.log(`${point}  ${c.hex}${c.alpha < 255 ? ` (alpha ${c.alpha})` : ""}`);
      }
    } else if (command === "crop") {
      const [region, out] = more;
      if (!region || !out) throw new Error(usage);
      const [x, y, w, h] = numbers(region);
      fs.writeFileSync(out, cropPicture(picture, x * unit, y * unit, w * unit, h * unit));
      console.log(`Saved ${out}`);
    } else {
      throw new Error(usage);
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
