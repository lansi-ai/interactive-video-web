function createFpsReporter() {
  let frames = 0
  let last = performance.now()
  return function tick(now) {
    frames++
    const elapsed = now - last
    if (elapsed >= 600) {
      const fps = Math.round((frames * 1000) / elapsed)
      frames = 0
      last = now
      if (window.parent && window.parent !== window) {
        try {
          window.parent.postMessage({ type: 'creative-template-fps', fps }, '*')
        } catch {
          // Cross-origin parent ignored
        }
      }
    }
  }
}

const DEFAULT_COPY = {
  brandBadgeSuffix: 'SPEC',
  ctaIdle: 'Hold to ignite',
  ctaLoading: 'Loading media…',
  ctaUnavailable: 'Media unavailable',
  ctaCharging: pct => `IGNITING · ${pct}%`,
  ctaArmed: 'RELEASE TO LAUNCH',
  readoutCharging: pct => `CHARGING ${pct}%`,
  readoutArmed: '100% ARMED',
  readoutRewinding: pct => (pct > 2 ? `DISCHARGING ${pct}%` : ''),
  hintIdle: 'PRESS AND HOLD TO AWAKEN',
  hintCharging: 'KEEP HOLDING TO BUILD TORQUE',
  hintArmed: 'RELEASE BUTTON TO IGNITE',
  hintPlain: 'PLAIN TEXT BASELINE · SWITCH TO MOTION',
  hintStill: 'STILL REFERENCE FRAME · SWITCH TO MOTION',
  hintMotionRequired: 'SWITCH TO MOTION MODE TO IGNITE',
  hintOnlinePlaying: 'SYSTEM ONLINE · HOLD AGAIN OR REPLAY',
  hintEnded: 'IGNITION COMPLETE · HOLD AGAIN OR REPLAY',
  soundOn: 'SOUND ON',
  soundOff: 'SOUND OFF',
  autoplayBlockedMsg: '浏览器拦截了视频自动播放，请点击恢复播放。',
  autoplayBlockedBtn: 'Resume Playback',
  autoplayRetryMsg: '仍无法自动播放视频，请尝试点击 Replay。',
  autoplayRetryBtn: 'Reset',
  mediaErrorMsg: src => `视频素材加载失败（${src}），请确认文件存在并重试。`,
  mediaErrorBtn: 'Retry Load',
}

function assertFiniteTimeline(t) {
  const keys = [
    'holdDurationSec',
    'rewindDurationSec',
    'chargeEndSec',
    'burstStartSec',
    'uiReturnSec',
    'endHoldSec',
  ]
  for (const k of keys) {
    if (typeof t?.[k] !== 'number' || !Number.isFinite(t[k]) || t[k] < 0) {
      throw new Error(`Invalid timeline.${k}: expected non-negative finite number`)
    }
  }
  if (t.holdDurationSec <= 0 || t.rewindDurationSec <= 0) {
    throw new Error('timeline.holdDurationSec and rewindDurationSec must be > 0')
  }
}

/**
 * Mount the Route A+ interactive video hero engine on the current document.
 * Supports `triggerMode: 'hold'` (hold-to-charge state machine) and reserves
 * the triggerMode extension seam for future `'scroll'` / `'chapter'` modes.
 *
 * @param {object} config Declarative site & timeline configuration.
 * @returns {{ dispose: () => void, reset: () => void, setViewMode: (mode: string) => void, getState: () => string }}
 */
export function mountInteractiveVideoHero(config) {
  const triggerMode = config.triggerMode ?? 'hold'
  if (triggerMode !== 'hold') {
    throw new Error(
      `Unsupported triggerMode "${triggerMode}". Currently supported: "hold" (scroll/chapter reserved).`
    )
  }

  const T = config.timeline
  assertFiniteTimeline(T)
  const copy = { ...DEFAULT_COPY, ...(config.copy ?? {}) }
  const brandLabel = config.brand ?? 'LAUNCH'
  const mediaSrc = config.media?.video ?? ''
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

  // DOM references
  const body = document.body
  const video = document.getElementById('hero-video')
  const stillFrame = document.getElementById('still-frame')
  const heroOverlay = document.getElementById('hero-overlay')
  const headline = document.getElementById('headline')
  const onlineBadge = document.getElementById('online-badge')
  const flashVeil = document.getElementById('flash-veil')
  const igniteBtn = document.getElementById('ignite-btn')
  const igniteFill = document.getElementById('ignite-fill')
  const igniteText = document.getElementById('ignite-text')
  const igniteHint = document.getElementById('ignite-hint')
  const chargeReadout = document.getElementById('charge-readout')
  const statusAlert = document.getElementById('status-alert')
  const statusAlertMsg = document.getElementById('status-alert-msg')
  const alertAction = document.getElementById('alert-action')
  const playDemoBtn = document.getElementById('play-demo-btn')
  const skipBtn = document.getElementById('skip-btn')
  const replayBtn = document.getElementById('replay-btn')
  const soundBtn = document.getElementById('sound-btn')
  const soundLabel = document.getElementById('sound-label')
  const hairlineProgress = document.getElementById('hairline-progress')
  const modeButtons = Array.from(document.querySelectorAll('[data-mode]'))

  if (mediaSrc && video && !video.getAttribute('src')) {
    video.setAttribute('src', mediaSrc)
  }
  if (config.media?.poster) {
    if (video && !video.getAttribute('poster')) video.setAttribute('poster', config.media.poster)
    if (stillFrame && !stillFrame.getAttribute('src')) stillFrame.setAttribute('src', config.media.poster)
  }

  // Render anchor spec sections safely via DOM APIs
  const specsGrid = document.getElementById('specs-grid')
  if (specsGrid && Array.isArray(config.sections)) {
    specsGrid.textContent = ''
    for (const s of config.sections) {
      const card = document.createElement('article')
      card.className = 'spec-card'
      card.id = s.id

      const top = document.createElement('div')
      top.className = 'spec-top'
      const leftSpan = document.createElement('span')
      leftSpan.textContent = `${s.num} // ${s.kicker}`
      const rightSpan = document.createElement('span')
      rightSpan.textContent = `${brandLabel} ${copy.brandBadgeSuffix}`
      top.append(leftSpan, rightSpan)

      const metric = document.createElement('div')
      metric.className = 'spec-metric'
      metric.textContent = s.metric

      const metricLbl = document.createElement('div')
      metricLbl.className = 'spec-metric-lbl'
      metricLbl.textContent = s.metricLabel

      const h2 = document.createElement('h2')
      h2.textContent = s.title

      const desc = document.createElement('p')
      desc.textContent = s.desc

      card.append(top, metric, metricLbl, h2, desc)
      specsGrid.appendChild(card)
    }
  }

  // State machine: loading | ready | charging | armed | rewinding | playing | ended | error
  let state = 'loading'
  let viewMode = 'motion'
  let mediaReady = false
  let chargeProgress = 0
  let activePointerId = null
  let activeKeyHold = false
  let suppressNextClick = false
  let soundOn = false
  let onlineTimer = null
  let flashTimer = null
  let lastFrameTs = performance.now()
  let lastSeekWrite = 0
  let alertMode = 'retry'
  let rafId = 0
  let disposed = false

  const reportFps = config.enableFpsReporter === false ? () => {} : createFpsReporter()
  const ac = new AbortController()
  const { signal } = ac

  function setState(next) {
    state = next
    body.dataset.state = next
  }

  function showAlert(msg, actionText, mode) {
    alertMode = mode
    statusAlertMsg.textContent = msg
    alertAction.textContent = actionText
    statusAlert.hidden = false
  }

  function hideAlert() {
    statusAlert.hidden = true
  }

  function safeSeek(targetSec, force = false) {
    if (!mediaReady) return
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : T.endHoldSec
    const clamped = Math.max(0, Math.min(dur - 0.04, targetSec))
    if (force || (!video.seeking && Math.abs(video.currentTime - clamped) > 0.025)) {
      try {
        video.currentTime = clamped
      } catch {
        // Ignore transient seek race while browser decodes range chunk
      }
    }
  }

  function updateChargeVisuals(progress) {
    const pct = Math.round(progress * 100)
    igniteFill.style.width = `${(progress * 100).toFixed(2)}%`
    const timelinePct = T.endHoldSec > 0 ? ((progress * T.chargeEndSec) / T.endHoldSec) * 100 : 0
    hairlineProgress.style.width = `${Math.min(100, timelinePct).toFixed(2)}%`

    if (state === 'charging') {
      igniteBtn.classList.add('is-charging')
      igniteBtn.classList.remove('is-armed')
      igniteText.textContent = typeof copy.ctaCharging === 'function' ? copy.ctaCharging(pct) : copy.ctaCharging
      chargeReadout.textContent = typeof copy.readoutCharging === 'function' ? copy.readoutCharging(pct) : copy.readoutCharging
      igniteHint.textContent = copy.hintCharging
      if (!reducedMotionQuery.matches) {
        const amp = progress * 2.4
        const dx = (Math.random() - 0.5) * amp
        const dy = (Math.random() - 0.5) * amp
        headline.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`
        headline.classList.toggle('is-glitch', progress > 0.84)
      }
    } else if (state === 'armed') {
      igniteBtn.classList.remove('is-charging')
      igniteBtn.classList.add('is-armed')
      igniteText.textContent = copy.ctaArmed
      chargeReadout.textContent = copy.readoutArmed
      igniteHint.textContent = copy.hintArmed
      headline.style.transform = ''
      headline.classList.toggle('is-glitch', !reducedMotionQuery.matches)
    } else if (state === 'rewinding') {
      igniteBtn.classList.add('is-charging')
      igniteBtn.classList.remove('is-armed')
      igniteText.textContent = copy.ctaIdle
      chargeReadout.textContent = typeof copy.readoutRewinding === 'function' ? copy.readoutRewinding(pct) : copy.readoutRewinding
      igniteHint.textContent = copy.hintIdle
      headline.style.transform = ''
      headline.classList.remove('is-glitch')
    } else {
      igniteBtn.classList.remove('is-charging', 'is-armed')
      headline.style.transform = ''
      headline.classList.remove('is-glitch')
      chargeReadout.textContent = ''
    }
  }

  function setOverlayVisible(visible) {
    heroOverlay.classList.toggle('is-hidden-for-burst', !visible)
    igniteBtn.disabled = !visible || !mediaReady || viewMode !== 'motion'
    igniteBtn.tabIndex = visible ? 0 : -1
  }

  function syncSoundUi() {
    if (!soundBtn || !soundLabel) return
    soundBtn.setAttribute('aria-pressed', String(soundOn))
    soundLabel.textContent = soundOn ? copy.soundOn : copy.soundOff
    video.muted = !soundOn
  }

  function resetToInitial() {
    activePointerId = null
    activeKeyHold = false
    chargeProgress = 0
    clearTimeout(onlineTimer)
    clearTimeout(flashTimer)
    onlineBadge.classList.remove('is-visible')
    flashVeil.classList.remove('is-flash')
    skipBtn.hidden = true
    hideAlert()

    video.pause()
    safeSeek(0, true)

    setState(mediaReady ? 'ready' : 'loading')
    updateChargeVisuals(0)
    igniteText.textContent = mediaReady ? copy.ctaIdle : copy.ctaLoading
    igniteHint.textContent = viewMode === 'motion' ? copy.hintIdle : copy.hintMotionRequired
    hairlineProgress.style.width = '0%'
    setOverlayVisible(true)
    playDemoBtn.disabled = !mediaReady || viewMode !== 'motion'
  }

  function beginLaunch(fromSec) {
    activePointerId = null
    activeKeyHold = false
    hideAlert()
    setState('playing')
    headline.style.transform = ''
    headline.classList.remove('is-glitch')
    igniteBtn.classList.remove('is-charging', 'is-armed')
    chargeReadout.textContent = ''
    skipBtn.hidden = false

    if (!reducedMotionQuery.matches) {
      flashVeil.classList.add('is-flash')
      clearTimeout(flashTimer)
      flashTimer = setTimeout(() => flashVeil.classList.remove('is-flash'), 240)
    }

    setOverlayVisible(false)

    safeSeek(fromSec, true)
    video.muted = !soundOn
    const playPromise = video.play()
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        video.muted = true
        soundOn = false
        syncSoundUi()
        video.play().catch(() => {
          setOverlayVisible(true)
          showAlert(copy.autoplayBlockedMsg, copy.autoplayBlockedBtn, 'resume')
        })
      })
    }
  }

  function startCharge() {
    if (!mediaReady || viewMode !== 'motion') return
    if (state === 'playing' || state === 'charging' || state === 'armed') return
    if (state === 'ended') {
      chargeProgress = 0
      safeSeek(0, true)
      onlineBadge.classList.remove('is-visible')
    }
    video.pause()
    setState('charging')
    updateChargeVisuals(chargeProgress)
  }

  function releaseHold(isCancel = false) {
    if (state === 'armed' && !isCancel) {
      beginLaunch(T.burstStartSec)
      return
    }
    if (state === 'charging' || (state === 'armed' && isCancel)) {
      activePointerId = null
      activeKeyHold = false
      setState('rewinding')
      updateChargeVisuals(chargeProgress)
    }
  }

  function finishPlayback() {
    setState('ended')
    skipBtn.hidden = true
    chargeProgress = 0
    igniteFill.style.width = '0%'
    igniteText.textContent = copy.ctaIdle
    igniteHint.textContent = copy.hintEnded
    hairlineProgress.style.width = '100%'
    setOverlayVisible(true)
    onlineBadge.classList.add('is-visible')
  }

  function setViewMode(mode) {
    viewMode = mode
    body.dataset.viewMode = mode
    for (const b of modeButtons) {
      const active = b.dataset.mode === mode
      b.classList.toggle('is-active', active)
      b.setAttribute('aria-pressed', String(active))
    }
    if (mode !== 'motion') {
      if (state === 'playing' || state === 'charging' || state === 'armed') {
        video.pause()
      }
      setOverlayVisible(true)
      igniteBtn.disabled = true
      playDemoBtn.disabled = true
      skipBtn.hidden = true
      igniteText.textContent = copy.ctaIdle
      igniteHint.textContent = mode === 'plain' ? copy.hintPlain : copy.hintStill
    } else {
      resetToInitial()
    }
  }

  // 1. Pointer Events with Pointer Capture, outside release cancel, and click suppression
  igniteBtn.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return
    if (!mediaReady || viewMode !== 'motion' || state === 'playing') return
    e.preventDefault()
    activePointerId = e.pointerId
    suppressNextClick = true
    try { igniteBtn.setPointerCapture(e.pointerId) } catch { /* pointer capture optional */ }
    startCharge()
  }, { signal })

  igniteBtn.addEventListener('pointerup', e => {
    if (activePointerId !== e.pointerId) return
    e.preventDefault()
    try { igniteBtn.releasePointerCapture(e.pointerId) } catch { /* pointer already released */ }
    activePointerId = null
    const r = igniteBtn.getBoundingClientRect()
    const inside = e.clientX >= r.left - 18 && e.clientX <= r.right + 18 && e.clientY >= r.top - 18 && e.clientY <= r.bottom + 18
    releaseHold(!inside)
  }, { signal })

  igniteBtn.addEventListener('pointercancel', e => {
    if (activePointerId !== e.pointerId) return
    activePointerId = null
    releaseHold(true)
  }, { signal })

  igniteBtn.addEventListener('contextmenu', e => e.preventDefault(), { signal })

  igniteBtn.addEventListener('click', e => {
    if (suppressNextClick) {
      e.preventDefault()
      e.stopPropagation()
      suppressNextClick = false
    }
  }, { signal })

  // 2. Keyboard Space / Enter hold (filtering e.repeat)
  igniteBtn.addEventListener('keydown', e => {
    if (e.code !== 'Space' && e.code !== 'Enter') return
    e.preventDefault()
    if (e.repeat || activeKeyHold) return
    activeKeyHold = true
    suppressNextClick = true
    startCharge()
  }, { signal })

  igniteBtn.addEventListener('keyup', e => {
    if (e.code !== 'Space' && e.code !== 'Enter') return
    if (!activeKeyHold) return
    e.preventDefault()
    activeKeyHold = false
    releaseHold(false)
  }, { signal })

  window.addEventListener('blur', () => {
    if (state === 'charging' || state === 'armed') releaseHold(true)
  }, { signal })

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (state === 'charging' || state === 'armed')) releaseHold(true)
  }, { signal })

  // 3. Independent auxiliary controls
  playDemoBtn.addEventListener('click', () => {
    if (!mediaReady || viewMode !== 'motion') return
    chargeProgress = 0
    igniteFill.style.width = '0%'
    beginLaunch(0)
  }, { signal })

  replayBtn.addEventListener('click', () => {
    if (viewMode !== 'motion') setViewMode('motion')
    resetToInitial()
  }, { signal })

  skipBtn.addEventListener('click', () => {
    if (state !== 'playing') return
    safeSeek(T.endHoldSec, true)
    video.pause()
    finishPlayback()
  }, { signal })

  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      soundOn = !soundOn
      syncSoundUi()
    }, { signal })
  }

  alertAction.addEventListener('click', () => {
    hideAlert()
    if (alertMode === 'resume') {
      setOverlayVisible(false)
      video.muted = true
      video.play().catch(() => {
        setOverlayVisible(true)
        showAlert(copy.autoplayRetryMsg, copy.autoplayRetryBtn, 'retry')
      })
    } else {
      video.load()
    }
  }, { signal })

  for (const btn of modeButtons) {
    btn.addEventListener('click', () => setViewMode(btn.dataset.mode), { signal })
  }

  // 4. Media readiness & error handling
  function markMediaReady() {
    if (mediaReady) return
    mediaReady = true
    hideAlert()
    video.pause()
    safeSeek(0, true)
    setState('ready')
    igniteText.textContent = copy.ctaIdle
    igniteHint.textContent = copy.hintIdle
    setOverlayVisible(true)
    playDemoBtn.disabled = viewMode !== 'motion'
  }

  video.addEventListener('loadeddata', markMediaReady, { signal })
  video.addEventListener('canplay', markMediaReady, { signal })
  if (video.readyState >= 2) markMediaReady()

  video.addEventListener('error', () => {
    mediaReady = false
    setState('error')
    igniteBtn.disabled = true
    playDemoBtn.disabled = true
    igniteText.textContent = copy.ctaUnavailable
    const msg = typeof copy.mediaErrorMsg === 'function'
      ? copy.mediaErrorMsg(mediaSrc || video.getAttribute('src') || 'hero.mp4')
      : copy.mediaErrorMsg
    showAlert(msg, copy.mediaErrorBtn, 'retry')
  }, { signal })

  video.addEventListener('ended', finishPlayback, { signal })

  // 5. Single requestAnimationFrame loop driving charge, rewind, and UI return
  function mainLoop(now) {
    if (disposed) return
    rafId = requestAnimationFrame(mainLoop)
    const dt = Math.min(0.05, Math.max(0, (now - lastFrameTs) / 1000))
    lastFrameTs = now
    reportFps(now)

    if (state === 'charging') {
      chargeProgress = Math.min(1, chargeProgress + dt / T.holdDurationSec)
      updateChargeVisuals(chargeProgress)
      if (now - lastSeekWrite > 28) {
        safeSeek(chargeProgress * T.chargeEndSec)
        lastSeekWrite = now
      }
      if (chargeProgress >= 1) {
        setState('armed')
        safeSeek(T.chargeEndSec, true)
        updateChargeVisuals(1)
      }
    } else if (state === 'rewinding') {
      chargeProgress = Math.max(0, chargeProgress - dt / T.rewindDurationSec)
      updateChargeVisuals(chargeProgress)
      if (now - lastSeekWrite > 28) {
        safeSeek(chargeProgress * T.chargeEndSec)
        lastSeekWrite = now
      }
      if (chargeProgress <= 0) {
        safeSeek(0, true)
        setState('ready')
        updateChargeVisuals(0)
        igniteText.textContent = copy.ctaIdle
      }
    } else if (state === 'playing') {
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : T.endHoldSec
      const pct = Math.min(100, (video.currentTime / dur) * 100)
      hairlineProgress.style.width = `${pct.toFixed(2)}%`

      if (video.currentTime >= T.uiReturnSec && heroOverlay.classList.contains('is-hidden-for-burst')) {
        setOverlayVisible(true)
        igniteText.textContent = copy.ctaIdle
        igniteHint.textContent = copy.hintOnlinePlaying
        onlineBadge.classList.add('is-visible')
        clearTimeout(onlineTimer)
        onlineTimer = setTimeout(() => {
          if (state === 'playing') onlineBadge.classList.remove('is-visible')
        }, 4200)
      }

      if (video.currentTime >= T.endHoldSec) {
        video.pause()
        finishPlayback()
      }
    }
  }
  rafId = requestAnimationFrame(mainLoop)

  // 6. Optional honest preview-mode modal
  const modal = document.getElementById('reserve-modal')
  const openBtn = document.getElementById('open-reserve')
  const closeBtn = document.getElementById('close-reserve')
  const okBtn = document.getElementById('modal-ok')

  if (modal && openBtn) {
    const openModal = () => {
      modal.classList.add('is-open')
      modal.setAttribute('aria-hidden', 'false')
    }
    const closeModal = () => {
      modal.classList.remove('is-open')
      modal.setAttribute('aria-hidden', 'true')
    }
    openBtn.addEventListener('click', openModal, { signal })
    if (closeBtn) closeBtn.addEventListener('click', closeModal, { signal })
    if (okBtn) okBtn.addEventListener('click', closeModal, { signal })
    modal.addEventListener('click', e => {
      if (e.target === modal) closeModal()
    }, { signal })
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal()
    }, { signal })
  }

  return {
    dispose() {
      disposed = true
      cancelAnimationFrame(rafId)
      clearTimeout(onlineTimer)
      clearTimeout(flashTimer)
      ac.abort()
    },
    reset: resetToInitial,
    setViewMode,
    getState: () => state,
  }
}
