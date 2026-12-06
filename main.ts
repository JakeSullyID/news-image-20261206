// news-image-20261206 — thin copier.
// Copies the pre-rendered entry.png next to this file into the output
// directory, after gating it on size and PNG dimensions. Node stdlib only.
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const MAX_SIDE = 1024;

function fail(message) {
  console.error("error: " + message);
  process.exit(1);
}

function main() {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";

  // Create the output dir, then empty its CONTENTS only. The output dir
  // itself is never removed: on the grader it can be a mount point and
  // removing it fails the whole run.
  fs.mkdirSync(outDir, { recursive: true });
  for (const child of fs.readdirSync(outDir)) {
    fs.rmSync(path.join(outDir, child), { recursive: true, force: true });
  }

  const here = path.dirname(fileURLToPath(import.meta.url));
  const srcPath = path.join(here, "entry.png");
  if (!fs.existsSync(srcPath)) fail("entry.png not found next to main.ts");
  const bytes = fs.readFileSync(srcPath);

  // Gate 1: file size.
  if (bytes.length > MAX_BYTES) {
    fail("entry.png is " + bytes.length + " bytes, over the 1048576 limit");
  }

  // Gate 2: PNG signature + IHDR dimensions (bytes 16-23, big-endian).
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(pngSig)) {
    fail("entry.png is not a PNG file");
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width > MAX_SIDE || height > MAX_SIDE) {
    fail("entry.png is " + width + "x" + height + ", over the 1024x1024 limit");
  }

  const destPath = path.join(outDir, "entry.png");
  fs.writeFileSync(destPath, bytes);

  // Read the copy back and compare byte-for-byte with the source.
  const written = fs.readFileSync(destPath);
  if (!written.equals(bytes)) {
    fail("entry.png read-back does not match the source bytes");
  }

  console.log("wrote " + destPath + " (" + width + "x" + height + ", " + bytes.length + " bytes)");
}

main();
