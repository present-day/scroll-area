import { type RefObject, useState } from 'react'
import { useIsoLayoutEffect } from './useIsoLayoutEffect'

export type ScrollAxes = { horizontal: boolean; vertical: boolean }
export type EdgeSide = 'top' | 'right' | 'bottom' | 'left'
export type Edges = Record<EdgeSide, boolean>

export const EDGE_SIDES: readonly EdgeSide[] = [
  'top',
  'right',
  'bottom',
  'left',
]

/** Absorbs fractional scroll positions from zoom and high-DPI displays. */
const TOLERANCE = 1

/** Which physical edges of `el` have more content beyond them. */
export function measureEdges(el: HTMLElement, axes: ScrollAxes): Edges {
  const { scrollTop, scrollHeight, clientHeight, scrollWidth, clientWidth } = el
  const maxLeft = scrollWidth - clientWidth
  // In RTL, scrollLeft is 0 at the right edge and goes negative toward the left.
  const rtl = axes.horizontal && getComputedStyle(el).direction === 'rtl'
  const fromLeft = rtl ? maxLeft + el.scrollLeft : el.scrollLeft

  return {
    top: axes.vertical && scrollTop > TOLERANCE,
    right: axes.horizontal && maxLeft - fromLeft > TOLERANCE,
    bottom:
      axes.vertical && scrollHeight - clientHeight - scrollTop > TOLERANCE,
    left: axes.horizontal && fromLeft > TOLERANCE,
  }
}

/**
 * Tracks which edges of a scrolling element have hidden content and mirrors
 * them as `data-overflow-{side}` attributes on `targetRef`. Writes go straight
 * to the DOM, so scrolling never re-renders React.
 *
 * With `focusable`, the element joins the tab order while it overflows, because
 * not every browser makes scrolling elements keyboard-focusable on its own.
 *
 * Returns a callback ref for the scrolling element.
 */
export function useScrollEdges<T extends HTMLElement = HTMLDivElement>(
  targetRef: RefObject<HTMLElement | null>,
  {
    horizontal,
    vertical,
    focusable = false,
  }: ScrollAxes & { focusable?: boolean },
): (node: T | null) => void {
  const [viewport, setViewport] = useState<T | null>(null)

  useIsoLayoutEffect(() => {
    if (!viewport) return

    let frame = 0
    const apply = () => {
      frame = 0
      const target = targetRef.current
      if (!target) return
      const edges = measureEdges(viewport, { horizontal, vertical })
      for (const side of EDGE_SIDES) {
        target.toggleAttribute(`data-overflow-${side}`, edges[side])
      }
      if (!focusable) return
      // Not the edges: with a tiny overflow, neither edge is past the tolerance mid-scroll.
      const overflows =
        (vertical &&
          viewport.scrollHeight - viewport.clientHeight > TOLERANCE) ||
        (horizontal && viewport.scrollWidth - viewport.clientWidth > TOLERANCE)
      // Even an unchanged write would restyle the page on every scroll frame.
      if (!overflows) viewport.removeAttribute('tabindex')
      else if (viewport.tabIndex !== 0) viewport.tabIndex = 0
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply)
    }

    apply()
    viewport.addEventListener('scroll', schedule, { passive: true })
    const observer = new ResizeObserver(schedule)
    observer.observe(viewport)
    for (const child of viewport.children) observer.observe(child)
    const children = new MutationObserver((records) => {
      for (const { addedNodes, removedNodes } of records) {
        for (const node of removedNodes)
          if (node instanceof Element) observer.unobserve(node)
        for (const node of addedNodes)
          if (node instanceof Element) observer.observe(node)
      }
      schedule()
    })
    children.observe(viewport, { childList: true })

    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('scroll', schedule)
      observer.disconnect()
      children.disconnect()
      if (focusable) viewport.removeAttribute('tabindex')
    }
  }, [viewport, targetRef, horizontal, vertical, focusable])

  return setViewport
}
