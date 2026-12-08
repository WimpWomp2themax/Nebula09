/*
 * Draws a 256x256 galaxy icon and packs it into desktop/nebula.ico.
 * Pure Node — no native image libraries. Run via build-exe.mjs.
 */

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const SIZE = 256;
const CX = SIZE / 2;
const CY = SIZE / 2;

// --- Tiny PNG encoder -------------------------------------------------------
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([length, typeBuf, data, crc]);
}

function encodePng(rgba, width, height) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// --- Galaxy drawing ---------------------------------------------------------
const pixels = Buffer.alloc(SIZE * SIZE * 4);

const TAU = Math.PI * 2;
const armTwist = 3.6;
const armCount = 2;

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const nx = (x + 0.5 - CX) / CX;
    const ny = (y + 0.5 - CY) / CY;
    const r = Math.hypot(nx, ny);
    const theta = Math.atan2(ny, nx);

    // Rounded-square mask so the icon sits nicely on any background.
    const edge = 0.92;
    const square =
      smooth(edge + 0.06, edge - 0.02, Math.abs(nx)) *
      smooth(edge + 0.06, edge - 0.02, Math.abs(ny));

    let red = 4;
    let green = 3;
    let blue = 14;

    // Soft outer haze.
    const haze = Math.exp(-r * 2.6) * 0.55;
    red += 42 * haze;
    green += 16 * haze;
    blue += 68 * haze;

    // Two trailing spiral arms.
    for (let arm = 0; arm < armCount; arm++) {
      const phase = theta - arm * (TAU / armCount) + Math.log(Math.max(r, 0.05)) * armTwist;
      const wobble = Math.sin(phase * 2 + r * 9) * 0.22;
      const distance = Math.abs(Math.sin(phase / 2 + wobble));
      const armGlow = Math.exp(-Math.pow(distance * 3.1, 1.7));
      const radial = smooth(0.06, 0.24, r) * (1 - smooth(0.42, 0.78, r));
      const amount = armGlow * radial;

      // Inner arms glow pink, outer arms fade to cyan-violet.
      const cool = smooth(0.16, 0.62, r);
      red += amount * (255 - cool * 175);
      green += amount * (58 + cool * 145);
      blue += amount * (172 + cool * 75);
    }

    // Hot pink core.
    const core = Math.exp(-Math.pow(r * 6.2, 1.5));
    red += 255 * core;
    green += 210 * core;
    blue += 235 * core;

    // A scatter of stars.
    const starSeed = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    const star = starSeed - Math.floor(starSeed);
    if (star > 0.997 && r < 0.95) {
      const s = (star - 0.997) / 0.003;
      red += 255 * s;
      green += 255 * s;
      blue += 255 * s;
    }

    const alpha = square * clamp01(0.16 + Math.exp(-r * 1.35) * 1.4 + core * 0.8);
    const i = (y * SIZE + x) * 4;
    pixels[i] = clamp01(red / 255) * 255;
    pixels[i + 1] = clamp01(green / 255) * 255;
    pixels[i + 2] = clamp01(blue / 255) * 255;
    pixels[i + 3] = clamp01(alpha) * 255;
  }
}

const png = encodePng(pixels, SIZE, SIZE);

// ICO container with a single PNG-compressed 256x256 image.
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // icon
header.writeUInt16LE(1, 4); // one image

const entry = Buffer.alloc(16);
entry[0] = 0; // width 256
entry[1] = 0; // height 256
entry[2] = 0; // palette
entry[3] = 0; // reserved
entry.writeUInt16LE(1, 4); // color planes
entry.writeUInt16LE(32, 6); // bits per pixel
entry.writeUInt32LE(png.length, 8);
entry.writeUInt32LE(header.length + entry.length, 12);

const ico = Buffer.concat([header, entry, png]);
const out = path.join(__dirname, 'nebula.ico');
fs.writeFileSync(out, ico);

const pngOut = path.join(__dirname, 'nebula.png');
fs.writeFileSync(pngOut, png);

console.log(`icon: ${out} (${(ico.length / 1024).toFixed(1)} KB)`);
console.log(`icon: ${pngOut} (${(png.length / 1024).toFixed(1)} KB)`);
