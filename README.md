# @present-day/scroll-area

A Radix or Base UI scroll area that shows where more content is hidden, using an edge fade or a theme-aware shadow. It supports light and dark mode, RTL, and never re-renders while scrolling.

**[▶ Try it in Storybook](https://present-day.github.io/scroll-area/)**

<picture>
  <source srcset="https://raw.githubusercontent.com/present-day/scroll-area/main/docs/images/options.webp" type="image/webp" />
  <img src="https://raw.githubusercontent.com/present-day/scroll-area/main/docs/images/options.gif" width="760" alt="Nine scroll areas, each labeled with its props, scroll to the end and back, first in light mode and then in dark. The fade, shadow and none edge effects on a list; horizontal chip rows in left-to-right, right-to-left, and with a 48px fade over a checkerboard; grids scrolling on both axes with a shadow and with scrollbars always shown; and prose with hidden scrollbars." />
</picture>

The [Overview](https://present-day.github.io/scroll-area/?path=/story/scrollarea--overview) story shows the same panels.

[Cue Quest](https://cue.quest), our free map of bars and billiard spots with pool tables, uses it for the "Played this month" card rail. The edges fade while there's more to scroll and clear at each end.

<img src="https://raw.githubusercontent.com/present-day/scroll-area/main/docs/images/cue-quest-card-rail.gif" width="390" alt="Cue Quest's Played this month rail of venue cards flicked to the end and back, with a fade on whichever edge has more cards beyond it" />

Install it with the primitive library you use. Both are optional peer dependencies:

```bash
bun add @present-day/scroll-area @radix-ui/react-scroll-area
# or
bun add @present-day/scroll-area @base-ui/react
```

```tsx
// With Base UI, import from '@present-day/scroll-area/base-ui' instead.
import { ScrollArea } from '@present-day/scroll-area'

export default function App() {
  return (
    <div style={{ height: 320 }}>
      <ScrollArea edgeEffect="shadow" aria-label="Songs">
        {Array.from({ length: 40 }, (_, i) => (
          <p key={i}>Song {i + 1}</p>
        ))}
      </ScrollArea>
    </div>
  )
}
```

The scrolling part takes keyboard focus, so name it with `aria-label` or `aria-labelledby`. With a `role` or `render` of its own, the root keeps the name instead.

Both adapters take the same props and produce the same DOM contract, so switching is an import change. Styles load automatically with either entry through a bundler. Plain Node can't load CSS, so a page that Node renders without one needs the stylesheet linked. To load them yourself instead, import `@present-day/scroll-area/styles.css`.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `axis` | `"vertical" \| "horizontal" \| "both"` | `"vertical"` | Which directions scroll |
| `edgeEffect` | `"fade" \| "shadow" \| "none"` | `"fade"` | How hidden content is signaled |
| `edgeSize` | `number \| string` | `24px` (token) | Depth of the edge effect; numbers are px |
| `scrollbars` | `"hover" \| "scroll" \| "auto" \| "always" \| "hidden"` | `"hover"` | When scrollbars show; `"hidden"` still scrolls |
| `dir` | `"ltr" \| "rtl"` | inherited | Reading direction |
| `classNames` | `{ root, viewport, scrollbar, thumb }` | | Classes for internal parts (Base UI adds `content`) |
| `viewportRef` | `Ref<HTMLDivElement>` | | The scrolling element (object or callback ref) |
| `ref` | `Ref<HTMLDivElement>` | | The root element |

Every other `Root` prop of the underlying library passes through. That includes `scrollHideDelay` and `asChild` for Radix, and `render` and `overflowEdgeThreshold` for Base UI.

### Option objects

Every union prop also has an `as const` object in SCREAMING_SNAKE_CASE, next to its PascalCase type. Either form works:

```tsx
import { SCROLL_AREA_EDGE_EFFECT, ScrollArea } from '@present-day/scroll-area'

<ScrollArea edgeEffect={SCROLL_AREA_EDGE_EFFECT.SHADOW} />
<ScrollArea edgeEffect="shadow" />
```

| Object | Type |
| --- | --- |
| `SCROLL_AREA_AXIS` | `ScrollAreaAxis` |
| `SCROLL_AREA_EDGE_EFFECT` | `ScrollAreaEdgeEffect` |
| `SCROLL_AREA_SCROLLBARS` | `ScrollAreaScrollbars` |

`Object.values(...)` lists the allowed values.

### Adapter differences

| | Radix | Base UI |
| --- | --- | --- |
| Composition | `asChild` | `render` |
| Content wrapper | hidden `display: table` div | `Content` part (`classNames.content`) |
| `scrollbars="hover" \| "scroll"` | handled by Radix (`scrollHideDelay`) | CSS, keyed off Base UI's `data-hovering` / `data-scrolling` |
| RTL | `dir` attribute | `dir` attribute plus a `DirectionProvider` when `dir` is set |

In both adapters the viewport joins the tab order while it overflows, so the keyboard can scroll it.

## Edge effects

- **fade** masks the content itself, so it blends into any background with no color setup.
- **shadow** draws `--scroll-area-shadow-color` over the edge. Use it when content should stay fully opaque. In browsers with CSS scroll timelines, each edge fades in over the first `edgeSize` of scroll and out over the last, in step with the content. Elsewhere it eases in as soon as there is content past the edge.
- **none** draws nothing.

The [Fade over a busy background](https://present-day.github.io/scroll-area/?path=/story/scrollarea--transparent-fade) story shows the difference over a checkerboard: the fade lets the pattern through, and the shadow tints it.

The root always carries `data-overflow-top|right|bottom|left` attributes for your own styling. It also carries `data-edge-effect`, `data-scrollbars`, and `data-primitive` (`radix` or `base-ui`).

## Theming

Colors use `light-dark()` and follow the inherited `color-scheme`. The package never sets `color-scheme` itself:

```css
:root { color-scheme: light dark; }        /* follow the OS */
[data-theme="dark"] { color-scheme: dark; } /* or force a mode */
```

If your bundler's CSS targets predate `light-dark()` (Vite's default `build.cssTarget` does), Lightning CSS rewrites it into a `var()` polyfill that only works when `color-scheme` is declared in CSS, as above. Setting `color-scheme` only from JavaScript or a `<meta>` tag leaves the polyfill undefined and the colors invalid. Either declare it in CSS or raise the targets to `chrome123`, `firefox120`, and `safari17.5`.

Override these tokens on any ancestor:

| Token | Default |
| --- | --- |
| `--scroll-area-edge-size` | `24px` |
| `--scroll-area-edge-fade-min` | `transparent` |
| `--scroll-area-shadow-color` | `light-dark(rgb(0 0 0 / .16), rgb(0 0 0 / .6))` |
| `--scroll-area-thumb-color` | `light-dark(rgb(0 0 0 / .28), rgb(255 255 255 / .28))` |
| `--scroll-area-thumb-color-hover` | `light-dark(rgb(0 0 0 / .45), rgb(255 255 255 / .45))` |
| `--scroll-area-thumb-size` | `6px` |
| `--scroll-area-touch-target` | `24px` |
| `--scroll-area-content-display` | `table` (Radix) / `block` (Base UI) |

## Building blocks

`useScrollEdges(targetRef, { horizontal, vertical })` returns a callback ref for any scrolling element and mirrors its edges as `data-overflow-*` on the target. Pass `focusable: true` as well to put the element in the tab order while it overflows; the hook then controls its `tabindex`. Each entry also exports its parts (`Root`, `Viewport`, `Scrollbar`, `Thumb`, `Corner`, `EdgeShadow`, and `Content` for Base UI) with the `sa-` classes applied, plus `mergeRefs`, for custom layouts. Put `EdgeShadow` inside `Root`, after `Viewport`, for the shadow effect.

## Development

```bash
bun run storybook   # http://localhost:6006 (toolbar: Theme, Adapter)
bun run test
bun run build
bun run test:e2e   # Chromium, Firefox and WebKit; run `bunx playwright install` once first
bun run test:size   # fails when the gzipped size is over its budget
```

## Publishing (maintainers)

Commits on `main` that start with `fix:` or `feat:` keep a release pull request open, with the next version and `CHANGELOG.md`. Merging it tags the release and publishes it from the same `publish-npm.yml` run, through npm trusted publishing (OIDC, no token). The release pull request is opened by GitHub Actions, so CI does not run on it; `main` has already passed. A `vX.Y.Z` tag pushed by hand still publishes.

## Made by Present Day

[Present Day](https://present.day) is a small New York studio that designs and builds apps that ship. See what else we've made, or hire us to build yours, at [present.day](https://present.day).
