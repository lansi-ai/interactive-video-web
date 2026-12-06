#!/usr/bin/env node
import http from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const distDir = join(root, 'dist')
const assetsDir = join(root, 'assets')
const port = Number(process.env.PORT || 4177)

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
}

function resolveRequestedFile(urlPath) {
  const clean = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '')
  if (clean.startsWith('assets/')) {
    const assetRel = clean.slice('assets/'.length)
    const fromRootAssets = resolve(assetsDir, assetRel)
    if (fromRootAssets.startsWith(assetsDir) && existsSync(fromRootAssets)) {
      return fromRootAssets
    }
  }
  const fromDist = resolve(distDir, clean)
  if (fromDist.startsWith(distDir) && existsSync(fromDist)) {
    return fromDist
  }
  return null
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0])
  const full = resolveRequestedFile(urlPath)
  if (!full) {
    res.writeHead(404)
    res.end('Not found')
    return
  }
  const stat = statSync(full)
  if (!stat.isFile()) {
    res.writeHead(404)
    res.end('Not found')
    return
  }

  const contentType = mime[extname(full).toLowerCase()] || 'application/octet-stream'
  const range = req.headers.range
  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range)
    const start = match && match[1] ? parseInt(match[1], 10) : 0
    const end = match && match[2] ? Math.min(stat.size - 1, parseInt(match[2], 10)) : stat.size - 1
    if (start >= stat.size || end < start) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` })
      res.end()
      return
    }
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
    })
    createReadStream(full, { start, end }).pipe(res)
    return
  }

  res.writeHead(200, {
    'Content-Length': stat.size,
    'Accept-Ranges': 'bytes',
    'Content-Type': contentType,
    'Cache-Control': 'no-cache',
  })
  createReadStream(full).pipe(res)
})

server.listen(port, '127.0.0.1', () => {
  console.log(`Serving interactive-video-web (HTTP 206 Range enabled) at http://127.0.0.1:${port}/`)
})
