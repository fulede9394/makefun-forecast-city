// Forecast for a city that isn't: Drizzleford.
// A flat weather-bulletin voice that breaks on its own absurd weather.
// The entry is written to /output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt)
// and re-read byte-for-byte to prove the hand-off is exact.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";

// The bulletin board: limits for the forecast and the pieces it is built from.
const FORECAST_SPEC = Object.freeze({
  city: "Drizzleford",
  minChars: 1,
  maxChars: 120,
  fileName: "entry.txt",
  defaultOutDir: "/output",
});

// Forecast beats, in bulletin order: place, then the weather, then the advice.
const FORECAST_BEATS = Object.freeze([
  "Drizzleford:",
  "light rain, heavy rain, and rain with a chance of rain.",
  "Bring a towel.",
]);

// Join the beats into the single forecast line.
function composeForecast(beats: readonly string[]): string {
  return beats.join(" ");
}

// Check the forecast before it goes out: length, single line, no stray whitespace.
function validateForecast(line: string): void {
  if (line.length < FORECAST_SPEC.minChars || line.length > FORECAST_SPEC.maxChars) {
    throw new Error(`forecast is ${line.length} chars, outside ${FORECAST_SPEC.minChars}-${FORECAST_SPEC.maxChars}`);
  }
  if (line.trim() !== line) {
    throw new Error("forecast has leading or trailing whitespace");
  }
  if (line.includes("\n")) {
    throw new Error("forecast must be a single line");
  }
  if (/[\u0000-\u001F\u007F]/.test(line)) {
    throw new Error("forecast contains control characters");
  }
  if (!line.startsWith(`${FORECAST_SPEC.city}:`)) {
    throw new Error("forecast must name its invented city");
  }
}

// Short fingerprint of the line, printed as a receipt.
function fingerprint(line: string): string {
  return createHash("sha256").update(line, "utf8").digest("hex").slice(0, 12);
}

// Where the forecast goes: the harness dir, or the default.
function resolveOutDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? FORECAST_SPEC.defaultOutDir;
}

// Write the forecast, then read it back and compare byte-for-byte.
async function deliverForecast(line: string): Promise<void> {
  const outDir = resolveOutDir();
  await mkdir(outDir, { recursive: true });
  const target = join(outDir, FORECAST_SPEC.fileName);
  await writeFile(target, line, "utf8");
  const back = await readFile(target, "utf8");
  if (back !== line) {
    throw new Error("round-trip check failed: file differs from the forecast");
  }
  console.log(`FORECAST OK (${line.length} chars, sha256 ${fingerprint(line)}): ${line}`);
}

const forecast = composeForecast(FORECAST_BEATS);
validateForecast(forecast);
await deliverForecast(forecast);
