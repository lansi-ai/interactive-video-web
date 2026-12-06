# Prompt Templates & Industry Swap Table

Use these templates in **Stage 1** when generating fresh AI visual assets. Skip templates the user does not need (for example, jump straight to Section 3 if the user already has a clean image, or skip this entire file if the user supplies finished MP4 video).

---

## 1. Hero Mockup Prompt (AI Image Generator, 16:9)

Generates a finished launch-website hero reference image that locks composition, lighting, typography hierarchy, and the 35% dark typography safe zone.

```text
Use case: ui-mockup. Generate ONE finished visually breathtaking {STYLE_ADJ} desktop WEBSITE HERO screenshot, landscape 16:9 edge-to-edge. ALL text must be {LANG}, perfectly legible. No device frame, no browser chrome. Strong original art direction, cinematic photoreal commercial photography with intense realism and tactile materiality.

Hero subject: {HERO_SUBJECT} occupying the RIGHT two-thirds of the frame at an aggressive, sculptural perspective. {MATERIAL_AND_LIGHTING_DETAILS}. Crisp rim-light tracing the silhouette, realistic surface reflections. Real commercial photography, never a toy or game screenshot. Palette: {PALETTE_AND_ACCENT}.

Website typography and layout: expertly integrated modern Swiss / luxury launch editorial layout. Left 35 percent is a calm, clean dark area with clear text contrast while subtle atmosphere remains visible. Top navigation aligned with generous 64px page gutters: upper left wordmark '{BRAND}'; top center minimal sans-serif links '{NAV_1}' '{NAV_2}' '{NAV_3}'; top right pill outline button '{NAV_CTA}'. Below left at ~30 percent height, small uppercase letterspaced eyebrow '{EYEBROW}'. Massive bold tightly tracked WHITE condensed sans-serif main heading in TWO lines: '{HEADLINE_L1}' then '{HEADLINE_L2}'. The subject never obscures any letter. Below the headline, muted gray subheading in two lines: '{SUB_L1}' then '{SUB_L2}'. Under it a vivid solid {ACCENT_COLOR} softly rounded rectangular CTA button with text '{CTA_LABEL}', with tiny muted uppercase microcopy below: '{CTA_HINT}'. Tiny footer left: '{FOOTER_STAT}'. A thin subtle horizontal hairline near the bottom anchors the composition. No extra fake widgets, no watermark.
```

---

## 2. Optional Text-Removal Prompt (if Video Model Leaks UI Text)

Use on the Stage 1 mockup when the image-to-video tool struggles to erase text cleanly on its own.

```text
Remove ALL text, navigation links, headlines, buttons, logos, and UI hairlines from this image while keeping the exact lighting, camera angle, dark left-side atmospheric background, and hero subject 100% unchanged. Output a clean, text-free commercial photograph with the exact same 16:9 framing.
```

---

## 3. Single-Shot Interactive Video Prompt (8-12s, Image-to-Video)

Upload the Stage 1 image (clean or original) and generate a 16:9 text-free video paced around the 4 interactive timeline beats:

```text
严格保持参考图中的主体造型、材质肌理、建筑环境与电影商业实拍光影。彻底移除画面中的一切文字、导航、按钮和界面元素，只生成完全干净的纯场景动态视频。

0-3秒（蓄力段）：镜头极缓慢平滑推进。主体处于待机唤醒状态，细节指示光效/能量纹理从内向外渐亮，空气微尘或水面产生细腻震颤波纹。
3-5秒（启动临界）：核心机械结构/形态进入临战状态并锁定，高能光效达到峰值但不过曝，画面紧绷蓄势待发。
5-7秒（爆发段）：瞬间完全唤醒并释放克制而锐利的视觉爆发（光束/启动/展开/气流），清晰照亮主体材质与环境反射，严禁整屏过曝泛白。
7-9秒（揭晓运镜）：稳定器质感顺滑微弧移镜并略拉远，展现主体完整姿态与空间纵深。
9-10秒（定格停留）：镜头平稳减速停在英雄构图上，灯光与氛围自然缓动，画面左侧 35% 保持干净深暗，留给网页叠加标题和按钮。

全程一镜到底，物理重量感真实，严禁切镜、严禁文字、水印、按钮或鼠标指针。
```

---

## 4. Multi-Clip Continuation Prompt (for 12-25s Director's Cut)

When a single 10s clip is not dynamic enough, extract the peak launch frame (or end frame) of Clip 1 and generate a 10s continuation focused on high-energy motion + heroic final halt:

```text
接续首帧的真实光影、主体比例与环境材质，镜头从静态蓄力瞬间切入高动态实拍动作（高速加速 / 穿行 / 漂移 / 展开），物理细节（水花、尘雾、反射、光影变化）极其真实；最后 3 秒平稳减速并定格在更具冲击力的英雄构图，保留清晰的暗部左侧留白区（约 35%）供网页文字回归。全程无任何文字、Logo、按钮、黑边或水印。
```

Then run `inspect-frames.py` across all candidate clips, pick the best segments without visual artifacts, write a `cuts.json` manifest, and stitch with `prepare-video.mjs`.

---

## 5. Cross-Industry Swap Table

| Industry | Brand Example | Hero Subject & Charge/Burst Action | Accent Color | CTA Label |
|---|---|---|---|---|
| Electric Hypercar | `IGNIS` | Forged-carbon hypercar; laser lights & active wing charge -> wet-floor launch & drift halt | Signal Amber `#ff6b1a` | `Hold to ignite` |
| Flagship Acoustics / Hardware | `AETHER` | Brushed titanium acoustic monolith; LED ring pulse -> magnetic levitation & acoustic wave bloom | Cobalt Cyan `#38bdf8` | `Hold to resonate` |
| Luxury Watch / Jewelry | `CHRONOS` | Exposed tourbillon watch on obsidian slate; gear wind-up -> golden escapement unlock & macro orbit | Champagne Gold `#e5b96f` | `Hold to unwind` |
| Architectural / Resort | `MONOLITH` | Brutalist cliffside pavilion at dusk; interior warm glow -> glass facade opens to ocean horizon | Terracotta `#d95d39` | `Hold to enter` |
| Fragrance / Craft Tea | `SONGYAN` | Kiln-fired ceramic vessel on dark water; golden vapor coil -> bloom mist & water ripple reveal | Kiln Amber `#d49a4a` | `Hold to steep` |
