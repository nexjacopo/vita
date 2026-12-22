import * as React from "react"
import { cn } from "@/registry/lib/utils"
import { AnimatedText } from "@/registry/ui/animated"
import { useMedia } from "@/registry/hooks/use-media"

/**
 * LevelSlider, choose how much of something reaches people, on a few ordered levels from the least to the most:
 * notifications Off · Only urgent · All, sharing None · Team · Everyone. The bar's fill is the amount, so the first
 * step is the smallest bar and the last fills the track. Drag the handle at the bar's end and it snaps to the
 * nearest level on release; a click on the track goes to the nearest level; arrows, Home and End step.
 * The same content at another scale (Small · Medium · Large) → StepSlider. Options with no order → RadioGroup.
 * A view of the same content → ContentSwitcher.
 *
 *   <LevelSlider aria-label="Notifications from Mail" steps={[{ value: "off", label: "Off" }, { value: "all", label: "All" }]} value={level} onValueChange={setLevel} />
 */
export interface LevelSliderStep<T extends string = string> {
  value: T
  /** What people choose ("Only urgent"), read aloud as the slider's value. */
  label: string
}

type Name = { "aria-label": string; "aria-labelledby"?: never } | { "aria-labelledby": string; "aria-label"?: never }

export type LevelSliderProps<T extends string = string> = Name & {
  /** 3–5 levels in order, from the least (often Off) to the most. They sit evenly along the track. */
  steps: readonly LevelSliderStep<T>[]
  value?: T
  defaultValue?: T
  /** Called once a level is chosen: on release after a drag, on a click, or on a key. */
  onValueChange?: (value: T) => void
  /** Matches the controls beside it. */
  size?: "sm" | "md" | "lg"
  disabled?: boolean
  id?: string
  className?: string
}

/** Moving this far is a drag, not a click. */
const DRAG_PX = 3

// The bar settles on its level like a thing set down (spring); colours change as every hover does.
const SETTLE = "var(--vita-duration-moderate-02) var(--vita-ease-spring)"
const TINT = "var(--vita-duration-fast-02) var(--vita-ease-productive)"

/**
 * Every length is in container units of the track: 100cqh is the bar's height, 100cqw the room it fills. At the
 * first level the bar just holds the handle; at the last it fills the track.
 */
/** The handle is the switch's knob (12×20px, a tight upright bar); held, it widens to this (px), as the knob does. */
const HANDLE_HELD_PX = 16
/** The bar at its smallest: just the handle, held or not, and the bar's padding. */
const BAR_MIN = `${HANDLE_HELD_PX + 4}px`
const barWidth = (fraction: number) => `calc(${BAR_MIN} + (100cqw - ${BAR_MIN}) * ${fraction})`
/** The handle at rest, 12px wide. */
const HANDLE_PX = 12
/**
 * Where the handle's centre rests at a level, from the track's padding edge: the track's padding (2px) and the bar's
 * (2px) cancel out, so it is the bar's width less half the handle.
 */
const stopAt = (fraction: number) => `calc(${barWidth(fraction)} - ${HANDLE_PX / 2}px)`

/** The label keeps this clear of the dots on either side of it (px). */
const LABEL_GAP_PX = 8
/** The first dot's centre from the bar's start (the track's 2px padding taken off), and half a dot. */
const FIRST_STOP_PX = HANDLE_HELD_PX + 4 - HANDLE_PX / 2 - 2
const HALF_DOT_PX = 2
/** The label's start inside the bar: 8px past the first dot, never on it. */
const LABEL_INSIDE_PX = FIRST_STOP_PX + HALF_DOT_PX + LABEL_GAP_PX

/** The track's inner room in pixels: its content box, where the bar travels. */
function roomOf(t: HTMLElement) {
  const cs = getComputedStyle(t)
  const px = (v: string) => parseFloat(v) || 0
  return {
    left: t.getBoundingClientRect().left + px(cs.borderLeftWidth) + px(cs.paddingLeft),
    w: t.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight),
    h: t.clientHeight - px(cs.paddingTop) - px(cs.paddingBottom),
  }
}

export function LevelSlider<T extends string>({ steps, value, defaultValue, onValueChange, size = "md", disabled = false, id, className, ...name }: LevelSliderProps<T>) {
  const [own, setOwn] = React.useState<T | undefined>(defaultValue ?? steps[0]?.value)
  const current = value ?? own
  const index = Math.max(0, steps.findIndex((s) => s.value === current))
  const last = Math.max(1, steps.length - 1)
  const reduced = useMedia("(prefers-reduced-motion: reduce)")

  // While the handle is held, the bar follows the pointer freely (a fraction of the travel); null at rest.
  const [held, setHeld] = React.useState<number | null>(null)
  const fraction = held ?? index / last
  // The level the bar is nearest to: the current one at rest, the one it would land on while held.
  const near = held === null ? index : Math.round(held * last)
  const shown = steps[near] ?? steps[0]

  // The label rides inside the bar when it fits beside the handle, else in the track beside the bar. Deciding
  // needs the track's size and each label's width, measured (fonts and resizing move them).
  const labelKey = steps.map((s) => s.label).join("\n")
  const track = React.useRef<HTMLDivElement>(null)
  const sizer = React.useRef<HTMLSpanElement>(null)
  const [room, setRoom] = React.useState<{ w: number; h: number; labels: number[] }>()
  // Nothing travels on arrival: the label is placed without motion until the first measure has painted.
  const [live, setLive] = React.useState(false)
  React.useLayoutEffect(() => {
    const t = track.current
    const s = sizer.current
    if (!t || !s) return
    const measure = () => {
      const { w, h } = roomOf(t)
      const labels = Array.from(s.children, (c) => c.getBoundingClientRect().width)
      setRoom((r) => (r && r.w === w && r.h === h && r.labels.every((l, i) => l === labels[i]) && r.labels.length === labels.length ? r : { w, h, labels }))
    }
    measure()
    const frame = requestAnimationFrame(() => setLive(true))
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
    observer?.observe(t)
    for (const c of Array.from(s.children)) observer?.observe(c)
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
    }
  }, [labelKey])
  // Inside: 8px past the first dot, the label, 8px, then the handle and the bar's padding.
  const smallest = HANDLE_HELD_PX + 4
  const bar = room ? smallest + (room.w - smallest) * fraction : 0
  const label = room?.labels[near] ?? 0
  const fits = room ? LABEL_INSIDE_PX + label + LABEL_GAP_PX + smallest <= bar : fraction === 1
  // A dot the label would cover, or come closer to than its gap, gives way to it: a name never sits on a dot.
  const labelStart = fits ? LABEL_INSIDE_PX : bar + (room?.h ?? 0) / 2
  const underLabel = (i: number) => {
    if (!room) return false
    const centre = FIRST_STOP_PX + (room.w - smallest) * (i / last)
    return centre + HALF_DOT_PX > labelStart - LABEL_GAP_PX && centre - HALF_DOT_PX < labelStart + label + LABEL_GAP_PX
  }

  const choose = (i: number) => {
    const next = steps[Math.max(0, Math.min(steps.length - 1, i))]
    if (!next || next.value === current) return
    if (value === undefined) setOwn(next.value)
    onValueChange?.(next.value)
  }

  // Press anywhere on the track. Held on the handle (or the margin around it), the bar keeps the grab point; held
  // elsewhere, the handle's centre comes to the pointer. Moving past DRAG_PX drags; a click goes to the nearest level.
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0 || !track.current) return
    const t = track.current
    const { left, w, h } = roomOf(t)
    const travel = Math.max(1, w - h)
    const onHandle = !!(e.target as Element).closest("[data-level-handle]")
    const end = left + h + travel * (index / last)
    const grab = onHandle ? end - e.clientX : h / 2
    const at = (x: number) => Math.max(0, Math.min(1, (x + grab - left - h) / travel))
    const pointer = e.pointerId
    const startX = e.clientX
    let moved = false
    let f = at(startX)
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return
      if (!moved && Math.abs(ev.clientX - startX) < DRAG_PX) return
      if (!moved) {
        moved = true
        try { t.setPointerCapture(pointer) } catch { /* the pointer may already be gone */ }
      }
      f = at(ev.clientX)
      setHeld(f)
    }
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
      try { t.releasePointerCapture(pointer) } catch { /* already released */ }
      setHeld(null)
      if (ev.type === "pointercancel") return
      // A click on the handle itself stays where it is; anywhere else, and every drag, lands on the nearest level.
      if (moved || !onHandle) choose(Math.round(f * last))
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const to =
      e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "PageUp" ? index + 1
      : e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "PageDown" ? index - 1
      : e.key === "Home" ? 0
      : e.key === "End" ? steps.length - 1
      : null
    if (to === null) return
    e.preventDefault()
    choose(to)
  }

  const dragging = held !== null
  // Hover, focus and a hold all show the primary: the bar takes it, the handle mixes it with its neutral.
  const lit = !disabled && "group-hover/level:bg-primary group-focus-visible/level:bg-primary group-data-[held]/level:bg-primary"
  return (
    <div
      ref={track}
      id={id}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={name["aria-label"]}
      aria-labelledby={name["aria-labelledby"]}
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={steps.length - 1}
      aria-valuenow={index}
      aria-valuetext={steps[index]?.label}
      aria-disabled={disabled || undefined}
      data-held={dragging || undefined}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className={cn(
        // A horizontal track holding the bar. Sideways drags belong to the slider; up and down stays the page's.
        // Its size is its container, so every length inside is in its units (100cqh, 100cqw).
        "group/level relative tap flex w-full min-w-40 shrink-0 touch-pan-y items-center rounded-pill border border-border bg-layer-2 p-0.5 select-none [container-type:size] focus-ring",
        size === "sm" ? "h-control-sm text-footnote" : size === "lg" ? "h-control-lg text-body" : "h-control-md text-body",
        disabled ? "cursor-not-allowed" : dragging ? "cursor-grabbing" : "cursor-pointer",
        className,
      )}
    >
      {/* Every label's width, measured once, so the label's place is decided before it moves. */}
      <span ref={sizer} aria-hidden className="pointer-events-none invisible absolute top-0 left-0 flex font-medium whitespace-nowrap">
        {steps.map((s) => <span key={s.value}>{s.label}</span>)}
      </span>
      {/* A dot at every level it snaps to, where the handle's centre rests on it: past the bar's start, the stops it
          has filled sit on the bar, the rest wait in the track. Above the bar, under the handle and the label. */}
      {steps.map((s, i) => {
        const filled = i / last <= fraction
        return (
          <span
            key={s.value}
            aria-hidden
            data-level-stop={i}
            className={cn(
              "pointer-events-none absolute top-1/2 z-[1] size-1 -translate-x-1/2 -translate-y-1/2 rounded-full duration-fast-02",
              underLabel(i) && "opacity-0",
              disabled ? "bg-disabled-foreground/40"
              : filled ? "bg-foreground/35 group-hover/level:bg-primary-foreground/60 group-focus-visible/level:bg-primary-foreground/60 group-data-[held]/level:bg-primary-foreground/60"
              : "bg-foreground/30",
            )}
            style={{ left: stopAt(i / last) }}
          />
        )
      })}
      <div
        aria-hidden
        className={cn("relative flex h-full shrink-0 items-center justify-end rounded-pill p-0.5", disabled ? "bg-hover" : "bg-active", lit)}
        style={{
          width: barWidth(fraction),
          // Held, the bar follows the pointer exactly; let go, it settles on its level.
          transition: [!dragging && !reduced && `width ${SETTLE}`, `background-color ${TINT}`].filter(Boolean).join(", "),
        }}
      >
        <span
          className={cn(
            "pointer-events-none absolute top-1/2 z-[2] block -translate-y-1/2 truncate font-medium",
            disabled ? "text-disabled-foreground" : "text-foreground",
            !disabled && fits && "group-hover/level:text-primary-foreground group-focus-visible/level:text-primary-foreground group-data-[held]/level:text-primary-foreground",
          )}
          style={{
            // Inside, 8px past the first dot; outside, half a height past its end, in the track's room.
            left: fits ? `${LABEL_INSIDE_PX}px` : "calc(100% + 100cqh / 2)",
            maxWidth: fits ? `calc(100% - ${LABEL_INSIDE_PX + LABEL_GAP_PX}px - ${BAR_MIN})` : "calc(100cqw - 100% - 100cqh)",
            transition: [live && !reduced && `left ${SETTLE}, max-width ${SETTLE}`, `color ${TINT}`].filter(Boolean).join(", "),
          }}
        >
          <AnimatedText>{shown?.label ?? ""}</AnimatedText>
        </span>
        {/* The handle. Its hit area takes in the margin around it, so it's easy to catch. */}
        <span
          data-level-handle
          className={cn(
            // The switch's knob, the same size and corner: a tight upright bar that widens while held, as the knob
            // does. Its hit area reaches past it on both sides, so it stays easy to catch.
            "relative z-[2] h-5 w-3 shrink-0 squircle [--vita-squircle-r:calc(var(--vita-radius-sm)-2px)] duration-moderate-01 ease-spring group-data-[held]/level:w-4",
            "before:absolute before:-inset-x-2.5 before:-inset-y-0.5 before:content-['']",
            disabled ? "bg-layer-1" : "bg-background shadow-raised",
            !disabled && (dragging ? "cursor-grabbing" : "cursor-grab"),
            !disabled && "group-hover/level:bg-primary-subtle group-focus-visible/level:bg-primary-subtle group-data-[held]/level:bg-primary-subtle",
          )}
        />
      </div>
    </div>
  )
}
