export type BlockRange = {
  fromBlock: bigint;
  toBlock: bigint;
};

export type LogFilter = {
  fromBlock: string;
  toBlock: string;
  topics: string[];
};

const QUANTITY_PATTERN = /^(?:0x[0-9a-fA-F]+|[0-9]+)$/;
const RANGE_PATTERN = /^((?:0x[0-9a-fA-F]+|[0-9]+))(?:-((?:0x[0-9a-fA-F]+|[0-9]+)))?$/;
const TOPIC_PATTERN = /^0x[0-9a-f]*$/;

export function parseQuantity(value: string): bigint {
  const text = value.trim();
  if (!QUANTITY_PATTERN.test(text)) {
    throw new Error(`invalid block quantity: ${value}`);
  }
  return BigInt(text);
}

export function formatQuantity(value: bigint): string {
  if (value < 0n) {
    throw new Error("block quantity cannot be negative");
  }
  return `0x${value.toString(16)}`;
}

export function parseRange(spec: string): BlockRange {
  const text = spec.trim();
  const match = RANGE_PATTERN.exec(text);
  if (!match) {
    throw new Error(`invalid block range: ${spec}`);
  }
  const fromBlock = parseQuantity(match[1]);
  const toBlock = match[2] === undefined ? fromBlock : parseQuantity(match[2]);
  if (fromBlock > toBlock) {
    throw new Error(`range start is after range end: ${spec}`);
  }
  return { fromBlock, toBlock };
}

export function normalizeTopic(value: string): string {
  const topic = value.trim().toLowerCase();
  if (!TOPIC_PATTERN.test(topic)) {
    throw new Error(`invalid topic: ${value}`);
  }
  const digits = topic.slice(2);
  if (digits.length === 0 || digits.length % 2 !== 0 || digits.length > 64) {
    throw new Error(`topic must be 1 to 32 bytes of hex: ${value}`);
  }
  return topic;
}

export function parseTopics(values: string[]): string[] {
  const topics: string[] = [];
  for (const value of values) {
    for (const part of value.split(",")) {
      if (part.trim() === "") {
        continue;
      }
      topics.push(normalizeTopic(part));
    }
  }
  return topics;
}

export function chunkRange(range: BlockRange, window: number): BlockRange[] {
  if (!Number.isInteger(window) || window <= 0) {
    throw new Error("window must be a positive integer");
  }
  const size = BigInt(window);
  const chunks: BlockRange[] = [];
  for (let start = range.fromBlock; start <= range.toBlock; start += size) {
    const candidate = start + size - 1n;
    const end = candidate > range.toBlock ? range.toBlock : candidate;
    chunks.push({ fromBlock: start, toBlock: end });
  }
  return chunks;
}

export function buildFilters(spec: string, topicValues: string[], window = 1000): LogFilter[] {
  const range = parseRange(spec);
  const topics = parseTopics(topicValues);
  return chunkRange(range, window).map((chunk) => ({
    fromBlock: formatQuantity(chunk.fromBlock),
    toBlock: formatQuantity(chunk.toBlock),
    topics,
  }));
}
