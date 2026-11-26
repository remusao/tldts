# tldts-experimental

[`tldts`](https://github.com/remusao/tldts#readme) with the whole
[Public Suffix List](https://publicsuffix.org/list/) stored in packed hashes, a
probabilistic data structure, instead of a trie: the same API and the same
tests, with a different trade-off.

```bash
npm install tldts-experimental
```

```js
const { getDomain } = require('tldts-experimental');

getDomain('https://www.example.co.uk/path'); // 'example.co.uk'
```

Measured against `tldts` on Node 26 (Apple M4), it:

- starts up faster (about 1.9 ms instead of 3.1 ms to import and make a first
  call) and uses less memory (about 0.8 MB of heap instead of 1.2 MB);
- is smaller minified (109 KB instead of 133 KB) and with brotli (36 KB instead
  of 41 KB), but not with gzip (50 KB instead of 47 KB);
- runs at about the same speed: `getDomain` is about 7% faster on hostnames with
  a single-label suffix such as `.com`, and about 13% slower on hostnames with a
  multi-label suffix such as `.co.uk`.

The drawback is the possibility of rare false positives, as with Bloom filters.
And since single-label rules (such as `uk`) are not stored, a single-label rule
passed in `extraSuffixes` that is also in the list is reported in the section of
the extra rule.

Everything else (functions, options, results, limitations) is as documented in
the [`tldts` README](https://github.com/remusao/tldts#readme). The data
structure is built by
[`hashes.ts`](https://github.com/remusao/tldts/blob/master/packages/tldts-utils/src/builders/hashes.ts)
and read by [`packed-hashes.ts`](https://github.com/remusao/tldts/blob/master/packages/tldts-experimental/src/packed-hashes.ts).
