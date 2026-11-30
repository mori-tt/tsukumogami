---
inclusion: fileMatch
fileMatchPattern: "apps/web/**"
---

# Web Design System — "Night Parade"

Visual direction: an Edo-period emaki (picture scroll) unrolled at night. Sumi ink on washi paper, paper lanterns, a vermilion torii. Spooky but elegant — never gory, never jump-scare.

## Color tokens (Tailwind theme)

| Token | Hex | Use |
|---|---|---|
| `night` | `#0b1026` | page background |
| `night-2` | `#141a3a` | rooms, cards |
| `washi` | `#efe6d2` | scroll panels |
| `sumi` | `#1b1b1b` | text on washi |
| `shu` | `#d9411e` | primary actions, torii (朱) |
| `lantern` | `#f2a33a` | highlights, focus ring |
| `spirit` | `#9fe3ff` | wisp (hitodama) stage |
| `curse` | `#b3122e` | tatarigami aura |

Text must meet WCAG AA contrast (4.5:1 body text, 3:1 large text and UI components).

## Typography

- Headings: Shippori Mincho B1 (OFL).
- Body / UI: Zen Kaku Gothic New (OFL).
- Code: JetBrains Mono (OFL).
- Species are always shown as romaji + kanji, e.g. "Chōchin-obake 提灯お化け". Read names and labels from `taxonomy.ts`.

## Stage visual grammar

Each stage must be distinguishable without color and without motion.

| Stage | Scale | Shape cue | Label | Motion (removed in calm mode) |
|---|---|---|---|---|
| `wisp` | 0.6× | soul-flame (hitodama), same for every kind, tinted by kind | 人魂 Wisp | slow float |
| `yokai` | 1.0× | species silhouette | 妖怪 Yōkai | float |
| `oyokai` | 1.4× | species + thick ink outline + open eyes | 大妖怪 Ō-yōkai | float + glow pulse |
| `tatarigami` | 1.8× | species + shimenawa rope + red aura ring | 祟り神 Tatarigami | aura pulse + slight tremble |

## Signature moments

Every spooky effect must encode data. If an effect does not, remove it.

| Moment | Data | Rules |
|---|---|---|
| Hyakumonogatari candle gauge | Haunt index = extinguished candles (of 100) | 10 × 10 grid in one SVG; lit candles use `lantern`, extinguished ones are `sumi` stubs with a thin smoke curl. Always paired with the number and curse level text. `role="meter"`. |
| Dark mansion + lantern glow | Room darkness = summed score | The glow is a soft warm radial gradient that follows the pointer or the focused room. Decorative only: it never hides or darkens content. Off in calm mode and on touch devices. |
| Scroll unroll + 封 seal | Opening a yokai; copying its ofuda | Scroll unrolls horizontally (≤ 400 ms). On copy, a vermilion (`shu`) 封 hanko stamps onto the ofuda (scale 1.3 → 1, ≤ 180 ms) together with the `aria-live` text. |
| Ascension + candle relight | `diff.purified`, `diff.previousHauntIndex` | Purified yokai rise and fade with paper petals (≤ 2.5 s). Candles relight left to right as one continuous fade (≤ 1.5 s), never blinking. |

Ink look: the shared `#sumi` SVG filter (turbulence + displacement) roughens strokes like brush ink; skip it below 24 px.

## Sound

- Off by default; header toggle (`aria-pressed`), persisted in `localStorage`.
- Synthesized with the Web Audio API only (a short *rin* bell); no audio files, no music.
- Plays only for seal and purification, never on page load.

## Motion

- `motion` for enter/exit, room zoom, scroll unroll, and purification (ascension: rise + fade + petals of paper).
- CSS keyframes for idle loops.
- Every animation reads `useCalmMode()`. Calm mode defaults to `prefers-reduced-motion` and, when on, removes looping, flicker, and shake; transitions become ≤150 ms fades.
- Nothing flashes more than 3 times per second.

## Layout

- Header: logo (torii + wordmark), nav (Bestiary), calm mode toggle.
- Report view: Curse gauge + stage counts on top; view switch (Mansion / List / P1 Parade); mansion fills the remaining viewport; the yokai scroll opens as a right-side panel (bottom sheet on mobile).
- Minimum supported width: 375 px. On narrow screens default to List view.

## Accessibility

- Every yokai sprite is a `<button>` with an `aria-label`, e.g. "Tatarigami Chōchin-obake: TODO in src/server.ts line 42, haunting for 412 days".
- The mansion always has an equivalent List view reachable by keyboard; rooms are buttons too.
- The scroll panel is a dialog: focus moves into it on open, `Esc` closes it, focus returns to the trigger.
- Focus ring: 2 px `lantern` outline with offset, visible on every interactive element.

## Copy tone

- Playful folklore, short sentences. Blame the yokai, never the person ("A lantern someone meant to light later", never "Bob forgot this").
- Always pair spooky wording with plain wording on the same screen, e.g. "Tatarigami · older than 1 year", "Haunting for 412 days".
- Omens are short and concrete: "Becomes a Tatarigami 12 days after this scan", "7 yokai will evolve within 30 days".
