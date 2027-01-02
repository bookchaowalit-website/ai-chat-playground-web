# Model Bench — Design

## Identity (2026-12-11): the model arena

**One line:** a dark plum arena where every model runs in its own coloured lane, answers come back as chat
bubbles, and each lane is announced by a scoreboard plate.

- **Fonts** (`app/fonts.ts`, variables on `<html>`): Chakra Petch 600/700, a squared scoreboard face, for the brand,
  the page and section titles, lane names and the plates; Atkinson Hyperlegible Next for prompts, answers and
  every other line you read. No Geist.
- **Two themes, one arena.** The bench follows the system theme. Night (dark) is the plum arena below. Day (light)
  keeps the same shapes on a pale plum page `#f6eefa` with white consoles, text `#24122f` (15.4:1 / 17.5:1), muted
  `#5e4a6c` (6.9:1 / 7.9:1), links `#8a1fa3` (6.6:1 / 7.5:1), a plum button `#6a1b86` with white text (9.9:1) and
  darker lane stripes and ticks (teal `#0f766e`, coral `#c2410c`, periwinkle `#4353c9`, 5.2:1 or more on white).
  The scoreboard plates (top bar, answer plates, housing, footer) stay dark with gold in both.
- **Night palette** (shell tokens re-set at the end of `app/globals.css`): page `#1a0f22`, cards `#261733`, plates
  `#120a18`, bubbles `#33204a`; text `#f7eefb` (16.4:1 on the page, 14.8:1 on a card, 12.9:1 in a bubble, 17.2:1
  on a plate); muted `#c8b5d4` (9.7:1 / 8.8:1, 7.4:1 on the selected tint); lilac links `#f2a9ff` (10.5:1 /
  9.5:1); the one filled button is gold `#ffcc4d` with dark text (11.9:1), which is also the focus ring
  (11:1+ on the page); field edges `#9a82ad` (5.4:1 / 4.9:1); pills 8.3–9.9:1 on their tints.
- **Lane colours** (not provider brand colours): first lane teal `#4fd1c5`, second coral `#ff8f6b`, third
  periwinkle `#a3b0ff`, any other lane gold. On a card they measure 9.0:1, 7.5:1 and 8.2:1, well over the 3:1
  that stripes, ticks and plate edges need. Each lane row carries its colour as a left stripe and its tick fills
  in that colour with a dark mark.
- **Signature: scoreboard plates and chat bubbles.** Each answer opens with a dark plate: a 4px bar in the lane
  colour, the lane name in upper-case plate type in that colour, the time as a square counter. The answer sits
  under it as a chat bubble with a small tail. (Round 2 replaced the three-lane stripe and lane lines, see below.)
- **Floor.** Solid console card (2px edge) instead of a floating shadow card; 3px gold focus ring; 44px tap
  targets; no horizontal scroll at 320/375; nothing animates. In forced colours the plate bar, bubble and lane
  stripe become system-colour edges and the chosen-lane tick stays in Highlight colours.

## Round 2 (2026-12-11): the arena chrome

The reviewer found the bench still read as a generic dark form page and that its three-colour strip under the
header matched polyglot and sentiment. Model Bench is now the one dark site of those three (polyglot moved to a
daylight stadium, sentiment to a white litmus lab), and its chrome is its own:

- **Top bar = scoreboard:** the plate colour with an unlit LED dot grid, a gold double rule along its foot (the
  multicolour strip is gone), the name in gold Chakra Petch caps, and a mark of two speech bubbles facing each
  other across a dashed centre line (CSS background SVG, so the shared `app-shell.tsx` stays byte-identical). The
  hub link is a gold-edged plate.
- **Shape language: chamfered console plates.** The prompt console has cut corners with gold corner brackets; each
  answer plate has two cut corners; the answers sit together in a scoreboard housing (dot-grid plate, gold rule on
  top, one bay per lane). Only boxes that never take focus are clipped, so no focus ring is cut.
- **Floodlights:** two soft lights from the top corners replace the lane lines down the page.
- **Footer = the scoreboard's lower housing:** full width, dot grid, gold double rule on top, the four links as
  small plates, centred.
- Gold `#ffcc4d` on the plate `#120a18` is 12.9:1; footer link text `#f7eefb` on the plate 17.2:1, its
  `#9a82ad` edge 5.7:1. Forced colours: the console gets a plain 2px edge and no clipping.

The notes below describe the page structure and still apply; where they mention Geist or the shell look, the
identity above replaces them.


Since 2026-11-19 the bench uses the shared **App shell** (see `APP-SHELL.md`; `app/app-shell.css` and
`components/app-shell.tsx` are copied byte for byte from productivity-ideas-web). It replaced the earlier
paper-and-ink "signal room" look, whose 9–11px mono labels, low-contrast muted text and placeholders, small
text buttons and tall phone intro failed the design floor (review 2026-11-11).

- Reading column (`as-page`, 760px): intro with a mode pill (Demo mode / Live lanes open / No provider configured),
  then the composer card: prompt, **Use a sample** (44px), character count, **Run comparison** (the one filled
  button, right under the prompt; when it cannot be pressed the reason sits beside it, e.g. "Type a question
  first."), the model lanes as round-check rows with a status pill each, then the demo notice + bench access key.
- Disabled Run stays readable (grey text on the selected tint, 6.5:1) instead of fading to 40%.
- First visit opens on the sample prompt with the three demo answers already shown, marked with a **Sample** pill;
  they are exactly what demo mode returns (`lib/demo.ts`, 0 ms because no model is called). Editing the prompt,
  running, or unlocking live lanes replaces them.
- Answers: one lane per model with a pill (time in ms, or Error). From 1024px the answers leave the reading
  column and sit side by side, one column per lane, across the full width (max 1120px); narrower screens stack them.
  The empty state says what will appear, shows an example lane and offers **Try the sample prompt**.
- Demo mode is stated once at the top (badge) and once in the notice box; lanes and answers do not repeat it.
- Honesty: without the bench access key every lane is a labelled demo and no provider is called; with the key
  but no provider configured, the page says so instead of pretending.

- Demo case (`/demo`, 2027-01-02): the same reading column; only the capture uses the full width on desktop. Phones get
  their own capture of the stacked lanes, so its text stays readable. The captures are always the night theme, with an
  edge. Demo mode and live providers are two cards with the same five facts, not a wide table.

Floor: Geist via `app/fonts.ts` (variable on `<html>`), text ≥ 12px, controls ≥ 44px, 4.5:1 text contrast in
light and dark (placeholders included), 3px focus ring, forced-colors support, no horizontal scroll at 320px.
`/more-projects` redirects (308) to https://bookchaowalit.com/ and the footer links there.
