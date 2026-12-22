---
title: Slider
summary: Choose a value or range where relative position matters more than precision. The value is always visible.
status: stable
import: "import { Slider } from \"@/components/vita/slider\""
use_when:
  - Adjusting a continuous value with immediate feedback (volume, opacity, zoom)
  - Filtering by a numeric range (price, weight) with two thumbs
avoid_when:
  - Exact values matter → NumberInput
  - A few ordered steps of one property (a size, a density) → StepSlider (below)
  - A level of how much gets through, from none to all (Off · Only urgent · All) → LevelSlider
  - A few unordered options → RadioGroup / ContentSwitcher
  - The range is huge (0–1,000,000) → NumberInput(s)
related: [number-input, filtering]
---

## Rules

1. **Always show the current value** (top right, `tabular-nums`, formatted with its unit via `formatValue`).
2. **Show the bounds** under the track unless space forbids it.
3. **Live preview:** whatever the slider controls updates while dragging.
4. **Step** matches meaning: €50 steps for prices, 1% for opacity.
5. **Keyboard:** arrows step, PageUp/PageDown step ×10, Home/End jump to the bounds.

## Stepped: StepSlider

- **For ordered steps of one thing.** A size (48 · 64 · 80), a density, a zoom: the content stays the same, only its scale moves. Tabs and content switchers mean different content in each option, so they're wrong here.
- **Never free-form.** The knob only lands on the steps, and the current step rides in the knob; nothing else repeats it.
- **One segment per step.** The track is cut into a segment for each option, 8px apart, and the knob lands in the middle of each; the segments up to it fill.
- **Name the intent, not the number.** People choose "Small" or "Large", not 48 or 64: label steps by what they mean.
- **Let the steps speak.** When the step names already say what the control does (Small · Medium · Large is a size), hide the visible label (`hideLabel`); it stays as the name screen readers hear. Keep it when they don't ("Default" says nothing on its own).
- **Keyboard.** Arrows move one step; Home and End jump to the first and last.

## Value

- **Single value lives in the knob.** The eye is already on the knob, so the value never sits elsewhere. Ranges show both values beside the label.
- **Dragging pops it out.** While you drag, the value springs up into a bubble 4px above the knob, and the knob becomes a small circle so your pointer never hides the number. On release it drops back into the knob.
- **Values roll.** Every numeric value, formatted or not (`40%`, `$1,200`), swaps digit by digit with a quick blur, never clipped.
