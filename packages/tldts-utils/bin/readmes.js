#!/usr/bin/env node

'use strict';

// Writes the READMEs of the tldts, tldts-icann and tldts-experimental packages
// from the root README.md, so that each npm package page holds the whole guide.
// tldts gets an exact copy; the other two get their own name and a note on what
// sets them apart. Run it after editing the root README. With --check, it
// writes nothing and fails if a package README is out of date.

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../../..');
const guide = fs.readFileSync(path.join(root, 'README.md'), 'utf8');

// Replaces `from` with `to`. `from` must occur exactly once, or at least once
// with `all`.
function replace(text, from, to, all = false) {
  const count = text.split(from).length - 1;
  if (count === 0 || (count > 1 && !all)) {
    throw new Error(
      `expected ${all ? 'some' : 'one'} "${from}" in README.md, found ${count}`,
    );
  }
  return text.split(from).join(to);
}

// Replaces the body of the section under `heading`, up to the next heading of
// the same or a higher level, with `body`.
function replaceSection(text, heading, body) {
  const start = text.indexOf(`\n${heading}\n`);
  if (start === -1) {
    throw new Error(`no "${heading}" section in README.md`);
  }
  const level = heading.indexOf(' ');
  const bodyStart = start + heading.length + 2;
  const next = text.slice(bodyStart).search(new RegExp(`\\n#{1,${level}} `));
  const end = next === -1 ? text.length : bodyStart + next + 1;
  return `${text.slice(0, bodyStart)}\n${body.trim()}\n\n${text.slice(end)}`;
}

function forPackage(name, title, intro) {
  let text = guide;
  text = replace(text, '# tldts - Blazing Fast URL Parsing\n', `# ${title}\n`);
  text = replace(text, '\n<picture>', `\n${intro.trim()}\n\n<picture>`);
  text = replace(text, 'npm install tldts\n', `npm install ${name}\n`);
  text = replace(text, "require('tldts')", `require('${name}')`, true);
  text = replace(text, "from 'tldts'", `from '${name}'`, true);
  // Only the tldts package ships the command-line interface: drop its examples,
  // from their introduction up to the next section.
  const cli = text.indexOf('From the command line, `npx tldts`');
  const api = text.indexOf('\n# API\n', cli);
  if (cli === -1 || api === -1) {
    throw new Error('no command-line examples before "# API" in README.md');
  }
  text = text.slice(0, cli) + text.slice(api + 1);
  return text;
}

function icann() {
  let text = forPackage(
    'tldts-icann',
    'tldts-icann - Blazing Fast URL Parsing (ICANN section only)',
    `
\`tldts-icann\` is [\`tldts\`](https://www.npmjs.com/package/tldts) with only the
ICANN section of the list: the same API in the smallest bundle (27 KB with
brotli, against 41 KB). It knows none of the private suffixes, such as
\`github.io\`. If you need them, use \`tldts\`.`,
  );
  text = replace(text, 'ICANN and private suffixes;', 'ICANN suffixes;');
  text = replace(
    text,
    'Also use the private section of the list (`github.io`, `s3.amazonaws.com`, ...). See [private suffixes](#private-suffixes).',
    'Use the private rules passed in `extraSuffixes`. See [private suffixes](#private-suffixes).',
  );
  text = replaceSection(
    text,
    '## Private suffixes',
    `
\`tldts-icann\` leaves out the private section of the list, which holds the
domains under which services such as GitHub Pages or Amazon S3 give each user a
site of their own. It gives \`github.io\` for \`user.github.io\` whatever the
options: \`allowPrivateDomains: true\` only enables the private rules you pass in
\`extraSuffixes\`. For the private section, use
[\`tldts\`](https://www.npmjs.com/package/tldts) with \`allowPrivateDomains: true\`.

\`\`\`js
getDomain('user.github.io'); // 'github.io'
getDomain('user.github.io', { allowPrivateDomains: true }); // 'github.io'
\`\`\``,
  );
  text = replaceSection(
    text,
    '# Migrating from `psl`',
    `
\`psl\` uses the private section of the list by default, and \`tldts-icann\`
doesn't have it. To migrate from \`psl\`, use
[\`tldts\`](https://www.npmjs.com/package/tldts) with \`allowPrivateDomains: true\`.`,
  );
  return text;
}

function experimental() {
  let text = forPackage(
    'tldts-experimental',
    'tldts-experimental - Blazing Fast URL Parsing (experimental)',
    `
\`tldts-experimental\` is [\`tldts\`](https://www.npmjs.com/package/tldts) with the
list stored as packed hashes rather than a trie. It has the same API and passes
the same tests, but makes a different trade-off: see
[how it differs](#how-it-differs-from-tldts).`,
  );
  text = replace(
    text,
    '\n# Install\n',
    `
# How it differs from \`tldts\`

Packed hashes are a probabilistic data structure. Measured against \`tldts\` on
Node 26 (Apple M4), \`tldts-experimental\`:

- starts faster (about 1.9 ms to import and make a first call, against 3.1 ms)
  and uses less memory (about 0.8 MB of heap, against 1.2 MB);
- is smaller minified (109 KB, against 133 KB) and with brotli (36 KB, against
  41 KB), but not with gzip (50 KB, against 47 KB);
- runs at about the same speed: \`getDomain\` is about 7% faster on hostnames
  ending in a single-label suffix such as \`.com\`, and about 13% slower on those
  ending in a multi-label suffix such as \`.co.uk\`.

The price is a small risk of false positives, as with a Bloom filter. And since
single-label rules such as \`uk\` are not stored, a single-label rule you pass in
\`extraSuffixes\` that the list already has is reported in the section of your
rule.

# Install
`,
  );
  return text;
}

async function main() {
  const prettier = require('prettier');
  let stale = false;
  for (const [name, generate] of Object.entries({
    tldts: () => guide,
    'tldts-icann': icann,
    'tldts-experimental': experimental,
  })) {
    const file = path.join(root, 'packages', name, 'README.md');
    const options = await prettier.resolveConfig(file);
    const text = await prettier.format(generate(), {
      ...options,
      filepath: file,
    });
    if (process.argv.includes('--check')) {
      if (fs.readFileSync(file, 'utf8') !== text) {
        console.error(
          `${path.relative(root, file)} is not up to date: run yarn generate-readmes`,
        );
        stale = true;
      }
    } else {
      fs.writeFileSync(file, text);
    }
  }
  process.exitCode = stale ? 1 : 0;
}

main();
