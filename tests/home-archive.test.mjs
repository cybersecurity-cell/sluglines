// `/` renders on demand, so whatever its modules import is paid on every cold
// start. It used to import the whole 6.4 MB WordPress archive for one page's
// metadata and three post titles (issue #144). It now reads a small extract, and
// this file holds the two halves of that: the extract says exactly what the
// archive says, and nothing rendered on demand can reach the archive again.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

import { buildLegacyMetadata, getLegacyPageByPath } from '../src/lib/legacy-content.ts'
import { formatLegacyPostDate, getLegacyPostHref, getRecentLegacyPosts } from '../src/lib/legacy-posts.ts'

const root = process.cwd()
const ARCHIVE = 'src/data/legacy-site-content.json'
const EXTRACT = 'src/data/home-archive.json'

// --- the import graph -------------------------------------------------------

function resolveImport(from, specifier) {
  const base = specifier.startsWith('@/')
    ? path.join('src', specifier.slice(2))
    : specifier.startsWith('.')
      ? path.join(path.dirname(from), specifier)
      : null
  if (!base) return null

  const found = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']
    .map((suffix) => base + suffix)
    .find((file) => fs.existsSync(path.join(root, file)) && fs.statSync(path.join(root, file)).isFile())
  assert.ok(found, `${from}: cannot resolve ${specifier}, so the graph below it would go unchecked`)
  return found.split(path.sep).join('/')
}

/** Every file that runs when `entry` is loaded. Type-only imports are erased, so they do not count. */
function runtimeGraph(entry) {
  const seen = new Set()
  const queue = [entry]
  while (queue.length > 0) {
    const file = queue.pop()
    if (seen.has(file)) continue
    seen.add(file)
    if (!/\.tsx?$/.test(file)) continue

    const { outputText } = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
      fileName: file,
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext, jsx: ts.JsxEmit.Preserve },
    })
    for (const { fileName } of ts.preProcessFile(outputText, true, true).importedFiles) {
      const next = resolveImport(file, fileName)
      if (next) queue.push(next)
    }
  }
  return seen
}

const appFiles = fs
  .readdirSync(path.join(root, 'src/app'), { recursive: true })
  .map((file) => `src/app/${file.split(path.sep).join('/')}`)
const onDemand = appFiles.filter(
  (file) =>
    /\/(page|route)\.tsx?$/.test(file) &&
    /export const dynamic = 'force-dynamic'/.test(fs.readFileSync(path.join(root, file), 'utf8'))
)
assert.ok(onDemand.includes('src/app/page.tsx'), 'the home page is rendered on demand')

// The walker has to be able to find the archive, or "not found" means nothing.
assert.ok(runtimeGraph('src/app/blog/page.tsx').has(ARCHIVE), '/blog is prerendered from the archive')

for (const entry of [...onDemand, 'src/app/layout.tsx']) {
  assert.equal(runtimeGraph(entry).has(ARCHIVE), false, `${entry} loads the whole legacy archive on every cold start`)
}

// --- the extract says what the archive says ---------------------------------

const extract = JSON.parse(fs.readFileSync(path.join(root, EXTRACT), 'utf8'))
const stale = `${EXTRACT} is stale: run node --experimental-strip-types scripts/home-archive.mjs --write`

assert.deepEqual(extract.metadata, buildLegacyMetadata(getLegacyPageByPath('/')), stale)
assert.deepEqual(
  extract.recentPosts,
  getRecentLegacyPosts(3).map((post) => ({
    href: getLegacyPostHref(post),
    title: post.title,
    date: formatLegacyPostDate(post),
  })),
  stale
)

console.log(`home-archive: PASS (${onDemand.length} on-demand entries checked)`)
