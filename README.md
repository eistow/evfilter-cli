# evfilter-cli

`evfilter-cli` turns a block window and one or more log topics into ready-to-send `eth_getLogs` filter objects. It is useful when an RPC provider limits how many blocks a single query may span.

## Quick start

Run the CLI from a checkout with Node 22:

```sh
node --experimental-strip-types src/evfilter.ts 18000000-18000250 --topic 0xdd --window 100
```

Example output:

```json
[
  {
    "fromBlock": "0x112a880",
    "toBlock": "0x112a8e3",
    "topics": [
      "0xdd"
    ]
  },
  {
    "fromBlock": "0x112a8e4",
    "toBlock": "0x112a947",
    "topics": [
      "0xdd"
    ]
  },
  {
    "fromBlock": "0x112a948",
    "toBlock": "0x112a97a",
    "topics": [
      "0xdd"
    ]
  }
]
```

## What it does

- Accepts decimal or `0x` block numbers in `start-end` form.
- Splits the inclusive range into windows of at most `--window` blocks.
- Normalizes topics to lowercase and accepts repeated `--topic` flags or comma-separated values.
- Prints JSON that can be passed to an Ethereum JSON-RPC client.

## Options

| Flag | Meaning |
| --- | --- |
| `--topic <hex>` | Topic to match. Repeat the flag or pass `0xaa,0xbb`. |
| `--window <blocks>` | Maximum block span per filter. Defaults to `1000`. |
| `--compact` | Print compact JSON instead of indented JSON. |
| `-h`, `--help` | Show usage text. |

Block numbers are parsed as `bigint`, so large ranges do not lose precision. Topic values must contain an even number of hex digits between 1 and 32 bytes.

## Project layout

- `src/filter.ts` contains range parsing, topic normalization, chunking, and filter construction.
- `src/evfilter.ts` contains the CLI argument parser and output handling.
- `tests/filter.test.ts` covers the helpers and CLI output.

## Development

Run the test suite with Node's built-in test runner:

```sh
node --experimental-strip-types --test tests/*.test.ts
```

Check the TypeScript files with:

```sh
node --experimental-strip-types --check src/filter.ts
node --experimental-strip-types --check src/evfilter.ts
```

## Limits

The tool builds query objects only. It does not call an RPC endpoint, retry failed requests, or merge results. Use `--window` below your provider's block-range limit.

## License

MIT. See `LICENSE`.
