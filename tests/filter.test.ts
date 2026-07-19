import test from "node:test";
import assert from "node:assert/strict";

import {
  buildFilters,
  chunkRange,
  formatQuantity,
  normalizeTopic,
  parseQuantity,
  parseRange,
  parseTopics,
} from "../src/filter.ts";
import { main, parseArgs } from "../src/evfilter.ts";

class Capture {
  text = "";

  write(chunk: string): boolean {
    this.text += chunk;
    return true;
  }
}

test("parseQuantity accepts decimal and hex", () => {
  assert.equal(parseQuantity("42"), 42n);
  assert.equal(parseQuantity("0x2a"), 42n);
  assert.throws(() => parseQuantity("2.5"), /invalid block quantity/);
});

test("parseRange expands a single block", () => {
  assert.deepEqual(parseRange("100"), { fromBlock: 100n, toBlock: 100n });
  assert.deepEqual(parseRange("0x10-0x12"), { fromBlock: 16n, toBlock: 18n });
});

test("parseRange rejects reversed windows", () => {
  assert.throws(() => parseRange("20-10"), /range start is after range end/);
});

test("normalizeTopic lowercases and validates hex", () => {
  assert.equal(normalizeTopic("0xDD"), "0xdd");
  assert.throws(() => normalizeTopic("0xabc"), /1 to 32 bytes/);
  assert.throws(() => normalizeTopic("dd"), /invalid topic/);
});

test("parseTopics flattens repeated and comma-separated values", () => {
  assert.deepEqual(parseTopics(["0xAA,0xBB", "0xcc"]), ["0xaa", "0xbb", "0xcc"]);
  assert.deepEqual(parseTopics(["", "0x11"]), ["0x11"]);
});

test("chunkRange keeps the final window inclusive", () => {
  const chunks = chunkRange(parseRange("100-205"), 50);
  assert.deepEqual(chunks, [
    { fromBlock: 100n, toBlock: 149n },
    { fromBlock: 150n, toBlock: 199n },
    { fromBlock: 200n, toBlock: 205n },
  ]);
});

test("formatQuantity emits hex quantities", () => {
  assert.equal(formatQuantity(18000000n), "0x112a880");
  assert.throws(() => formatQuantity(-1n), /cannot be negative/);
});

test("buildFilters combines chunking and topics", () => {
  const filters = buildFilters("10-12", ["0xAA"], 2);
  assert.deepEqual(filters, [
    { fromBlock: "0xa", toBlock: "0xb", topics: ["0xaa"] },
    { fromBlock: "0xc", toBlock: "0xc", topics: ["0xaa"] },
  ]);
});

test("parseArgs reads repeated topics and window", () => {
  const options = parseArgs(["1-9", "--topic", "0xaa", "--topic", "0xbb", "--window", "3", "--compact"]);
  assert.deepEqual(options, {
    rangeSpec: "1-9",
    topics: ["0xaa", "0xbb"],
    window: 3,
    compact: true,
    help: false,
  });
});

test("main prints JSON and returns zero", () => {
  const stdout = new Capture();
  const stderr = new Capture();
  const code = main(["1-2", "--topic", "0xAA", "--window", "1"], stdout, stderr);
  assert.equal(code, 0);
  assert.equal(stderr.text, "");
  const filters = JSON.parse(stdout.text);
  assert.deepEqual(filters, [
    { fromBlock: "0x1", toBlock: "0x1", topics: ["0xaa"] },
    { fromBlock: "0x2", toBlock: "0x2", topics: ["0xaa"] },
  ]);
});

test("main reports usage errors on stderr", () => {
  const stdout = new Capture();
  const stderr = new Capture();
  const code = main(["20-10"], stdout, stderr);
  assert.equal(code, 2);
  assert.equal(stdout.text, "");
  assert.match(stderr.text, /range start is after range end/);
});
