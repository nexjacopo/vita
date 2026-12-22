---
title: Level slider
summary: Choose how much of something gets through, on a few ordered levels from the least to the most. The bar fills to the level, and its name rides inside the bar or beside it.
status: experimental
import: "import { LevelSlider } from \"@/components/vita/level-slider\""
use_when:
  - A level of how much reaches people, ordered from none to all (notifications Off · Only urgent · All)
  - An amount that grows step by step from none (sharing Only me · Team · Everyone)
  - A setting that takes effect at once, in a settings row or a panel
avoid_when:
  - The same content at another scale (Small · Medium · Large, a density) → StepSlider
  - The options don't start from none, or have no order (reply length Short · Balanced · Detailed, a region) → RadioGroup
  - Another view of the same content (List · Grid) → ContentSwitcher
  - A continuous number (volume, a threshold) → Slider
  - Two levels, on or off → Toggle
  - More than 5 levels → Slider with named marks, or a Dropdown
related: [slider, radio-button, content-switcher, toggle]
---

## When it's a level

- **A level is an amount.** The first step lets the least through (often Off), the last lets everything through, and each step between holds more than the one before. The bar's fill says how much, so people read the setting before they read its name.
- **Ordered levels beat three radios.** Off, Only urgent and All aren't three equal choices: they're one dial with three stops. Three or fewer values that don't run from none to all are still a `RadioGroup` (a form value) or a `ContentSwitcher` (a view or a mode).
- **Not a scale.** Small, Medium and Large pick the same content at another size, so none of them is "more of" the setting: that's a `StepSlider`.
- **Name the levels by what people get.** "Only urgent", not "Level 2" or "Medium".

## Anatomy

- **Track.** A horizontal capsule in `layer-2`, edged with a hairline `border`. It fills its container's width: give it one (`w-56` in a settings row), at least 160px.
- **Bar.** Inside the track, a small inset (`p-0.5`) from its edge, filled from the left. At the first level it just holds the handle; at the last it fills the track. The levels sit evenly along it.
- **Handle.** The switch's knob: a tight upright bar, 12×20px with the knob's corner, at the bar's right end and inset by the same margin. Held, it widens to 16px, as the knob does. Its hit area reaches past it on both sides, so it's easy to catch.
- **Stops.** A small dot (4px) at every level it snaps to, where the handle's centre rests on that level, so people see how many levels there are and where each one sits before they move it. The stops the bar has reached sit on the bar (the foreground at 35%, the primary's foreground at 60% while lit); the rest wait in the track (the foreground at 30%). They sit above the bar and under the handle and the label, and never take the pointer. A dot the label would cover, or come within 8px of, fades out while the label is there.
- **Label.** The current level's name, set in medium weight. It sits inside the bar, 8px to the right of the first dot, when it fits beside the handle; it never sits on a dot; otherwise it sits in the track, half a height past the bar's end, and an ellipsis takes what still doesn't fit.

## Rules

1. **Order from least to most,** left to right: Off first, All last, so a fuller bar always means more.
2. **3 to 5 levels.** Two levels are on and off (a `Toggle`); more than five and the stops get too close to aim at.
3. **It saves at once,** like a `Toggle`: no Save button after it, and a refusal puts it back.
4. **The default is what most people would pick for themselves,** usually the middle or the last level, never the one that serves the product (*Defaults decide* in `vita-psychology`).
5. **Name it.** Give it an `aria-label` (or `aria-labelledby`) that says what the level is of ("Notifications from Mail"); the visible name usually sits beside it in the row.

## Look and motion

- **Neutral at rest.** The bar is the `active` tint, as the content switcher's selection is, and the handle is `background` with a raised shadow. About 90% of a screen stays grey.
- **Primary when it's yours.** On hover, focus and while held, the bar turns `primary` (its label `primary-foreground`), and the handle mixes its neutral with the primary (`primary-subtle`). Colours ease in `fast-02`.
- **The bar settles.** Let go and the bar's end springs to its level (`moderate-02`, `ease-spring`): it's put down, like a thing on a shelf. While held it follows the pointer exactly, with no lag.
- **The label moves, never jumps.** Between inside and outside it slides past the handle on the same spring, and a new level's name reveals letter by letter (`AnimatedText`).
- **Reduced motion.** The bar and the label take their places at once; only the colours fade.

## States

- **Rest:** neutral bar and handle on the track; the label in `foreground`.
- **Hover:** the bar `primary`, the handle `primary-subtle`; the pointer is a hand on the track and a grab on the handle.
- **Held:** the same colours, the cursor grabbing; the bar follows the pointer, and the label shows the level it will land on.
- **Focus:** the focus ring around the whole track, and the primary colours, so the keyboard sees what the mouse does.
- **Disabled:** a lighter bar (`hover`), a flat handle, the label in `disabled-foreground`, the not-allowed cursor; it leaves the tab order.

## Using it

- **Drag** the handle: the bar follows, and on release it snaps to the nearest level.
- **Click** anywhere on the track: the handle goes to the nearest level. A click on the handle itself changes nothing.
- **Keys:** the arrows and Page Up/Down move one level, Home goes to the first, End to the last. Each key chooses at once.
- **Touch:** the whole track takes a 44px target (`tap`), and sideways drags stay with the slider while up and down still scrolls the page (`touch-pan-y`).

## Accessibility

- **A slider.** The track is `role="slider"` with `aria-valuemin`, `aria-valuemax` and `aria-valuenow` as the level's position, and `aria-valuetext` as its name, so a screen reader says "Only urgent", not "1".
- **One focus stop.** The track takes focus and shows the ring; the bar, handle and label are drawn for the eye and hidden from assistive technology.
- **Not Radix Slider.** Radix puts focus and the ring on the thumb, and a stepped Radix slider jumps between stops while dragging; the level slider rings the whole control and lets the bar move freely until it's let go.

## Example

```tsx
const LEVELS = [
  { value: "off", label: "Off" },
  { value: "urgent", label: "Only urgent" },
  { value: "all", label: "All" },
] as const

<LevelSlider aria-label="Notifications from Mail" steps={LEVELS} value={level} onValueChange={setLevel} className="w-56" />
```
