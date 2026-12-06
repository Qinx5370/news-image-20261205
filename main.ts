// news-image-20261205 entry (Node 22, standard library only).
// The image beside this file is the entry: a front page summing up the world news
// of Saturday 5 December 2026. This program copies it to the output directory
// the grader provides, and warns on stderr if the image breaks the gate limits
// (at most 1 MiB, at most 1024 by 1024 pixels).
//
// Local run:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { closeSync, fstatSync, openSync, readSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;
const MAX_WIDTH = 1024;
const MAX_HEIGHT = 1024;

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const target = join(outDir, "entry.png");

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);
if (!existsSync(target)) {
  console.error("main.ts: entry.png was not written to the output directory");
  process.exit(1);
}

const warnings = checkImage(source);
for (const warning of warnings) {
  console.error(`main.ts: ${warning}`);
}

// Read the PNG header (IHDR) of `path` and report every gate limit it breaks.
// Returns an empty list when the file is a valid PNG inside the limits.
// Only the first 33 bytes are read: the 8-byte signature, the 25-byte IHDR chunk.
function checkImage(path: string): string[] {
  const problems: string[] = [];
  if (!existsSync(path)) {
    return ["entry.png is missing next to main.ts"];
  }
  const size = statSync(path).size;
  if (size > MAX_BYTES) {
    problems.push(`entry.png is ${size.toLocaleString("en-US")} bytes, over the 1 MiB cap`);
  }
  const fd = openSync(path, "r");
  let head: Buffer;
  try {
    head = Buffer.alloc(33);
    head = head.subarray(0, readSync(fd, head, 0, head.length, 0));
  } finally {
    closeSync(fd);
  }
  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const isPng =
    head.length >= 24 &&
    pngMagic.every((byte, i) => head[i] === byte) &&
    head.subarray(12, 16).toString("latin1") === "IHDR";
  if (!isPng) {
    problems.push("entry.png is not a PNG file");
    return problems;
  }
  const width = head.readUInt32BE(16);
  const height = head.readUInt32BE(20);
  if (width > MAX_WIDTH || height > MAX_HEIGHT) {
    problems.push(
      `entry.png is ${width}x${height} pixels, over the ${MAX_WIDTH}x${MAX_HEIGHT} cap`,
    );
  }
  return problems;
}
