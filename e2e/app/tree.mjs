/** Plain JavaScript, so Node can render it on the server without a build. */
export const ssrTree = ({ createElement: h }, { ScrollArea }) =>
  h(
    ScrollArea,
    { style: { height: 200 } },
    Array.from({ length: 30 }, (_, i) => h('p', { key: i }, `Item ${i + 1}`)),
  )
