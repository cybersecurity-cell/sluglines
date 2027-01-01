// `/` renders on demand, so whatever its modules import is paid on every cold
// start. It used to import the whole 6.4 MB WordPress archive for one page's
// metadata and three post titles (issue #144). It now reads a small extract, and
// this file holds the two halves of that: the extract says exactly what the
// archive says, and only the prerendered archive pages can reach the archive.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

import { buildLegacyMetadata, getLegacyHeadline, getLegacyPageByPath } from '../src/lib/legacy-content.ts'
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

// The pages that ARE the archive, built once and served as files. Everything else
// is checked, so a new route is covered without anyone remembering to add it.
const ARCHIVE_FILES = ['src/app/feed/route.ts', 'src/app/search/articles.json/route.ts']
const ARCHIVE_PAGES = ['[...legacyPath]', 'about-slugging', 'about-us', 'app', 'blog', 'blog/[year]', 'news', 'news/[year]'].map(
  (route) => `src/app/${route}/page.tsx`
).concat('src/app/search/page.tsx', ARCHIVE_FILES)

for (const file of ARCHIVE_FILES) {
  assert.match(
    fs.readFileSync(path.join(root, file), 'utf8'),
    /^export const dynamic = 'force-static'$/m,
    `${file} may read the archive only because it is built once`
  )
}
assert.equal(runtimeGraph('src/components/ArticleSearch.tsx').has(ARCHIVE), false, 'the archive must not ship to the browser')

const entries = fs
  .readdirSync(path.join(root, 'src/app'), { recursive: true })
  .map((file) => `src/app/${file.split(path.sep).join('/')}`)
  .filter((file) => /\/(page|route|layout|error|not-found)\.tsx?$/.test(file))
  .concat('src/proxy.ts')

// The walker has to be able to find the archive, or "not found" means nothing.
for (const page of ARCHIVE_PAGES) {
  assert.ok(runtimeGraph(page).has(ARCHIVE), `${page} no longer reads the archive: take it off the list`)
}

const checked = entries.filter((file) => !ARCHIVE_PAGES.includes(file))
assert.ok(checked.includes('src/app/page.tsx') && checked.includes('src/app/login/page.tsx'), 'the scan found the app')
for (const entry of checked) {
  assert.equal(runtimeGraph(entry).has(ARCHIVE), false, `${entry} loads the whole legacy archive when it starts`)
}

// --- the extract says what the archive says ---------------------------------

const extract = JSON.parse(fs.readFileSync(path.join(root, EXTRACT), 'utf8'))
const stale = `${EXTRACT} is stale: run node --experimental-strip-types scripts/home-archive.mjs --write`

assert.deepEqual(extract.metadata, buildLegacyMetadata(getLegacyPageByPath('/')), stale)
assert.deepEqual(
  extract.recentPosts,
  getRecentLegacyPosts(3).map((post) => ({
    href: getLegacyPostHref(post),
    title: getLegacyHeadline(post),
    date: formatLegacyPostDate(post),
  })),
  stale
)

console.log(`home-archive: PASS (${checked.length} entries checked)`)
