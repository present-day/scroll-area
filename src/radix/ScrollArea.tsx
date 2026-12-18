import type * as ScrollAreaPrimitive from '@radix-ui/react-scroll-area'
import clsx from 'clsx'
import * as React from 'react'

import { EdgeShadow } from '../core/EdgeShadow'
import { mergeRefs } from '../core/mergeRefs'
import {
  axesFor,
  rootStyle,
  type ScrollAreaSharedProps,
  splitName,
} from '../core/props'
import { useScrollEdges } from '../core/useScrollEdges'
import { Corner, Root, Scrollbar, Thumb, Viewport } from './parts'

export interface ScrollAreaProps
  extends ScrollAreaSharedProps,
    Omit<
      ScrollAreaPrimitive.ScrollAreaProps,
      keyof ScrollAreaSharedProps | 'type'
    > {}

export const ScrollArea = React.forwardRef<HTMLDivElement, ScrollAreaProps>(
  function ScrollArea(
    {
      children,
      axis = 'vertical',
      edgeEffect = 'fade',
      edgeSize,
      scrollbars = 'hover',
      classNames = {},
      className,
      style,
      viewportRef,
      onScroll,
      ...rootProps
    },
    ref,
  ) {
    const rootRef = React.useRef<HTMLDivElement>(null)
    const { horizontal, vertical } = axesFor(axis)
    const name = splitName(rootProps)
    const edgesRef = useScrollEdges<HTMLDivElement>(rootRef, {
      horizontal,
      vertical,
      focusable: true,
    })
    // Memoized so React doesn't detach and reattach the refs on every render.
    const mergedRootRef = React.useMemo(() => mergeRefs(ref, rootRef), [ref])
    const mergedViewportRef = React.useMemo(
      () => mergeRefs(viewportRef, edgesRef),
      [viewportRef, edgesRef],
    )

    return (
      <Root
        {...name.root}
        ref={mergedRootRef}
        // Radix only lets the viewport scroll while a scrollbar is mounted, so
        // "hidden" keeps them mounted and the stylesheet hides them.
        type={scrollbars === 'hidden' ? 'scroll' : scrollbars}
        data-edge-effect={edgeEffect}
        data-scrollbars={scrollbars}
        className={clsx(className, classNames.root)}
        style={rootStyle(style, edgeSize)}
      >
        <Viewport
          {...name.viewport}
          ref={mergedViewportRef}
          className={classNames.viewport}
          onScroll={onScroll}
        >
          {children}
        </Viewport>
        {edgeEffect === 'shadow' ? <EdgeShadow /> : null}
        {vertical ? (
          <Scrollbar orientation="vertical" className={classNames.scrollbar}>
            <Thumb className={classNames.thumb} />
          </Scrollbar>
        ) : null}
        {horizontal ? (
          <Scrollbar orientation="horizontal" className={classNames.scrollbar}>
            <Thumb className={classNames.thumb} />
          </Scrollbar>
        ) : null}
        {vertical && horizontal ? <Corner /> : null}
      </Root>
    )
  },
)
