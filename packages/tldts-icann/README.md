# tldts-icann

[`tldts`](https://github.com/remusao/tldts#readme) with only the ICANN section
of the [Public Suffix List](https://publicsuffix.org/list/): the same API, in
the smallest bundle (27 KB with brotli instead of 41 KB).

```bash
npm install tldts-icann
```

```js
const { getDomain, parse } = require('tldts-icann');

getDomain('https://www.example.co.uk/path'); // 'example.co.uk'
getDomain('user.github.io'); // 'github.io'
```

Use it when you never need the private section, where services such as GitHub
Pages or Amazon S3 list the domains under which their users get their own sites:
`tldts-icann` gives `github.io` for `user.github.io` even with
`allowPrivateDomains: true`, which then only enables private rules passed in
`extraSuffixes`.

Everything else (functions, options, results, limitations) is as documented in
the [`tldts` README](https://github.com/remusao/tldts#readme).
