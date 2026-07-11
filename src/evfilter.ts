#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import { buildFilters } from "./filter.ts";

type Output = { write(chunk: string): unknown };

export type CliOptions = {
  rangeSpec: string;
  topics: string[];
  window: number;
  compact: boolean;
  help: boolean;
};

export function parseArgs(argv: string[]): CliOptions {
  const topics: string[] = [];
  const positional: string[] = [];
  let window = 1000;
  let compact = false;
  let help = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--topic") {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new Error("--topic requires a value");
      }
      topics.push(value);
      index += 1;
    } else if (arg === "--window") {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new Error("--window requires a value");
      }
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error("--window must be a positive integer");
      }
      window = parsed;
      index += 1;
    } else if (arg === "--compact") {
      compact = true;
    } else if (arg === "-h" || arg === "--help") {
      help = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }

  if (help) {
    return { rangeSpec: "", topics, window, compact, help };
  }
  if (positional.length !== 1) {
    throw new Error("expected exactly one block range");
  }
  return { rangeSpec: positional[0], topics, window, compact, help };
}

const HELP_TEXT = [
  "Usage: evfilter <start-end> [--topic <hex>] [--window <blocks>] [--compact]",
  "",
  "Build eth_getLogs filter objects for a block range.",
  "",
  "Options:",
  "  --topic <hex>      Topic to match; repeat or comma-separate values.",
  "  --window <blocks>  Maximum blocks per filter (default: 1000).",
  "  --compact          Print compact JSON instead of indented JSON.",
  "  -h, --help         Show this help text.",
].join("\n");

export function main(argv: string[], stdout: Output = process.stdout, stderr: Output = process.stderr): number {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      stdout.write(`${HELP_TEXT}\n`);
      return 0;
    }
    const filters = buildFilters(options.rangeSpec, options.topics, options.window);
    const spacing = options.compact ? undefined : 2;
    stdout.write(`${JSON.stringify(filters, null, spacing)}\n`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr.write(`evfilter: ${message}\n`);
    return 2;
  }
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = main(process.argv.slice(2));
}
