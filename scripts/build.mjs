#!/usr/bin/env node
import { build } from 'esbuild'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const sitesDir = join(root, 'sites')
const distDir = join(root, 'dist')

mkdirSync(distDir, { recursive: true })

const slugs = readdirSync(sitesDir, { withFileTypes: true })
  .filter(d => d.isDirectory() && existsSync(join(sitesDir, d.name, 'main.js')))
  .map(d => d.name)
  .sort((a, b) => (a === 'ignis-video' ? -1 : b === 'ignis-video' ? 1 : a.localeCompare(b)))

if (slugs.length === 0) {
  console.error('No site directories found under sites/.')
  process.exit(1)
}

for (const slug of slugs) {
  const dir = join(sitesDir, slug)
  const html = readFileSync(join(dir, 'template.html'), 'utf8').replace(/^\uFEFF/, '')
  const css = readFileSync(join(dir, 'style.css'), 'utf8').replace(/^\uFEFF/, '')

  const result = await build({
    entryPoints: [join(dir, 'main.js')],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2022'],
    write: false,
    legalComments: 'none',
  })

  const js = result.outputFiles[0].text.replaceAll('</script', '<\\/script')
  const out = html
    .replace('<!--INLINE_STYLE-->', () => `<style>\n${css}\n</style>`)
    .replace('<!--INLINE_SCRIPT-->', () => `<script>\n${js}\n</script>`)

  const outPath = join(distDir, `${slug}.html`)
  writeFileSync(outPath, out, 'utf8')
  const kb = (Buffer.byteLength(out, 'utf8') / 1024).toFixed(1)
  console.log(`Built dist/${slug}.html (${kb} KB)`)
}

const defaultSlug = slugs[0]
const indexHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="refresh" content="0; url=./${defaultSlug}.html">
  <title>Interactive Video Web</title>
</head>
<body style="background:#08090b;color:#fff;font-family:system-ui,sans-serif;padding:32px">
  <p>Redirecting to <a href="./${defaultSlug}.html" style="color:#ffb732">${defaultSlug}.html</a>…</p>
</body>
</html>
`
writeFileSync(join(distDir, 'index.html'), indexHtml, 'utf8')
console.log(`Updated dist/index.html -> ./${defaultSlug}.html`)
