# tldts-experimental - Blazing Fast URL Parsing (experimental)

`tldts` extracts the hostname, domain, public suffix and subdomain from a URL or
a hostname, using the [Public Suffix List][public suffix list].

`tldts-experimental` is [`tldts`](https://www.npmjs.com/package/tldts) with the
list stored as packed hashes rather than a trie. It has the same API and passes
the same tests, but makes a different trade-off: see
[how it differs](#how-it-differs-from-tldts).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/remusao/tldts/master/comparison/bench2/report/charts/readme-hero.dark.svg">
  <img alt="tldts registrable-domain throughput vs popular public-suffix libraries — getDomain operations per second, higher is better" src="https://raw.githubusercontent.com/remusao/tldts/master/comparison/bench2/report/charts/readme-hero.svg" width="840">
</picture>

> `getDomain` calls per second on real-world hostnames ending in a single-label
> suffix such as `.com`, on Node 26. Higher is better. More in the
> [full comparison][comparison].

- **Fast**: about 0.1 µs per call, 3 to 19 times faster than `tldjs`,
  `tld-extract` and `psl`.
- **Complete**: URLs, hostnames and email addresses; Unicode and punycode; IPv4
  and IPv6 detection; ICANN and private suffixes; special-use names.
- **Light**: no third-party dependencies, TypeScript types, ESM, CommonJS and
  UMD bundles, and a fresh copy of the list in every release.

# How it differs from `tldts`

Packed hashes are a probabilistic data structure. Measured against `tldts` on
Node 26 (Apple M4), `tldts-experimental`:

- starts faster (about 1.9 ms to import and make a first call, against 3.1 ms)
  and uses less memory (about 0.8 MB of heap, against 1.2 MB);
- is smaller minified (109 KB, against 133 KB) and with brotli (36 KB, against
  41 KB), but not with gzip (50 KB, against 47 KB);
- runs at about the same speed: `getDomain` is about 7% faster on hostnames
  ending in a single-label suffix such as `.com`, and about 13% slower on those
  ending in a multi-label suffix such as `.co.uk`.

The price is a small risk of false positives, as with a Bloom filter. And since
single-label rules such as `uk` are not stored, a single-label rule you pass in
`extraSuffixes` that the list already has is reported in the section of your
rule.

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

Every function takes a URL or a hostname, plus optional [options](#options). It
returns `null` for a part the input lacks: an invalid input has no parts at all,
an IP address has only a hostname, and `localhost` has no domain.

| Function                                  | Returns                                          | For `https://a.b.example.co.uk/` |
| :---------------------------------------- | :----------------------------------------------- | :------------------------------- |
| `parse(input, options?)`                  | all the fields below, in one object              |                                  |
| `getHostname(input, options?)`            | the hostname                                     | `'a.b.example.co.uk'`            |
| `getDomain(input, options?)`              | the registrable domain (public suffix + 1 label) | `'example.co.uk'`                |
| `getSubdomain(input, options?)`           | the labels before the domain                     | `'a.b'`                          |
| `getPublicSuffix(input, options?)`        | the public suffix                                | `'co.uk'`                        |
| `getDomainWithoutSuffix(input, options?)` | the domain minus its public suffix               | `'example'`                      |
| `getFullDomain(input, options?)`          | the subdomain and the domain together            | `'a.b.example.co.uk'`            |

`parse` also returns:

- `isIp`: `true` for an IPv4 or IPv6 address, which has a hostname but no
  domain (`parse('http://[::1]/')` gives the hostname `'::1'`);
- `isIcann` and `isPrivate`: the section of the list the public suffix comes
  from. Both are `false` when the list doesn't know the top-level label, as in
  `foo.unknown`: its default rule then makes that label the suffix;
- `isSpecialUse`: whether the hostname is reserved for special use, if you pass
  `detectSpecialUse` (`null` otherwise).

The single-value functions are a little faster than `parse`, since they skip
the parts they don't return and allocate no object.

# Options

| Option                | Default | Effect                                                                                                                      |
| :-------------------- | :------ | :-------------------------------------------------------------------------------------------------------------------------- |
| `allowPrivateDomains` | `false` | Also use the private section of the list (`github.io`, `s3.amazonaws.com`, ...). See [private suffixes](#private-suffixes). |
| `allowIcannDomains`   | `true`  | Use the ICANN section of the list (`com`, `co.uk`, ...).                                                                    |
| `extractHostname`     | `true`  | When `false`, take each input as a hostname, as given: no extraction or validation, and about 30% faster.                   |
| `validateHostname`    | `true`  | Return `null` for an invalid hostname, such as `a b.com`.                                                                   |
| `detectIp`            | `true`  | Recognize IP addresses, which have no domain. When `false`, IPv4 is split like a domain and IPv6 is rejected.               |
| `detectSpecialUse`    | `false` | Set `isSpecialUse`. See [special-use names](#special-use-names).                                                            |
| `validHosts`          | `null`  | Hostnames to treat as registrable domains. See [`localhost` and internal hosts](#localhost-and-internal-hosts).             |
| `extraSuffixes`       | `null`  | Suffixes to add to the list. See [your own suffixes](#your-own-suffixes).                                                   |
| `mixedInputs`         | `true`  | A performance hint that changes no result. Leave it alone.                                                                  |

# Common tasks

## Private suffixes

By default, `tldts` only uses the ICANN section of the list. Its private
section holds the domains under which services such as GitHub Pages or Amazon
S3 give each user a site of their own. Browsers rely on it to scope cookies, and
`psl` uses it by default. To use it too, pass `allowPrivateDomains: true`:

```js
getDomain('user.github.io'); // 'github.io'
getDomain('user.github.io', { allowPrivateDomains: true }); // 'user.github.io'
```

## `localhost` and internal hosts

The list's default rule makes any top-level label it doesn't know a public
suffix, so `localhost` has no domain. To treat a host as a registrable domain,
list it in `validHosts`:

```js
getDomain('localhost'); // null
getDomain('localhost', { validHosts: ['localhost'] }); // 'localhost'
getSubdomain('vhost.localhost', { validHosts: ['localhost'] }); // 'vhost'
```

## Your own suffixes

To add suffixes the list lacks, write them in its syntax (`foo.com`,
`*.foo.com`, `!a.foo.com`) under the section they belong to:

```js
getDomain('foo.us.com'); // 'us.com'
getDomain('foo.us.com', { extraSuffixes: { icann: ['us.com'] } }); // 'foo.us.com'

parse('a.b.cdn.example', {
  allowPrivateDomains: true,
  extraSuffixes: { private: ['*.cdn.example', '!www.cdn.example'] },
}); // publicSuffix: 'b.cdn.example', domain: 'a.b.cdn.example', isPrivate: true
```

## Special-use names

Some names are reserved for special use: `localhost`, `*.local`, `*.test`,
`*.invalid`, `*.onion`, `*.alt`, `home.arpa`, `example.com` and a few more.
`isIcann` and `isPrivate` don't flag them. To detect them, pass
`detectSpecialUse: true`, which follows the IANA
[Special-Use Domain Names](https://www.iana.org/assignments/special-use-domain-names/)
registry:

```js
parse('http://printer.local/', { detectSpecialUse: true }).isSpecialUse; // true
```

## Hostnames known in advance

If your inputs are already hostnames (from `new URL(url).hostname`, say), pass
`extractHostname: false` to skip extraction and validation:

```js
getDomain('www.example.co.uk', { extractHostname: false }); // 'example.co.uk'
```

# Which package?

All three packages share the same API and pass the same tests.

| Package              | List                             | Use it                                                                                  |
| :------------------- | :------------------------------- | :-------------------------------------------------------------------------------------- |
| `tldts`              | the whole list, as a trie        | by default                                                                              |
| `tldts-icann`        | the ICANN section only           | when you never need private suffixes: it is the smallest (27 KB with brotli, not 41 KB) |
| `tldts-experimental` | the whole list, as packed hashes | when start-up time and memory matter most, at the cost of rare false positives          |

# Migrating from `psl`

`psl` uses the private section of the list by default, so pass
`allowPrivateDomains: true` to get the same suffixes:

| `psl`                       | `tldts`                                                                             |
| :-------------------------- | :---------------------------------------------------------------------------------- |
| `psl.get(host)`             | `getDomain(host, { allowPrivateDomains: true })`                                    |
| `psl.parse(host).tld`       | `getPublicSuffix(host, { allowPrivateDomains: true })`                              |
| `psl.parse(host).sld`       | `getDomainWithoutSuffix(host, { allowPrivateDomains: true })`                       |
| `psl.parse(host).subdomain` | `getSubdomain(host, { allowPrivateDomains: true })` (`''` where `psl` gives `null`) |

`tldts` also takes URLs, so you don't need to extract the hostname first.

# Limitations and security considerations

`tldts` splits a **hostname** into public suffix, domain and subdomain by exact
lookup in the [Public Suffix List][public suffix list]. It also accepts a full
**URL** and extracts the hostname itself. That extraction is fast
(`getHostname(url)` takes about 100 ns, against 200 ns for
`new URL(url).hostname` on Node 26.13) and agrees with `new URL` on all 12,000
URLs of a real-world sample. But it is pragmatic, not a compliant
[WHATWG URL](https://url.spec.whatwg.org/) parser:

- **Little normalization.** The host comes back as written, with two
  exceptions. It is lower-cased, non-ASCII letters included, when it holds an
  ASCII capital or was percent-decoded (`A.ПР.СРБ` gives `a.пр.срб`, while
  `a.ПР.СРБ` stays as is). And with `validateHostname` (the default), the host
  of a special URL such as `https:` is percent-decoded as browsers do
  (`https://%74racker.com/` gives `tracker.com`). A host that decodes to nothing
  valid (`%2F`, `%FF`) gives `null`, and so does the escaped host of a
  non-special URL (`foo://ex%61mple.com/`), which browsers keep as written.
  There is no IDNA mapping or punycode conversion: `example。com` is a single
  label and `example.ｃｏｍ` gets the suffix `ｃｏｍ`, so normalize such hosts
  with `new URL` first. IPv4 addresses are not canonicalized (`0x7f.1` stays
  `0x7f.1`), and IPv6 addresses lose their brackets but are not zero-compressed.
- **Lenient parsing.** Bare `host:port`, `user@host`, unbracketed IPv6 (which
  `new URL` rejects), out-of-range ports and trailing dots are all accepted.
  Without `//`, `tel:5551234` reads as a host and a port (hostname `tel`, just
  like `localhost:8080`), but a special scheme takes precedence, as in browsers
  (`http:8080` is the host `8080`).
- **IP addresses are detected as browsers detect them.** `isIp` is `true` for
  every IPv4 notation (`127.1`, `0x7f.0.0.1`, `2130706433`), for IPv6
  (`::ffff:127.0.0.1` included), and for hosts that browsers read as IPv4 once
  they map non-ASCII characters (`１２７.０.０.１`, or `127.0.0.1` followed by a
  zero-width space). The hostname itself comes back as given. A host ending in a
  number that is no valid IPv4 address (`1.2.3.4.5`, `example.123`) gives no
  hostname, whatever the scheme, unless `detectIp`, `validateHostname` or
  `extractHostname` is off. With `detectIp: false`, IPv4 is split like a domain
  and IPv6 is rejected.
- **`validHosts` and `extraSuffixes` are matched as written.** Give them in
  lower case, and in the same form (Unicode or punycode) as the hostnames you
  parse. `validHosts` returns the first match, not the longest.

For a **security decision** (origin checks, SSRF allow and deny lists, cookie
scoping, ...), let a compliant parser such as
[`new URL()`](https://developer.mozilla.org/en-US/docs/Web/API/URL/URL) extract
the hostname, and use `tldts` only to split it, with `extractHostname: false`.
The two can then never disagree about where the host is:

```js
const { getDomain } = require('tldts-experimental');

const { hostname } = new URL(untrustedUrl); // throws on invalid input
const domain = getDomain(hostname, { extractHostname: false });
```

With `extractHostname: false`, the input is used exactly as given, except that
trailing dots are stripped: no lower-casing, percent-decoding, IDNA conversion
or validation.

# Keeping the list up to date

The list ships inside the package, and each release carries its latest
version. Update regularly to pick up new suffixes.

# Contributors

`tldts` grew out of the excellent `tld.js` library and owes its existence to
the [many contributors](https://github.com/remusao/tldts/graphs/contributors)
who have worked on it. Thanks also to Mozilla for the
[Public Suffix List][public suffix list].

# License

[MIT License](https://github.com/remusao/tldts/blob/master/LICENSE).

[public suffix list]: https://publicsuffix.org/list/
[comparison]: https://github.com/remusao/tldts/blob/master/comparison/comparison.md
