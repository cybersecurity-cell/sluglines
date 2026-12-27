// Regression test for issue #192 — the preinstalled-Chromium lookup in
// playwright.config.ts.
//
// WHY A UNIT TEST AND NOT "RUN THE SUITE"
// ---------------------------------------------------------------------------
// The symptom of #192 was that `npm run e2e` could not start a browser at all on
// an image that had one: the lookup only knew `chromium-<build>/chrome-linux/
// chrome`, cloud session images lay the binary down at `chrome-linux64/chrome`,
// so it returned nothing and Playwright fell back to a pinned build it had never
// downloaded. Proving the fix by running the suite would need that image; proving
// it against a directory tree built here needs nothing, and checks the layouts
// this machine does not happen to have — which is exactly the failure mode, since
// the bug was invisible on whichever layout you were standing on.
//
// This asserts the resolution rules only. That a resolved binary actually launches
// is the e2e workflow's claim, not this file's.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { preinstalledChromium } from '../playwright.config.ts'

/** Builds a browsers directory and returns its path. `layout: null` means the build dir has no binary. */
function browsersRoot(builds) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sluglines-chromium-'))
  for (const { dir, layout } of builds) {
    if (layout === null) {
      fs.mkdirSync(path.join(root, dir), { recursive: true })
      continue
    }
    const binDir = path.join(root, dir, layout)
    fs.mkdirSync(binDir, { recursive: true })
    fs.writeFileSync(path.join(binDir, 'chrome'), '#!/bin/sh\n')
  }
  return root
}

const roots = []
function withRoot(builds) {
  const root = browsersRoot(builds)
  roots.push(root)
  return root
}

try {
  // ---------------------------------------------------------------------------
  // Both layouts resolve. `chrome-linux64` is #192's case; `chrome-linux` is the
  // layout that already worked and must keep working — a fix that traded one for
  // the other would just move the bug to the older images.
  // ---------------------------------------------------------------------------
  for (const layout of ['chrome-linux', 'chrome-linux64']) {
    const root = withRoot([{ dir: 'chromium-1243', layout }])
    const found = preinstalledChromium(root)

    assert.equal(found, `${root}/chromium-1243/${layout}/chrome`, `${layout} must resolve`)
    assert.ok(fs.existsSync(found), 'a resolved path must exist on disk')
  }
  console.log('  ok  both chrome-linux and chrome-linux64 resolve')

  // The exact shape issue #192 reports from the cloud session image.
  {
    const root = withRoot([{ dir: 'chromium-1243', layout: 'chrome-linux64' }])
    assert.ok(
      preinstalledChromium(root)?.endsWith('chromium-1243/chrome-linux64/chrome'),
      'the chromium-1243/chrome-linux64 image from #192 must be found'
    )
    console.log('  ok  the chromium-1243/chrome-linux64 image from #192 is found')
  }

  // ---------------------------------------------------------------------------
  // When both layouts are present under one build, the result is a real binary
  // rather than whichever name was hard-coded first.
  // ---------------------------------------------------------------------------
  {
    const root = withRoot([
      { dir: 'chromium-1243', layout: 'chrome-linux' },
      { dir: 'chromium-1243', layout: 'chrome-linux64' },
    ])
    const found = preinstalledChromium(root)
    assert.ok(found && fs.existsSync(found), 'a build carrying both layouts must still resolve to an existing binary')
    console.log('  ok  a build carrying both layouts resolves to an existing binary')
  }

  // ---------------------------------------------------------------------------
  // A newer build wins over an older one, including when only the newer one uses
  // the new layout — the mixed-image case an upgrade actually produces.
  //
  // Probed with equal-width build numbers because the ordering is a string sort;
  // comparing e.g. chromium-999 against chromium-1000 is a separate defect and is
  // deliberately not in this slice's scope.
  // ---------------------------------------------------------------------------
  {
    const root = withRoot([
      { dir: 'chromium-1208', layout: 'chrome-linux' },
      { dir: 'chromium-1254', layout: 'chrome-linux64' },
    ])
    assert.ok(
      preinstalledChromium(root)?.includes('chromium-1254'),
      'the newest build must win even when it is the one using the newer layout'
    )
    console.log('  ok  the newest build wins across layouts')
  }

  // ---------------------------------------------------------------------------
  // Falling back to undefined is a feature, not a failure: that is the CI path,
  // where `npx playwright install` owns the binary and an executablePath guess
  // would override a correct download with a wrong one.
  // ---------------------------------------------------------------------------
  {
    // `undefined` is not passed here: it selects the default parameter, which is
    // the environment variable. The unset case is asserted on its own below.
    assert.equal(preinstalledChromium(''), undefined, 'an empty browsers path must resolve to undefined')
    assert.equal(
      preinstalledChromium(path.join(os.tmpdir(), 'sluglines-chromium-does-not-exist')),
      undefined,
      'a browsers path that is not there must resolve to undefined, not throw'
    )

    const empty = withRoot([])
    assert.equal(preinstalledChromium(empty), undefined, 'a browsers directory with no builds must resolve to undefined')

    const noBinary = withRoot([{ dir: 'chromium-1243', layout: null }])
    assert.equal(
      preinstalledChromium(noBinary),
      undefined,
      'a build directory with no binary in any known layout must resolve to undefined'
    )

    console.log('  ok  no usable binary resolves to undefined, which is the CI fallback')
  }

  // ---------------------------------------------------------------------------
  // Only `chromium-<build>` directories are considered. The sibling tools in a
  // real browsers directory — headless shell, ffmpeg — are not Chromium and must
  // not be offered to `executablePath`.
  // ---------------------------------------------------------------------------
  {
    const root = withRoot([
      { dir: 'chromium_headless_shell-1243', layout: 'chrome-linux64' },
      { dir: 'ffmpeg-1011', layout: 'chrome-linux64' },
      { dir: 'chromium-tip-of-tree-1243', layout: 'chrome-linux64' },
    ])
    assert.equal(
      preinstalledChromium(root),
      undefined,
      'headless-shell, ffmpeg and tip-of-tree directories are not the Chromium build under test'
    )
    console.log('  ok  non-Chromium sibling tools are ignored')
  }

  // ---------------------------------------------------------------------------
  // The CI invariant from the config's own comment, asserted rather than trusted:
  // with PLAYWRIGHT_BROWSERS_PATH unset, the lookup contributes nothing at all.
  // ---------------------------------------------------------------------------
  {
    const saved = process.env.PLAYWRIGHT_BROWSERS_PATH
    try {
      delete process.env.PLAYWRIGHT_BROWSERS_PATH
      assert.equal(
        preinstalledChromium(),
        undefined,
        'with no PLAYWRIGHT_BROWSERS_PATH set, the lookup must stay out of the way — this is CI'
      )
    } finally {
      if (saved === undefined) delete process.env.PLAYWRIGHT_BROWSERS_PATH
      else process.env.PLAYWRIGHT_BROWSERS_PATH = saved
    }
    console.log('  ok  unset PLAYWRIGHT_BROWSERS_PATH leaves CI resolving its own download')
  }
} finally {
  for (const root of roots) fs.rmSync(root, { recursive: true, force: true })
}

console.log('playwright-chromium-lookup: ok')
