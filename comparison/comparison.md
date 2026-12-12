# Comparison with other libraries

How `tldts` compares with the other JavaScript libraries that split hostnames
into public suffix, domain and subdomain with the
[Public Suffix List](https://publicsuffix.org/list/).

Measured on 2026-11-23 with Node 26.13.1 on an Apple M4, taking the median of 5
runs. Versions: tldts 7.5.5, tldts-icann 7.5.5, tldts-experimental 7.5.5, psl 1.15.0, tldjs 2.3.2, parse-domain 8.3.0, tld-extract 2.1.0, @gorhill/publicsuffixlist 3.0.1, haraka-tld 1.3.4.

In short:

- **Speed**: on hostnames, `tldts` is 3 to 5 times faster than `tldjs` and
  `tld-extract`, and 11 to 19 times faster than `psl`. On full URLs, it is 13 to
  15 times faster than `tldjs` and `tld-extract`; the others don't take URLs.
  Only `@gorhill/publicsuffixlist` is faster on hostnames, but it takes no URLs,
  gives no subdomain, doesn't detect IP addresses, and needs the list shipped
  and loaded separately (334 KB, or 74 KB with brotli).
- **Correctness**: `tldts` passes every Public Suffix List test case and gives
  no domain for IP addresses.
- **Size**: once compressed, `tldts-icann` (ICANN section only) is the smallest
  bundle that includes its list, and `tldts-experimental` starts fastest.

## Features

| Library                   | URLs | IP addresses | TypeScript types | Browsers |
| :------------------------ | :--: | :----------: | :--------------: | :------: |
| **tldts** (all three)     | yes  |     yes      |     built in     |   yes    |
| psl                       |  no  |      no      |     built in     |   yes    |
| tldjs                     | yes  |     yes      |  `@types/tldjs`  |   yes    |
| parse-domain              |  no  |     yes      |     built in     |   yes    |
| tld-extract               | yes  |     yes      |        no        |    no    |
| @gorhill/publicsuffixlist |  no  |      no      |        no        |   yes    |
| haraka-tld                |  no  |     yes      |        no        |    no    |

"IP addresses" means that IP addresses get no domain. "Browsers" means that the
package can be bundled for the browser (`tld-extract` and `haraka-tld` import
Node built-ins).

## Throughput

Millions of calls per second, each library with its default options. Higher is
better. A dash means the library lacks the function or doesn't take URLs.

| Library                   | `getDomain` (`.com`-like) | `getDomain` (`.co.uk`-like) | `getDomain` (full URLs) | `getSubdomain` | `getPublicSuffix` |
| :------------------------ | ------------------------: | --------------------------: | ----------------------: | -------------: | ----------------: |
| **tldts**                 |                      10.6 |                         7.9 |                     6.8 |            9.3 |              13.1 |
| **tldts-icann**           |                      11.7 |                         8.3 |                     7.0 |            9.6 |              14.3 |
| **tldts-experimental**    |                      11.3 |                         6.9 |                     6.8 |            9.7 |              13.7 |
| psl                       |                       0.7 |                         0.7 |                       — |            0.7 |               0.7 |
| tldjs                     |                       2.6 |                         2.9 |                     0.5 |            2.5 |               2.8 |
| parse-domain              |                     0.005 |                       0.003 |                       — |          0.005 |             0.005 |
| tld-extract               |                       2.4 |                         2.4 |                     0.5 |            2.4 |               2.4 |
| @gorhill/publicsuffixlist |                      11.2 |                        13.7 |                       — |              — |              11.2 |
| haraka-tld                |                       0.8 |                         0.9 |                       — |              — |                 — |

## Correctness

Share of cases passed. Higher is better.

| Library                   | Public Suffix List test cases | IP addresses (no domain) |
| :------------------------ | ----------------------------: | -----------------------: |
| **tldts**                 |                          100% |                     100% |
| **tldts-icann**           |                          100% |                     100% |
| **tldts-experimental**    |                          100% |                     100% |
| psl                       |                          100% |                      40% |
| tldjs                     |                          100% |                     100% |
| parse-domain              |                           83% |                     100% |
| tld-extract               |                           83% |                     100% |
| @gorhill/publicsuffixlist |                           94% |                      40% |
| haraka-tld                |                           96% |                     100% |

## Size, start-up and memory

Each package bundled for the browser with esbuild and minified. Start-up covers
the import and a first call, and memory is the heap used once loaded. Lower is
better.

| Library                   |  Minified |  gzip | brotli | Start-up | Memory | Dependencies  |
| :------------------------ | --------: | ----: | -----: | -------: | -----: | :------------ |
| **tldts**                 |    133 KB | 47 KB |  41 KB |   3.1 ms | 1.2 MB | `tldts-core`  |
| **tldts-icann**           |     87 KB | 31 KB |  27 KB |   2.6 ms | 0.8 MB | `tldts-core`  |
| **tldts-experimental**    |    109 KB | 50 KB |  36 KB |   1.9 ms | 0.8 MB | `tldts-core`  |
| psl                       |    157 KB | 43 KB |  36 KB |   8.0 ms | 1.9 MB | `punycode`    |
| tldjs                     |    218 KB | 62 KB |  54 KB |  11.0 ms | 3.8 MB | `punycode`    |
| parse-domain              |     87 KB | 35 KB |  32 KB |  11.0 ms | 3.7 MB | `is-ip`       |
| tld-extract               | Node only |     — |      — |   3.6 ms | 1.2 MB | none          |
| @gorhill/publicsuffixlist |      6 KB |  2 KB |   2 KB |   7.5 ms | 0.1 MB | none          |
| haraka-tld                | Node only |     — |      — |  15.8 ms | 2.6 MB | `punycode.js` |
