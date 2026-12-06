// Screenshot comparison for the migration: does this branch look the same as a base branch?
// Builds the base ref and the working tree, screenshots the same scenes of both on this machine, and compares them.
// No images are committed; both sides are captured fresh in the same browser, so platform differences cancel out.
//
//   npm run test:visual                         # base: origin/migration/vue-vuetify
//   npm run test:visual -- --base <git ref>
//
// The base is built from its own sources with this checkout's node_modules, so it must not need a package this
// branch removed. Output: test-results/visual/ (base and head builds, base screenshots, the run's diffs).
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const repo = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: app, encoding: 'utf8' }).trim()
const folder = execFileSync('git', ['rev-parse', '--show-prefix'], { cwd: app, encoding: 'utf8' })
  .trim()
  .replace(/\/$/, '')
const args = process.argv.slice(2)
const base = args.includes('--base')
  ? args[args.indexOf('--base') + 1]
  : process.env.VISUAL_BASE || 'origin/migration/vue-vuetify'
const out = join(app, 'test-results', 'visual')
const baseSource = join(out, 'base-source')
const vite = join(app, 'node_modules', 'vite', 'bin', 'vite.js')
const playwright = join(app, 'node_modules', '@playwright', 'test', 'cli.js')

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, { stdio: 'inherit', ...options })
  if (result.error) throw result.error
  return result.status ?? 1
}
function must(command, commandArgs, options) {
  const status = run(command, commandArgs, options)
  if (status !== 0) {
    console.error(`Failed (${status}): ${command} ${commandArgs.join(' ')}`)
    process.exit(status)
  }
}

const baseCommit = execFileSync('git', ['rev-parse', '--verify', `${base}^{commit}`], {
  cwd: repo,
  encoding: 'utf8',
}).trim()
const headCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim()
const dirty = execFileSync('git', ['status', '--porcelain', '--', folder], { cwd: repo, encoding: 'utf8' }).trim()
console.log(
  `Base: ${base} (${baseCommit.slice(0, 7)}). Head: working tree at ${headCommit.slice(0, 7)}${dirty ? ', with local changes' : ''}.`,
)

// Approved differences: tests/visual/approved.json lists screenshots the owner approved to differ from one exact base
// commit. They are captured but not compared; everything else still is. An approval for another base is ignored.
const approvalFile = join(app, 'tests', 'visual', 'approved.json')
let approved = []
if (existsSync(approvalFile)) {
  const approval = JSON.parse(readFileSync(approvalFile, 'utf8'))
  if (approval.base === baseCommit) {
    approved = approval.screenshots
    console.log(
      `Approved to differ from ${baseCommit.slice(0, 7)}: ${approved.length} screenshots (${approval.reason}).`,
    )
  } else if (approval.screenshots?.length) {
    console.warn(`tests/visual/approved.json is for base ${String(approval.base).slice(0, 7)}, not this one; ignored.`)
  }
}

// 1. The base app's sources, extracted from git, sharing this checkout's packages. A temporary index keeps the
// checkout's own index and working tree untouched.
rmSync(out, { recursive: true, force: true })
mkdirSync(baseSource, { recursive: true })
const index = { ...process.env, GIT_INDEX_FILE: join(out, 'base.index') }
must('git', ['read-tree', `${baseCommit}:${folder}`], { cwd: repo, env: index })
must('git', ['checkout-index', '--all', `--prefix=${baseSource}/`], { cwd: repo, env: index })
symlinkSync(join(app, 'node_modules'), join(baseSource, 'node_modules'), 'junction')

// 2. Both builds.
must(process.execPath, [vite, 'build', '--logLevel', 'warn', '--outDir', join(out, 'base-dist')], { cwd: baseSource })
must(process.execPath, [vite, 'build', '--logLevel', 'warn', '--outDir', join(out, 'head-dist')], { cwd: app })

// 3. Capture the base, then compare the head with it.
const config = ['test', '--config', 'playwright.visual.config.js']
const env = side => ({ ...process.env, VISUAL_DIST: join(out, `${side}-dist`), VISUAL_SIDE: side })
must(process.execPath, [playwright, ...config, '--update-snapshots=all', '--reporter=dot'], {
  cwd: app,
  env: env('base'),
})
if (!existsSync(join(out, 'snapshots'))) throw new Error('The base run produced no screenshots.')
const status = run(process.execPath, [playwright, ...config], {
  cwd: app,
  env: { ...env('head'), VISUAL_APPROVED: approved.join(',') },
})
if (status !== 0) {
  console.error(
    'Screens differ from the base, or a scene failed. Report: npx playwright show-report test-results/visual/report',
  )
}
process.exit(status)
