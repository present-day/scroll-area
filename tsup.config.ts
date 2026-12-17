import { readFile, writeFile } from 'node:fs/promises'
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'base-ui': 'src/base-ui/index.ts',
    styles: 'src/core/styles.css',
  },
  format: ['cjs', 'esm'],
  // Types for the JS entries only; the stylesheet entry has none.
  dts: {
    entry: { index: 'src/index.ts', 'base-ui': 'src/base-ui/index.ts' },
    // tsup's declaration build injects `baseUrl`, which TypeScript 6 rejects as
    // deprecated (TS5101). Silence it here rather than in tsconfig so the
    // tsconfig stays valid for editors running TypeScript 5.x.
    compilerOptions: { ignoreDeprecations: '6.0' },
  },
  sourcemap: true,
  clean: true,
  external: [
    'react',
    'react-dom',
    '@radix-ui/react-scroll-area',
    /^@base-ui\/react/,
  ],
  banner: { js: '"use client";' },
  esbuildOptions(options) {
    options.jsx = 'automatic'
  },
  // The stylesheet is its own entry; link it from each entry so app bundlers
  // load it with either adapter. Node can't load CSS, so the `node` condition
  // in package.json serves it a copy without the link. App bundlers match the
  // `module` condition above it first, and Bun its own `bun` condition.
  async onSuccess() {
    for (const name of ['index', 'base-ui']) {
      for (const [ext, line] of [
        ['mjs', 'import "./styles.css";'],
        ['js', 'require("./styles.css");'],
      ] as const) {
        const code = await readFile(`dist/${name}.${ext}`, 'utf8')
        if (code.includes(line)) continue
        await writeFile(`dist/${name}.node.${ext}`, code)
        await writeFile(
          `dist/${name}.${ext}`,
          // On the same line, so the source map still lines up.
          code.replace('"use client";', `"use client";${line}`),
        )
      }
    }
  },
})
