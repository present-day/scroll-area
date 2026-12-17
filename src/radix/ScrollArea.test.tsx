import { render } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'

import { resizeObservers } from '../test/resizeObserver'
import { nextFrame, stubMetrics } from '../test/utils'
import { ScrollArea } from './ScrollArea'

async function resize() {
  for (const observer of resizeObservers) observer.trigger()
  await nextFrame()
}

describe('Radix ScrollArea', () => {
  it('puts the viewport in the tab order only while it overflows', async () => {
    const viewportRef = createRef<HTMLDivElement>()
    render(<ScrollArea viewportRef={viewportRef}>content</ScrollArea>)
    const viewport = viewportRef.current as HTMLDivElement
    expect(viewport).not.toHaveAttribute('tabindex')

    stubMetrics(viewport, { scrollHeight: 300, clientHeight: 100 })
    await resize()
    expect(viewport).toHaveAttribute('tabindex', '0')

    stubMetrics(viewport, { scrollTop: 200 })
    await resize()
    expect(viewport).toHaveAttribute('tabindex', '0')

    stubMetrics(viewport, { scrollHeight: 100, scrollTop: 0 })
    await resize()
    expect(viewport).not.toHaveAttribute('tabindex')
  })

  it('joins the tab order even if the element was taken out of it', async () => {
    const viewportRef = createRef<HTMLDivElement>()
    render(<ScrollArea viewportRef={viewportRef}>content</ScrollArea>)
    const viewport = viewportRef.current as HTMLDivElement
    viewport.tabIndex = -1
    stubMetrics(viewport, { scrollHeight: 300, clientHeight: 100 })
    await resize()
    expect(viewport).toHaveAttribute('tabindex', '0')
  })

  it('stays in the tab order while scrolling a tiny overflow', async () => {
    const viewportRef = createRef<HTMLDivElement>()
    render(<ScrollArea viewportRef={viewportRef}>content</ScrollArea>)
    const viewport = viewportRef.current as HTMLDivElement

    for (const scrollTop of [0, 1]) {
      stubMetrics(viewport, { scrollHeight: 102, clientHeight: 100, scrollTop })
      await resize()
      expect(viewport).toHaveAttribute('tabindex', '0')
    }
  })
})
