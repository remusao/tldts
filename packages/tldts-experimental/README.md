# `tldts-experimental`

> smaller, experimental version of `tldts`. It exposes the exact same API and
> is subjected to the same tests as the main library, but offers a different
> trade-off in terms of space, speed and accuracy.

See README.md from `tldts` for more details about the API.

## Differences with tldts

The default `tldts` package is what you should use most of the time and what is
imported out of the box. It makes use of an optimized trie data-structure and
delivers very good performances. The `tldts-experimental` package instead
implements a _probabilistic data-structure_ (packed hashes). Measured on Node
26 (Apple M4), it:

- Is smaller: 111 KB minified instead of 135 KB (37 KB instead of 42 KB with
  brotli, though 51 KB instead of 48 KB with gzip), and uses less memory once
  loaded (about 0.8 MB of heap instead of 1.2 MB)
- Loads faster (about 1.9 ms instead of 3.1 ms to import and make a first call)
- Runs at about the same speed (`getDomain` is about 7% faster on hostnames
  with a single-label suffix such as `.com`, and about 13% slower on hostnames
  with a multi-label suffix such as `.co.uk`)

The drawback is that there might be some _unlikely_ false positive (think bloom filters).

Single-label rules (e.g. `uk`) are not stored, so with `extraSuffixes` a
single-label extra rule equal to a built-in one reports the extra rule's
section.

For more details, check the documentation from the following files:

- [building](https://github.com/remusao/tldts/blob/master/packages/tldts-utils/src/builders/hashes.ts)
- [lookups](./src/packed-hashes.ts)
