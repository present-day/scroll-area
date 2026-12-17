import * as radix from '@present-day/scroll-area'
import * as baseUi from '@present-day/scroll-area/base-ui'
import * as React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './style.css'
import { ssrTree } from './tree.mjs'

const params = new URLSearchParams(location.search)
document.documentElement.dir = params.get('dir') ?? 'ltr'
document.documentElement.style.fontSize = params.get('text') ?? ''

const lib = params.get('adapter') === 'base-ui' ? baseUi : radix
const ScrollArea = lib.ScrollArea as typeof radix.ScrollArea
const horizontal = params.has('horizontal')
const items = Array.from(
  { length: Number(params.get('items') ?? 30) },
  (_, i) => `Item ${i + 1}`,
)

function Demo() {
  return (
    <div className="page">
      <h1>Scroll area</h1>
      <div className="box">
        <ScrollArea
          axis={horizontal ? 'horizontal' : 'vertical'}
          edgeEffect={params.has('shadow') ? 'shadow' : 'fade'}
          scrollbars={params.has('always') ? 'always' : 'hover'}
          dir={(params.get('dir') as 'rtl' | null) ?? undefined}
          aria-label="Songs"
          data-testid="area"
        >
          <div className={horizontal ? 'row' : undefined}>
            {items.map((item) => (
              <div key={item} className={horizontal ? 'cell' : 'item'}>
                {item}
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}

const root = document.getElementById('root') as HTMLElement
const ssr = (window as { ssrHtml?: string }).ssrHtml
if (ssr) {
  root.innerHTML = ssr
  hydrateRoot(root, ssrTree(React, lib), {
    onRecoverableError: (error) => console.error(error),
  })
} else {
  createRoot(root).render(<Demo />)
}
