#!/usr/bin/env node
/**
 * Standardize a single hero video or stitch a multi-clip director's cut via FFmpeg
 * with scrub-friendly keyframes (-g 10), +faststart, optional audio crossfade,
 * and automatic poster.webp / end.webp extraction.
 *
 * Examples:
 *   node scripts/prepare-video.mjs --input raw.mp4 --out assets/brand-hero.mp4
 *   node scripts/prepare-video.mjs --cuts cuts.json --out assets/brand-hero.mp4
 */

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'

function resolveFfmpeg() {
  const candidates = [process.env.FFMPEG_PATH, 'ffmpeg'].filter(Boolean)
  for (const candidate of candidates) {
    if (candidate !== 'ffmpeg' && !existsSync(candidate)) continue
    try {
      execFileSync(candidate, ['-version'], { stdio: 'ignore' })
      return candidate
    } catch {
      // Try next candidate
    }
  }
  throw new Error(
    'FFmpeg not found. Install ffmpeg on PATH or set the FFMPEG_PATH environment variable.'
  )
}

function parseArgs(argv) {
  const opts = {
    input: null,
    cuts: null,
    out: null,
    start: null,
    end: null,
    width: 1920,
    height: 1080,
    fps: 25,
    gop: 10,
    crf: 18,
    xfade: 0.12,
    mute: false,
    skipPosters: false,
    help: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${a}`)
      return argv[++i]
    }
    if (a === '--help' || a === '-h') opts.help = true
    else if (a === '--input' || a === '-i') opts.input = next()
    else if (a === '--cuts' || a === '-c') opts.cuts = next()
    else if (a === '--out' || a === '-o') opts.out = next()
    else if (a === '--start') opts.start = Number(next())
    else if (a === '--end') opts.end = Number(next())
    else if (a === '--width') opts.width = Number(next())
    else if (a === '--height') opts.height = Number(next())
    else if (a === '--fps') opts.fps = Number(next())
    else if (a === '--gop') opts.gop = Number(next())
    else if (a === '--crf') opts.crf = Number(next())
    else if (a === '--xfade') opts.xfade = Number(next())
    else if (a === '--mute') opts.mute = true
    else if (a === '--skip-posters') opts.skipPosters = true
    else throw new Error(`Unknown argument: ${a}`)
  }
  return opts
}

function printHelp() {
  console.log(`prepare-video.mjs — Route A+ Hero Video Standardizer & Multi-Clip Stitcher

Usage:
  Single clip:
    node scripts/prepare-video.mjs --input raw.mp4 --out assets/<slug>-hero.mp4 [options]

  Multi-clip director's cut:
    node scripts/prepare-video.mjs --cuts cuts.json --out assets/<slug>-hero.mp4 [options]

Options:
  --start <sec>       Optional start trim for single clip
  --end <sec>         Optional end trim for single clip
  --width <px>        Target width (default: 1920)
  --height <px>       Target height (default: 1080)
  --fps <n>           Target constant frame rate (default: 25)
  --gop <frames>      Keyframe interval for smooth scrubbing (default: 10)
  --crf <n>           H.264 CRF quality (default: 18)
  --xfade <sec>       Audio crossfade seconds between cuts (default: 0.12)
  --mute              Strip audio track completely
  --skip-posters      Skip automatic poster.webp / end.webp extraction
`)
}

function probeMedia(ffmpeg, filePath) {
  let stderr = ''
  try {
    execFileSync(ffmpeg, ['-i', filePath], { stdio: ['ignore', 'ignore', 'pipe'] })
  } catch (err) {
    stderr = err.stderr ? err.stderr.toString('utf8') : ''
  }
  const durMatch = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
  const durationSec = durMatch
    ? Number(durMatch[1]) * 3600 + Number(durMatch[2]) * 60 + Number(durMatch[3])
    : 0
  const hasAudio = /Stream\s+#\d+:\d+.*Audio:/.test(stderr)
  return { durationSec, hasAudio }
}

function runFfmpeg(ffmpeg, args) {
  execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    stdio: 'inherit',
  })
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help) {
    printHelp()
    return
  }
  if ((opts.input && opts.cuts) || (!opts.input && !opts.cuts)) {
    throw new Error('Specify exactly one of --input <file> or --cuts <cuts.json>. Use --help for usage.')
  }
  if (!opts.out) {
    throw new Error('Missing required --out <output.mp4>.')
  }

  const ffmpeg = resolveFfmpeg()
  const outPath = resolve(opts.out)
  mkdirSync(dirname(outPath), { recursive: true })

  let segments = []
  let targetW = opts.width
  let targetH = opts.height
  let targetFps = opts.fps
  let xfadeSec = opts.xfade
  let mute = opts.mute

  if (opts.input) {
    const file = resolve(opts.input)
    if (!existsSync(file)) throw new Error(`Input video not found: ${file}`)
    const info = probeMedia(ffmpeg, file)
    const start = opts.start ?? 0
    const end = opts.end ?? info.durationSec
    if (end <= start) throw new Error(`Invalid trim range [${start}, ${end}]`)
    segments = [{ file, start, end, hasAudio: info.hasAudio }]
  } else {
    const cutsPath = resolve(opts.cuts)
    if (!existsSync(cutsPath)) throw new Error(`Cuts manifest not found: ${cutsPath}`)
    const manifest = JSON.parse(readFileSync(cutsPath, 'utf8').replace(/^\uFEFF/, ''))
    if (!Array.isArray(manifest.segments) || manifest.segments.length === 0) {
      throw new Error('cuts.json must contain a non-empty "segments" array.')
    }
    targetW = manifest.width ?? targetW
    targetH = manifest.height ?? targetH
    targetFps = manifest.fps ?? targetFps
    xfadeSec = manifest.audioCrossfadeSec ?? xfadeSec
    if (manifest.mute === true) mute = true

    const baseDir = dirname(cutsPath)
    segments = manifest.segments.map((seg, idx) => {
      const file = resolve(baseDir, seg.file)
      if (!existsSync(file)) {
        throw new Error(`Segment #${idx + 1} file not found: ${file}`)
      }
      const info = probeMedia(ffmpeg, file)
      const start = Number(seg.start ?? 0)
      const end = Number(seg.end ?? info.durationSec)
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
        throw new Error(`Segment #${idx + 1} has invalid start/end: [${seg.start}, ${seg.end}]`)
      }
      return { file, start, end, hasAudio: info.hasAudio }
    })
  }

  const includeAudio = !mute && segments.some(s => s.hasAudio)
  const inputs = []
  const filterParts = []
  const vLabels = []
  const aLabels = []

  segments.forEach((seg, idx) => {
    const dur = Math.max(0.04, seg.end - seg.start)
    inputs.push('-ss', seg.start.toFixed(3), '-t', dur.toFixed(3), '-i', seg.file)
    const vLbl = `[v${idx}]`
    filterParts.push(
      `[${idx}:v]fps=${targetFps},scale=${targetW}:${targetH}:force_original_aspect_ratio=increase,crop=${targetW}:${targetH},setsar=1,setpts=PTS-STARTPTS${vLbl}`
    )
    vLabels.push(vLbl)

    if (includeAudio) {
      const aLbl = `[a${idx}]`
      if (seg.hasAudio) {
        filterParts.push(
          `[${idx}:a]aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS${aLbl}`
        )
      } else {
        filterParts.push(
          `anullsrc=r=48000:cl=stereo,atrim=0:${dur.toFixed(3)},asetpts=PTS-STARTPTS${aLbl}`
        )
      }
      aLabels.push(aLbl)
    }
  })

  let vOutLabel = vLabels[0]
  let aOutLabel = aLabels[0]

  if (segments.length > 1) {
    vOutLabel = '[vout]'
    filterParts.push(`${vLabels.join('')}concat=n=${segments.length}:v=1:a=0${vOutLabel}`)
    if (includeAudio) {
      aOutLabel = '[aout]'
      if (xfadeSec > 0) {
        let prev = aLabels[0]
        for (let i = 1; i < aLabels.length; i++) {
          const outLbl = i === aLabels.length - 1 ? aOutLabel : `[amix${i}]`
          filterParts.push(
            `${prev}${aLabels[i]}acrossfade=d=${xfadeSec.toFixed(3)}:c1=tri:c2=tri${outLbl}`
          )
          prev = outLbl
        }
      } else {
        filterParts.push(`${aLabels.join('')}concat=n=${segments.length}:v=0:a=1${aOutLabel}`)
      }
    }
  }

  const ffArgs = [
    ...inputs,
    '-filter_complex',
    filterParts.join(';'),
    '-map',
    vOutLabel,
  ]
  if (includeAudio) {
    ffArgs.push('-map', aOutLabel, '-c:a', 'aac', '-b:a', '192k')
  } else {
    ffArgs.push('-an')
  }
  ffArgs.push(
    '-c:v', 'libx264',
    '-profile:v', 'high',
    '-pix_fmt', 'yuv420p',
    '-crf', String(opts.crf),
    '-preset', 'medium',
    '-g', String(opts.gop),
    '-keyint_min', String(opts.gop),
    '-sc_threshold', '0',
    '-movflags', '+faststart',
    outPath
  )

  runFfmpeg(ffmpeg, ffArgs)

  const outInfo = probeMedia(ffmpeg, outPath)
  const outBytes = statSync(outPath).size
  const stem = basename(outPath, extname(outPath)).replace(/-hero$/, '')
  const posterPath = join(dirname(outPath), `${stem}-poster.webp`)
  const endPosterPath = join(dirname(outPath), `${stem}-end.webp`)

  if (!opts.skipPosters) {
    runFfmpeg(ffmpeg, [
      '-ss', '0',
      '-i', outPath,
      '-frames:v', '1',
      '-c:v', 'libwebp',
      '-quality', '88',
      posterPath,
    ])
    const endSeek = Math.max(0, outInfo.durationSec - 0.12)
    runFfmpeg(ffmpeg, [
      '-ss', endSeek.toFixed(3),
      '-i', outPath,
      '-frames:v', '1',
      '-c:v', 'libwebp',
      '-quality', '88',
      endPosterPath,
    ])
  }

  const report = {
    ffmpeg,
    output: outPath,
    sizeMB: Number((outBytes / (1024 * 1024)).toFixed(2)),
    durationSec: Number(outInfo.durationSec.toFixed(3)),
    hasAudio: outInfo.hasAudio,
    resolution: `${targetW}x${targetH}`,
    fps: targetFps,
    gop: opts.gop,
    segments: segments.length,
    poster: opts.skipPosters ? null : posterPath,
    endPoster: opts.skipPosters ? null : endPosterPath,
    suggestedEndHoldSec: Number(Math.max(0.2, outInfo.durationSec - 0.08).toFixed(2)),
  }
  console.log(JSON.stringify(report, null, 2))
}

try {
  main()
} catch (err) {
  console.error(`ERROR: ${err.message}`)
  process.exit(1)
}
