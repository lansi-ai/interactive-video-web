export const IGNIS_CONFIG = {
  brand: 'IGNIS',
  triggerMode: 'hold',
  media: {
    video: './assets/ignis-hero.mp4',
    poster: './assets/ignis-poster.webp',
    endPoster: './assets/ignis-end.webp',
  },
  copy: {
    brandBadgeSuffix: 'SPEC',
    ctaIdle: 'Hold to ignite',
    ctaLoading: 'Loading engine…',
  },
  timeline: {
    holdDurationSec: 2.8,   // 长按约 2.8s 充满 100%
    rewindDurationSec: 0.75, // 未满松手平滑倒退回 0s 的时长
    chargeEndSec: 4.75,      // 节点 3 尾翼完全升起、爆发前临界帧
    burstStartSec: 4.80,     // 松手点火爆亮起点
    uiReturnSec: 15.50,      // 拱门正面甩尾急刹稳定后，标题优雅淡入回归
    endHoldSec: 17.36,       // 终帧定格秒数
  },
  sections: [
    {
      id: 'aerodynamics',
      num: '01',
      kicker: 'AERODYNAMICS',
      title: '主动锻造碳纤维尾翼与地效通道',
      metric: '1,180 KG',
      metricLabel: 'PEAK DOWNFORCE @ 280 KM/H',
      desc: '全车采用单壳体锻造碳纤维气动雕塑，蓄力瞬间主动尾翼以 18° 攻角极速展开锁定，配合全底盘文丘里地效扩散器，在湿滑路面弹射起步时牢牢按住车身。',
    },
    {
      id: 'powertrain',
      num: '02',
      kicker: 'POWERTRAIN',
      title: '四电机固态电驱 · 零延迟矢量扭矩',
      metric: '1.7 SEC',
      metricLabel: '0–100 KM/H LAUNCH SILENCE',
      desc: '四轮独立碳化硅直驱电机配合固态高倍率电芯，摒弃机械换挡滞后；每秒 4,000 次湿滑路面抓地矢量分配，实现寂静无声却令人窒息的瞬时推背爆发。',
    },
    {
      id: 'atelier',
      num: '03',
      kicker: 'ATELIER',
      title: '粗野主义材质工艺 · 限量 24 台手工定制',
      metric: '24 UNITS',
      metricLabel: 'BESPOKE CARBON MONOCOQUE',
      desc: '每一片锻造碳纤维大理石纹均独一无二，搭配五轴 CNC 钛金属轮毂、古铜阳极氧化卡钳与激光矩阵大灯，每一台 IGNIS 均由工作室按车主编号独立签封。',
    },
  ],
}
