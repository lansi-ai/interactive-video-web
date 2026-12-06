export const SITE_CONFIG = {
  brand: '{{BRAND}}',
  triggerMode: 'hold', // Currently supported: 'hold' (scroll / chapter reserved)
  media: {
    video: './assets/{{SLUG}}-hero.mp4',
    poster: './assets/{{SLUG}}-poster.webp',
    endPoster: './assets/{{SLUG}}-end.webp',
  },
  // Replace with calibrated seconds from `inspect-frames.py`
  timeline: {
    holdDurationSec: 2.8,
    rewindDurationSec: 0.75,
    chargeEndSec: 3.1,
    burstStartSec: 3.2,
    uiReturnSec: 7.4,
    endHoldSec: 9.8,
  },
  copy: {
    brandBadgeSuffix: 'SPEC',
    ctaIdle: 'Hold to launch',
    ctaLoading: 'Loading media…',
    ctaCharging: pct => `CHARGING · ${pct}%`,
    ctaArmed: 'RELEASE TO LAUNCH',
    hintIdle: 'PRESS AND HOLD TO AWAKEN',
    hintCharging: 'KEEP HOLDING TO REACH PEAK',
    hintArmed: 'RELEASE BUTTON TO LAUNCH',
  },
  sections: [
    {
      id: 'architecture',
      num: '01',
      kicker: 'ARCHITECTURE',
      title: '核心结构与工程亮点',
      metric: '0.01 MM',
      metricLabel: 'PRECISION TOLERANCE',
      desc: '在此替换为你的第一项核心产品工程优势与量化说明。',
    },
    {
      id: 'performance',
      num: '02',
      kicker: 'PERFORMANCE',
      title: '零延迟响应与性能表现',
      metric: '100%',
      metricLabel: 'INSTANT OUTPUT',
      desc: '在此替换为你的第二项核心性能卖点与实测参数。',
    },
    {
      id: 'edition',
      num: '03',
      kicker: 'EDITION',
      title: '材质工艺与限量定制',
      metric: 'LIMITED',
      metricLabel: 'SIGNATURE SERIES',
      desc: '在此替换为你的第三项工艺、设计或品牌故事介绍。',
    },
  ],
}
