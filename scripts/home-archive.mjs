#!/usr/bin/env node
// Generates src/data/home-archive.json: the part of the legacy archive `/` shows.
//
// `/` renders on demand, and importing the 6.4 MB archive there cost every cold
// start its full parse (issue #144). tests/home-archive.test.mjs fails if this
// file and the archive disagree, so re-run with --write after a content migration.
//
// Usage:
//   node --experimental-strip-types scripts/home-archive.mjs --write

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { buildLegacyMetadata, getLegacyHeadline, getLegacyPageByPath } from '../src/lib/legacy-content.ts'
import { formatLegacyPostDate, getLegacyPostHref, getRecentLegacyPosts } from '../src/lib/legacy-posts.ts'

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data/home-archive.json')

if (process.argv[2] !== '--write') {
  console.error('Usage: node --experimental-strip-types scripts/home-archive.mjs --write')
  process.exit(2)
}

const extract = {
  metadata: buildLegacyMetadata(getLegacyPageByPath('/')),
  recentPosts: getRecentLegacyPosts(3).map((post) => ({
    href: getLegacyPostHref(post),
    title: getLegacyHeadline(post),
    date: formatLegacyPostDate(post),
  })),
}

fs.writeFileSync(OUT, `${JSON.stringify(extract, null, 2)}\n`)
console.log(`Wrote ${OUT}`)
