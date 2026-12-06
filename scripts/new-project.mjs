#!/usr/bin/env node
/**
 * Scaffold a new Route A+ interactive video launch page under sites/<slug>/ from starter/.
 *
 * Usage:
 *   node scripts/new-project.mjs <slug> [--brand BRAND] [--title "Page Title"] [--out-dir <dir>] [--force]
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const starterDir = join(root, 'starter')

function parseArgs(argv) {
  const opts = {
    slug: null,
    brand: null,
    title: null,
    outDir: null,
    force: false,
    help: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${a}`)
      return argv[++i]
    }
    if (a === '--help' || a === '-h') opts.help = true
    else if (a === '--brand') opts.brand = next()
    else if (a === '--title') opts.title = next()
    else if (a === '--out-dir') opts.outDir = next()
    else if (a === '--force') opts.force = true
    else if (!a.startsWith('-') && !opts.slug) opts.slug = a
    else throw new Error(`Unknown argument: ${a}`)
  }
  return opts
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help || !opts.slug) {
    console.log(`new-project.mjs — Scaffold a Route A+ Interactive Video Site

Usage:
  node scripts/new-project.mjs <slug> [--brand "AURORA"] [--title "AURORA — Launch"] [--out-dir <path>] [--force]

Examples:
  node scripts/new-project.mjs aurora-watch --brand AURORA
`)
    if (!opts.help) process.exit(1)
    return
  }

  if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(opts.slug)) {
    throw new Error(`Invalid slug "${opts.slug}". Use lowercase letters, digits, and hyphens (2-41 chars).`)
  }

  const brand = (opts.brand ?? opts.slug.replace(/-/g, ' ')).toUpperCase()
  const title = opts.title ?? `${brand} — Interactive Video Launch`
  const targetDir = opts.outDir ? resolve(opts.outDir) : join(root, 'sites', opts.slug)

  if (existsSync(targetDir) && !opts.force) {
    throw new Error(`Target directory already exists: ${targetDir} (pass --force to overwrite)`)
  }

  mkdirSync(targetDir, { recursive: true })

  const engineAbs = join(root, 'engine', 'interactive-video-engine.js')
  let engineRel = relative(targetDir, engineAbs).replace(/\\/g, '/')
  if (!engineRel.startsWith('.') && !/^[A-Za-z]:\//.test(engineRel) && !engineRel.startsWith('/')) {
    engineRel = `./${engineRel}`
  }

  const replacements = new Map([
    ['{{SLUG}}', opts.slug],
    ['{{BRAND}}', brand],
    ['{{TITLE}}', title],
    ['{{ENGINE_IMPORT}}', engineRel],
  ])

  const files = ['config.js', 'main.js', 'template.html', 'style.css']
  for (const fname of files) {
    let text = readFileSync(join(starterDir, fname), 'utf8').replace(/^\uFEFF/, '')
    for (const [token, value] of replacements) {
      text = text.replaceAll(token, value)
    }
    writeFileSync(join(targetDir, fname), text, 'utf8')
  }

  console.log(
    JSON.stringify(
      {
        created: targetDir,
        files,
        expectedMedia: {
          video: `assets/${opts.slug}-hero.mp4`,
          poster: `assets/${opts.slug}-poster.webp`,
          endPoster: `assets/${opts.slug}-end.webp`,
        },
        nextSteps: [
          `1. Place media in assets/${opts.slug}-hero.mp4 (or generate via scripts/prepare-video.mjs)`,
          `2. Update calibrated timeline seconds in sites/${opts.slug}/config.js`,
          '3. Run `npm run build` and `npm run serve`',
        ],
      },
      null,
      2
    )
  )
}

try {
  main()
} catch (err) {
  console.error(`ERROR: ${err.message}`)
  process.exit(1)
}
