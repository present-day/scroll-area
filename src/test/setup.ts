import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

import { MockResizeObserver, resizeObservers } from './resizeObserver'

// `bun run test:strict` runs every test as React's StrictMode would in development.
if (process.env.REACT_STRICT) configure({ reactStrictMode: true })

globalThis.ResizeObserver =
  MockResizeObserver as unknown as typeof ResizeObserver

afterEach(() => {
  cleanup()
  resizeObservers.clear()
})
