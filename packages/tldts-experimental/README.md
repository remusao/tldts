# tldts-experimental - Blazing Fast URL Parsing (experimental)

`tldts` extracts the hostname, domain, public suffix and subdomain of URLs and
hostnames, using the [Public Suffix List][public suffix list].

`tldts-experimental` is [`tldts`](https://www.npmjs.com/package/tldts) with the
list stored in packed hashes instead of a trie: the same API and the same tests,
with a different trade-off (see [how it differs](#how-it-differs-from-tldts)).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/remusao/tldts/master/comparison/bench2/report/charts/readme-hero.dark.svg">
  <img alt="tldts registrable-domain throughput vs popular public-suffix libraries — getDomain operations per second, higher is better" src="https://raw.githubusercontent.com/remusao/tldts/master/comparison/bench2/report/charts/readme-hero.svg" width="840">
</picture>

> `getDomain` throughput on real-world hostnames with a single-label suffix (such as `.com`), on Node 26 (higher is better). See the [full comparison][comparison].

- **Fast**: about 0.1 µs per call, 3 to 19 times faster than `tldjs`,
  `tld-extract` and `psl`.
- **Complete**: URLs, hostnames and email addresses; Unicode and punycode; IPv4
  and IPv6 detection; ICANN and private suffixes; special-use names.
- **Light**: no third-party dependency, TypeScript types, ESM, CommonJS and UMD
  bundles, and the latest list in each release.

# How it differs from `tldts`

The list is stored in packed hashes, a probabilistic data structure. Measured
against `tldts` on Node 26 (Apple M4), `tldts-experimental`:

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

# Install

```bash
npm install tldts-experimental
```

# Quick start

```js
const {
  parse,
  getDomain,
  getSubdomain,
  getPublicSuffix,
} = require('tldts-experimental');
// or: import { parse, getDomain, getSubdomain, getPublicSuffix } from 'tldts-experimental';

getDomain('https://www.example.co.uk/path'); // 'example.co.uk'
getSubdomain('https://www.example.co.uk/path'); // 'www'
getPublicSuffix('https://www.example.co.uk/path'); // 'co.uk'

parse('https://www.example.co.uk/path');
// {
//   domain: 'example.co.uk',
//   domainWithoutSuffix: 'example',
//   hostname: 'www.example.co.uk',
//   isIcann: true,
//   isIp: false,
//   isPrivate: false,
//   isSpecialUse: null,
//   publicSuffix: 'co.uk',
//   subdomain: 'www',
// }
```

# API

Every function takes a URL or a hostname and optional [options](#options), and
returns `null` when the input has no such part: an invalid input has none, an IP
address has only a hostname, and `localhost` has no domain.

| Function                                  | Returns                                          | For `https://a.b.example.co.uk/` |
| :---------------------------------------- | :----------------------------------------------- | :------------------------------- |
| `parse(input, options?)`                  | every field below, in one object                 |                                  |
| `getHostname(input, options?)`            | the hostname                                     | `'a.b.example.co.uk'`            |
| `getDomain(input, options?)`              | the registrable domain (public suffix + 1 label) | `'example.co.uk'`                |
| `getSubdomain(input, options?)`           | what comes before the domain                     | `'a.b'`                          |
| `getPublicSuffix(input, options?)`        | the public suffix                                | `'co.uk'`                        |
| `getDomainWithoutSuffix(input, options?)` | the domain without its public suffix             | `'example'`                      |
| `getFullDomain(input, options?)`          | the subdomain and domain together                | `'a.b.example.co.uk'`            |

`parse` also returns:

- `isIp`: whether the hostname is an IPv4 or IPv6 address (`parse('http://[::1]/')`
  gives the hostname `'::1'`, `isIp: true` and no domain);
- `isIcann` and `isPrivate`: which section of the list the public suffix comes
  from (both `false` for a top-level label the list does not know, such as
  `foo.unknown`, which the list's default rule makes a suffix of its own);
- `isSpecialUse`: whether the hostname is a special-use name, with the
  `detectSpecialUse` option (`null` otherwise).

The single-value functions are a little faster than `parse`: they skip the parts
they do not return and allocate no result object.

# Options

| Option                | Default | Effect                                                                                                                        |
| :-------------------- | :------ | :---------------------------------------------------------------------------------------------------------------------------- |
| `allowPrivateDomains` | `false` | Also use the list's private section (`github.io`, `s3.amazonaws.com`, ...): see [private suffixes](#private-suffixes).        |
| `allowIcannDomains`   | `true`  | Use the list's ICANN section (`com`, `co.uk`, ...).                                                                           |
| `extractHostname`     | `true`  | Set to `false` when inputs are hostnames already: they are then used as given, without extraction or validation, ~30% faster. |
| `validateHostname`    | `true`  | Give no hostname for an invalid one (such as `a b.com`).                                                                      |
| `detectIp`            | `true`  | Detect IP addresses, which have no domain. When `false`, IPv4 addresses are split like domains and IPv6 ones are rejected.    |
| `detectSpecialUse`    | `false` | Set `isSpecialUse`: see [special-use names](#special-use-names).                                                              |
| `validHosts`          | `null`  | Hostnames to treat as registrable domains: see [`localhost` and internal hosts](#localhost-and-internal-hosts).               |
| `extraSuffixes`       | `null`  | Suffixes to add to the list: see [your own suffixes](#your-own-suffixes).                                                     |
| `mixedInputs`         | `true`  | A performance hint that changes no result; leave it as is.                                                                    |

# Common tasks

## Private suffixes

By default, `tldts` uses only the ICANN section of the list. To also use its
private section, where services such as GitHub Pages or Amazon S3 list the
domains under which their users get their own sites (as browsers do for cookies
and `psl` does by default), pass `allowPrivateDomains: true`:

```js
getDomain('user.github.io'); // 'github.io'
getDomain('user.github.io', { allowPrivateDomains: true }); // 'user.github.io'
```

## `localhost` and internal hosts

A top-level label that the list does not know is a public suffix of its own, so
`localhost` has no domain. To treat a host as a registrable domain, list it in
`validHosts`:

```js
getDomain('localhost'); // null
getDomain('localhost', { validHosts: ['localhost'] }); // 'localhost'
getSubdomain('vhost.localhost', { validHosts: ['localhost'] }); // 'vhost'
```

## Your own suffixes

To use suffixes that the list does not include, pass them in its syntax
(`foo.com`, `*.foo.com`, `!a.foo.com`), per section:

```js
getDomain('foo.us.com'); // 'us.com'
getDomain('foo.us.com', { extraSuffixes: { icann: ['us.com'] } }); // 'foo.us.com'

parse('a.b.cdn.example', {
  allowPrivateDomains: true,
  extraSuffixes: { private: ['*.cdn.example', '!www.cdn.example'] },
}); // publicSuffix: 'b.cdn.example', domain: 'a.b.cdn.example', isPrivate: true
```

## Special-use names

Names reserved for special use, such as `localhost`, `*.local`, `*.test`,
`*.invalid`, `*.onion`, `*.alt`, `home.arpa` and `example.com`, are not marked
by `isIcann` or `isPrivate`. To detect them, pass `detectSpecialUse: true`; the
list follows the IANA
[Special-Use Domain Names](https://www.iana.org/assignments/special-use-domain-names/)
registry:

```js
parse('http://printer.local/', { detectSpecialUse: true }).isSpecialUse; // true
```

## Hostnames known in advance

When inputs are hostnames already (for instance from `new URL(url).hostname`),
pass `extractHostname: false` to skip extraction and validation:

```js
getDomain('www.example.co.uk', { extractHostname: false }); // 'example.co.uk'
```

# Which package?

The three packages have the same API and pass the same tests.

| Package              | List                             | When to use it                                                                                 |
| :------------------- | :------------------------------- | :--------------------------------------------------------------------------------------------- |
| `tldts`              | the whole list, in a trie        | by default                                                                                     |
| `tldts-icann`        | the ICANN section only           | when you never need private suffixes: the smallest bundle (27 KB with brotli instead of 41 KB) |
| `tldts-experimental` | the whole list, in packed hashes | when start-up time and memory matter most, accepting rare false positives                      |

# Migrating from `psl`

`psl` uses the private section of the list by default, so pass
`allowPrivateDomains: true` to get the same suffixes:

| `psl`                       | `tldts`                                                                             |
| :-------------------------- | :---------------------------------------------------------------------------------- |
| `psl.get(host)`             | `getDomain(host, { allowPrivateDomains: true })`                                    |
| `psl.parse(host).tld`       | `getPublicSuffix(host, { allowPrivateDomains: true })`                              |
| `psl.parse(host).sld`       | `getDomainWithoutSuffix(host, { allowPrivateDomains: true })`                       |
| `psl.parse(host).subdomain` | `getSubdomain(host, { allowPrivateDomains: true })` (`''` where `psl` gives `null`) |

Unlike `psl`, `tldts` also takes URLs, so there is no need to extract their
hostname first.

# Limitations and security considerations

`tldts` turns a **hostname** into its public suffix, domain and subdomain by exact lookup in the [Public Suffix List][public suffix list]. It also accepts a full **URL** and extracts the hostname itself, fast (`getHostname(url)` takes ≈100 ns versus ≈200 ns for `new URL(url).hostname` on Node 26.13) and with the same result for all of a 12k real-world-URL sample. But that extraction is pragmatic, not a compliant [WHATWG URL](https://url.spec.whatwg.org/) parser:

- **Little normalization**: the host is returned as written, except that it is lower-cased (non-ASCII letters included) when it holds an ASCII capital letter or was percent-decoded (`A.ПР.СРБ` gives `a.пр.срб`, `a.ПР.СРБ` stays as is), and that with `validateHostname` (the default) the host of a special URL such as `https:` is percent-decoded as browsers do (`https://%74racker.com/` gives `tracker.com`). A host that decodes to no valid one (`%2F`, `%FF`) gives `null`, as does the escaped host of a non-special URL (`foo://ex%61mple.com/`), which browsers keep as written. There is no IDNA mapping or punycode conversion (`example。com` is one label, and `example.ｃｏｍ` gets the suffix `ｃｏｍ`: normalize such hosts with `new URL` first), IPv4 is not canonicalized (`0x7f.1` stays `0x7f.1`), and IPv6 is returned without brackets and not zero-compressed.
- **Lenient parsing**: bare `host:port`, `user@host`, unbracketed IPv6 (which `new URL` rejects), out-of-range ports and trailing dots are accepted. Without `//`, `tel:5551234` is read as host and port (hostname `tel`, like `localhost:8080`), but a special scheme wins as in browsers (`http:8080` is the host `8080`).
- **IP addresses are detected as browsers do**: `isIp` is `true` for every IPv4 notation (`127.1`, `0x7f.0.0.1`, `2130706433`), for IPv6 (`::ffff:127.0.0.1` included) and for hosts browsers read as IPv4 after mapping non-ASCII characters (`１２７.０.０.１`, or `127.0.0.1` followed by a zero-width space); the hostname is returned as given. A host ending in a number that is no valid IPv4 (`1.2.3.4.5`, `example.123`) gives no hostname, whatever the scheme, unless `detectIp`, `validateHostname` or `extractHostname` is off. With `detectIp: false`, IPv4 is split like a domain and IPv6 is rejected.
- **`validHosts` and `extraSuffixes` are matched as written**: give them lower-cased and in the same form (Unicode or punycode) as the hostnames you parse. `validHosts` returns its first match, not the longest.

For a **security decision** (origin checks, SSRF allow/deny lists, cookie scoping, …), let a compliant parser such as [`new URL(...)`](https://developer.mozilla.org/en-US/docs/Web/API/URL/URL) extract the hostname, and use `tldts` only to split it, with `extractHostname: false`. The two then cannot disagree on where the host is:

```js
const { getDomain } = require('tldts-experimental');

const { hostname } = new URL(untrustedUrl); // throws on invalid input
const domain = getDomain(hostname, { extractHostname: false });
```

With `extractHostname: false`, the input is used as given except for trailing dots, which are stripped: no lower-casing, percent-decoding, IDNA conversion or validation.

# Keeping the list up to date

The list is part of the package: each release ships its latest version, so keep
`tldts` up to date.

# Contributors

`tldts` is based upon the excellent `tld.js` library and would not exist without
the [many contributors](https://github.com/remusao/tldts/graphs/contributors) who
worked on the project. Thanks as well to Mozilla's
[public suffix list][public suffix list].

# License

[MIT License](https://github.com/remusao/tldts/blob/master/LICENSE).

[public suffix list]: https://publicsuffix.org/list/
[comparison]: https://github.com/remusao/tldts/blob/master/comparison/comparison.md
