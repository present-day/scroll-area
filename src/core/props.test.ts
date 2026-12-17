import { describe, expect, it } from 'vitest'

import {
  SCROLL_AREA_AXIS,
  SCROLL_AREA_EDGE_EFFECT,
  SCROLL_AREA_SCROLLBARS,
  splitName,
} from './props'

describe('option objects', () => {
  it('use uppercase keys', () => {
    expect(SCROLL_AREA_EDGE_EFFECT.SHADOW).toBe('shadow')
    expect(SCROLL_AREA_SCROLLBARS.HIDDEN).toBe('hidden')
  })

  it('list every allowed value', () => {
    expect(Object.values(SCROLL_AREA_AXIS)).toEqual([
      'vertical',
      'horizontal',
      'both',
    ])
    expect(Object.values(SCROLL_AREA_EDGE_EFFECT)).toEqual([
      'fade',
      'shadow',
      'none',
    ])
    expect(Object.values(SCROLL_AREA_SCROLLBARS)).toEqual([
      'hover',
      'scroll',
      'auto',
      'always',
      'hidden',
    ])
  })
})

describe('splitName', () => {
  it('moves the name to the viewport, as a region', () => {
    const props = { id: 'a', 'aria-label': 'Songs' }
    expect(splitName(props)).toEqual({
      root: { id: 'a' },
      viewport: { role: 'region', 'aria-label': 'Songs' },
    })
  })

  it('adds no role without a name', () => {
    const props = { id: 'a' }
    expect(splitName<object>(props)).toEqual({ root: props, viewport: {} })
  })

  it.each([{ role: 'navigation' }, { render: 'nav' }])(
    'leaves the name on a root that is its own element: %o',
    (own) => {
      const props = { ...own, 'aria-label': 'Docs' }
      expect(splitName(props)).toEqual({ root: props, viewport: {} })
    },
  )
})
