import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

const layoutEffects = vi.hoisted(() => vi.fn())
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  useLayoutEffect: layoutEffects,
}))

afterEach(() => vi.unstubAllGlobals())

describe('server rendering', () => {
  it.each(['radix', 'base-ui'])(
    'runs no layout effect of its own in %s, which React 18 warns about',
    async (adapter) => {
      vi.stubGlobal('window', undefined)
      const { ScrollArea } =
        adapter === 'radix'
          ? await import('../radix')
          : await import('../base-ui')
      expect(renderToString(<ScrollArea>Songs</ScrollArea>)).toContain('Songs')
      expect(layoutEffects).not.toHaveBeenCalled()
    },
  )
})
