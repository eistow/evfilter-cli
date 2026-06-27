export type BlockRange = {
  fromBlock: bigint;
  toBlock: bigint;
};

const QUANTITY_PATTERN = /^(?:0x[0-9a-fA-F]+|[0-9]+)$/;
const RANGE_PATTERN = /^((?:0x[0-9a-fA-F]+|[0-9]+))(?:-((?:0x[0-9a-fA-F]+|[0-9]+)))?$/;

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
