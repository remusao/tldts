#!/usr/bin/env node

'use strict';

// Writes the README of the tldts, tldts-icann and tldts-experimental packages
// from the root README.md, so that each npm package page holds the whole guide.
// tldts gets a copy; the other two get the same guide with their own name and
// what differs for them. Run it after changing the root README; with --check,
// it only exits with an error if a package README is not up to date.

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../../..');
const guide = fs.readFileSync(path.join(root, 'README.md'), 'utf8');

// Replace `from` (which must occur, exactly once unless `all`) by `to`.
function replace(text, from, to, all = false) {
  const count = text.split(from).length - 1;
  if (count === 0 || (count > 1 && !all)) {
    throw new Error(
      `expected ${all ? 'some' : 'one'} "${from}" in README.md, found ${count}`,
    );
  }
  return text.split(from).join(to);
}

// Replace the body of the section under heading `heading` (up to the next
// heading of the same or a higher level) by `body`.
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
  // Only the tldts package ships the command-line interface.
  text = replace(
    text,
    'From the command line, `npx tldts <url>` prints the `parse` result as JSON;\nwithout an argument, it reads one URL per line from standard input.\n\n',
    '',
  );
  return text;
}

function icann() {
  let text = forPackage(
    'tldts-icann',
    'tldts-icann - Blazing Fast URL Parsing (ICANN section only)',
    `
\`tldts-icann\` is [\`tldts\`](https://www.npmjs.com/package/tldts) with only the
ICANN section of the list: the same API, in the smallest bundle (27 KB with
brotli instead of 41 KB). It knows no private suffix such as \`github.io\`: use
\`tldts\` if you need them.`,
  );
  text = replace(text, 'ICANN and private suffixes;', 'ICANN suffixes;');
  text = replace(
    text,
    "Also use the list's private section (`github.io`, `s3.amazonaws.com`, ...): see [private suffixes](#private-suffixes).",
    'Use the private rules passed in `extraSuffixes`: see [private suffixes](#private-suffixes).',
  );
  text = replaceSection(
    text,
    '## Private suffixes',
    `
\`tldts-icann\` contains only the ICANN section of the list, not its private
section, where services such as GitHub Pages or Amazon S3 list the domains under
which their users get their own sites. So it gives \`github.io\` for
\`user.github.io\` whatever the options: \`allowPrivateDomains: true\` only enables
the private rules you pass in \`extraSuffixes\`. To use the private section, use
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
\`psl\` uses the private section of the list by default, which \`tldts-icann\`
does not contain: to migrate from \`psl\`, use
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
list stored in packed hashes instead of a trie: the same API and the same tests,
with a different trade-off (see [how it differs](#how-it-differs-from-tldts)).`,
  );
  text = replace(
    text,
    '\n# Install\n',
    `
# How it differs from \`tldts\`

The list is stored in packed hashes, a probabilistic data structure. Measured
against \`tldts\` on Node 26 (Apple M4), \`tldts-experimental\`:

- starts up faster (about 1.9 ms instead of 3.1 ms to import and make a first
  call) and uses less memory (about 0.8 MB of heap instead of 1.2 MB);
- is smaller minified (109 KB instead of 133 KB) and with brotli (36 KB instead
  of 41 KB), but not with gzip (50 KB instead of 47 KB);
- runs at about the same speed: \`getDomain\` is about 7% faster on hostnames with
  a single-label suffix such as \`.com\`, and about 13% slower on hostnames with a
  multi-label suffix such as \`.co.uk\`.

The drawback is the possibility of rare false positives, as with Bloom filters.
And since single-label rules (such as \`uk\`) are not stored, a single-label rule
passed in \`extraSuffixes\` that is also in the list is reported in the section of
the extra rule.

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
