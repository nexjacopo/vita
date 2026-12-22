import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { LevelSlider } from "@/registry/ui/level-slider"

afterEach(cleanup)

const LEVELS = [
  { value: "off", label: "Off" },
  { value: "urgent", label: "Only urgent" },
  { value: "all", label: "All" },
] as const

/** jsdom lays nothing out: give the track a 200 × 24 inner room starting at x = 0. */
function sized(el: HTMLElement) {
  Object.defineProperty(el, "clientWidth", { configurable: true, value: 200 })
  Object.defineProperty(el, "clientHeight", { configurable: true, value: 24 })
  el.getBoundingClientRect = () => ({ left: 0, top: 0, right: 200, bottom: 24, width: 200, height: 24, x: 0, y: 0, toJSON: () => ({}) })
  return el
}

describe("LevelSlider", () => {
  it("is a named slider whose value is the level's name", () => {
    render(<LevelSlider aria-label="Notifications from Mail" steps={LEVELS} defaultValue="urgent" />)
    const slider = screen.getByRole("slider", { name: "Notifications from Mail" })
    expect(slider.getAttribute("aria-valuetext")).toBe("Only urgent")
    expect(slider.getAttribute("aria-valuenow")).toBe("1")
    expect(slider.getAttribute("aria-valuemin")).toBe("0")
    expect(slider.getAttribute("aria-valuemax")).toBe("2")
    expect(slider.getAttribute("tabindex")).toBe("0")
  })

  it("steps with the arrows, Home and End", () => {
    const change = vi.fn()
    render(<LevelSlider aria-label="Level" steps={LEVELS} defaultValue="off" onValueChange={change} />)
    const slider = screen.getByRole("slider")
    fireEvent.keyDown(slider, { key: "ArrowRight" })
    expect(change).toHaveBeenLastCalledWith("urgent")
    fireEvent.keyDown(slider, { key: "End" })
    expect(change).toHaveBeenLastCalledWith("all")
    fireEvent.keyDown(slider, { key: "ArrowRight" })
    expect(change).toHaveBeenCalledTimes(2)
    fireEvent.keyDown(slider, { key: "Home" })
    expect(change).toHaveBeenLastCalledWith("off")
    expect(slider.getAttribute("aria-valuetext")).toBe("Off")
  })

  it("keeps a controlled value until its owner changes it", () => {
    const change = vi.fn()
    render(<LevelSlider aria-label="Level" steps={LEVELS} value="all" onValueChange={change} />)
    const slider = screen.getByRole("slider")
    fireEvent.keyDown(slider, { key: "ArrowLeft" })
    expect(change).toHaveBeenCalledWith("urgent")
    expect(slider.getAttribute("aria-valuetext")).toBe("All")
  })

  it("goes to the nearest level on a click, and lands a drag on the nearest level on release", () => {
    const change = vi.fn()
    render(<LevelSlider aria-label="Level" steps={LEVELS} value="all" onValueChange={change} />)
    const slider = sized(screen.getByRole("slider"))
    // The handle's centre comes to the click: 100px is the middle level.
    fireEvent.pointerDown(slider, { button: 0, pointerId: 1, clientX: 100 })
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 100 })
    expect(change).toHaveBeenLastCalledWith("urgent")
    // A drag from the middle that ends near the start lands on Off, once, on release.
    fireEvent.pointerDown(slider, { button: 0, pointerId: 2, clientX: 100 })
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 60 })
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 20 })
    expect(change).toHaveBeenCalledTimes(1)
    expect(slider.hasAttribute("data-held")).toBe(true)
    fireEvent.pointerUp(window, { pointerId: 2, clientX: 20 })
    expect(change).toHaveBeenLastCalledWith("off")
    expect(slider.hasAttribute("data-held")).toBe(false)
  })

  it("does nothing while disabled, and leaves the tab order", () => {
    const change = vi.fn()
    render(<LevelSlider aria-label="Level" steps={LEVELS} defaultValue="off" disabled onValueChange={change} />)
    const slider = sized(screen.getByRole("slider"))
    expect(slider.getAttribute("aria-disabled")).toBe("true")
    expect(slider.getAttribute("tabindex")).toBe("-1")
    fireEvent.keyDown(slider, { key: "End" })
    fireEvent.pointerDown(slider, { button: 0, pointerId: 1, clientX: 190 })
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 190 })
    expect(change).not.toHaveBeenCalled()
  })

  it("keeps its label 8px past the first dot, and hides a dot the label would cover", () => {
    const steps = ["None", "Few", "Some", "Most", "Everything there is"].map((label, i) => ({ value: String(i), label }))
    // jsdom lays nothing out: a 200px track, and 100px of label.
    const width = vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(200)
    const box = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, 0, 100, 16))
    const { container } = render(<LevelSlider aria-label="Level" steps={steps} value="4" />)
    const dots = [...container.querySelectorAll("[data-level-stop]")]
    // The first dot's centre rests 12px into the bar, so its edge is at 14px and the label starts at 22px.
    expect(container.querySelector<HTMLElement>(".truncate")?.style.left).toBe("22px")
    // The label runs from 22 to 122px: the dots at 57 and 102px give way, the first, the fourth and the last stay.
    expect(dots.map((d) => d.classList.contains("opacity-0"))).toEqual([false, true, true, false, false])
    width.mockRestore()
    box.mockRestore()
  })
})
