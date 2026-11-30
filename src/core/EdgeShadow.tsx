import clsx from 'clsx'

import { EDGE_SIDES } from './useScrollEdges'

/**
 * The shadow overlay: one `.sa-edge` per side, so each edge's opacity can
 * follow the scroll on its own. Place it inside `Root`, after `Viewport`.
 * An empty `.sa-edge-shadow` div (the markup before 0.2.0) still draws the
 * shadow, without following the scroll.
 */
export function EdgeShadow({ className }: { className?: string }) {
  return (
    <div className={clsx('sa-edge-shadow', className)} aria-hidden="true">
      {EDGE_SIDES.map((side) => (
        <span key={side} className="sa-edge" data-side={side} />
      ))}
    </div>
  )
}
