import { CssGrid } from "lib/CssGrid/CssGrid"
import type { BrowserResult, CssGridOptions } from "lib/types"
import Yoga, { FlexDirection, Gutter } from "yoga-layout"

export interface BenchmarkScenario {
  name: string
  itemCount: number
  cssGridOptions: CssGridOptions
  runYoga: () => BrowserResult
}

export interface EngineTiming {
  totalMs: number
  avgUs: number
  opsPerSec: number
}

export interface BenchmarkResult {
  scenario: string
  itemCount: number
  minicssgrid: EngineTiming
  yoga: EngineTiming
  speedupVsYoga: number
}

export interface BenchmarkRunOptions {
  warmupIterations?: number
  iterations?: number
}

function createUniformGridScenario(params: {
  name: string
  rows: number
  cols: number
  containerWidth: number
  containerHeight: number
  gap?: number
}): BenchmarkScenario {
  const { name, rows, cols, containerWidth, containerHeight, gap = 0 } = params
  const itemCount = rows * cols
  const children = Array.from({ length: itemCount }, (_, i) => ({
    key: `item-${i + 1}`,
  }))

  const cssGridOptions: CssGridOptions = {
    containerWidth,
    containerHeight,
    gridTemplateColumns:
      cols <= 3
        ? Array.from({ length: cols }, () => "1fr").join(" ")
        : `repeat(${cols}, 1fr)`,
    gridTemplateRows:
      rows <= 3
        ? Array.from({ length: rows }, () => "1fr").join(" ")
        : `repeat(${rows}, 1fr)`,
    ...(gap > 0 ? { gap } : {}),
    children,
  }

  return {
    name,
    itemCount,
    cssGridOptions,
    runYoga: () => {
      const root = Yoga.Node.create()
      try {
        root.setWidth(containerWidth)
        root.setHeight(containerHeight)
        root.setFlexDirection(FlexDirection.Column)
        if (gap > 0) {
          root.setGap(Gutter.Row, gap)
        }

        const itemNodes: Array<{
          key: string
          rowNode: ReturnType<typeof Yoga.Node.create>
          node: ReturnType<typeof Yoga.Node.create>
        }> = []

        let itemIndex = 0
        for (let r = 0; r < rows; r++) {
          const rowNode = Yoga.Node.create()
          rowNode.setFlexDirection(FlexDirection.Row)
          rowNode.setFlexGrow(1)
          if (gap > 0) {
            rowNode.setGap(Gutter.Column, gap)
          }
          for (let c = 0; c < cols; c++) {
            const cellNode = Yoga.Node.create()
            cellNode.setFlexGrow(1)
            rowNode.insertChild(cellNode, c)
            itemNodes.push({
              key: `item-${itemIndex + 1}`,
              rowNode,
              node: cellNode,
            })
            itemIndex++
          }
          root.insertChild(rowNode, r)
        }

        root.calculateLayout(containerWidth, containerHeight)

        const result: BrowserResult = {}
        for (const entry of itemNodes) {
          const rowLayout = entry.rowNode.getComputedLayout()
          const cellLayout = entry.node.getComputedLayout()
          result[entry.key] = {
            x: rowLayout.left + cellLayout.left,
            y: rowLayout.top + cellLayout.top,
            width: cellLayout.width,
            height: cellLayout.height,
          }
        }
        return result
      } finally {
        root.freeRecursive()
      }
    },
  }
}

function createAppShellScenario(): BenchmarkScenario {
  const containerWidth = 800
  const containerHeight = 600

  return {
    name: "App shell (header + sidebar + main + footer)",
    itemCount: 4,
    cssGridOptions: {
      containerWidth,
      containerHeight,
      gridTemplateColumns: "200px 1fr",
      gridTemplateRows: "60px 1fr 40px",
      children: [
        { key: "header", columnSpan: 2 },
        { key: "sidebar" },
        { key: "main" },
        { key: "footer", columnSpan: 2 },
      ],
    },
    runYoga: () => {
      const root = Yoga.Node.create()
      try {
        root.setWidth(containerWidth)
        root.setHeight(containerHeight)
        root.setFlexDirection(FlexDirection.Column)

        const header = Yoga.Node.create()
        header.setHeight(60)
        root.insertChild(header, 0)

        const middle = Yoga.Node.create()
        middle.setFlexDirection(FlexDirection.Row)
        middle.setFlexGrow(1)

        const sidebar = Yoga.Node.create()
        sidebar.setWidth(200)
        middle.insertChild(sidebar, 0)

        const main = Yoga.Node.create()
        main.setFlexGrow(1)
        middle.insertChild(main, 1)

        root.insertChild(middle, 1)

        const footer = Yoga.Node.create()
        footer.setHeight(40)
        root.insertChild(footer, 2)

        root.calculateLayout(containerWidth, containerHeight)

        const headerLayout = header.getComputedLayout()
        const middleLayout = middle.getComputedLayout()
        const sidebarLayout = sidebar.getComputedLayout()
        const mainLayout = main.getComputedLayout()
        const footerLayout = footer.getComputedLayout()

        return {
          header: {
            x: headerLayout.left,
            y: headerLayout.top,
            width: headerLayout.width,
            height: headerLayout.height,
          },
          sidebar: {
            x: middleLayout.left + sidebarLayout.left,
            y: middleLayout.top + sidebarLayout.top,
            width: sidebarLayout.width,
            height: sidebarLayout.height,
          },
          main: {
            x: middleLayout.left + mainLayout.left,
            y: middleLayout.top + mainLayout.top,
            width: mainLayout.width,
            height: mainLayout.height,
          },
          footer: {
            x: footerLayout.left,
            y: footerLayout.top,
            width: footerLayout.width,
            height: footerLayout.height,
          },
        }
      } finally {
        root.freeRecursive()
      }
    },
  }
}

export const BENCHMARK_SCENARIOS: BenchmarkScenario[] = [
  createUniformGridScenario({
    name: "2x2 equal grid (4 items)",
    rows: 2,
    cols: 2,
    containerWidth: 200,
    containerHeight: 200,
  }),
  createUniformGridScenario({
    name: "3x2 grid with gap (6 items)",
    rows: 2,
    cols: 3,
    containerWidth: 320,
    containerHeight: 210,
    gap: 10,
  }),
  createAppShellScenario(),
  createUniformGridScenario({
    name: "4x4 grid with gap (16 items)",
    rows: 4,
    cols: 4,
    containerWidth: 430,
    containerHeight: 430,
    gap: 10,
  }),
  createUniformGridScenario({
    name: "10x10 grid with gap (100 items)",
    rows: 10,
    cols: 10,
    containerWidth: 1090,
    containerHeight: 1090,
    gap: 10,
  }),
]

export function runCssGridScenario(scenario: BenchmarkScenario): BrowserResult {
  return new CssGrid(scenario.cssGridOptions).layout().itemCoordinates
}

export function runYogaScenario(scenario: BenchmarkScenario): BrowserResult {
  return scenario.runYoga()
}

function measureEngine(
  fn: () => BrowserResult,
  warmupIterations: number,
  iterations: number,
): EngineTiming {
  for (let i = 0; i < warmupIterations; i++) {
    fn()
  }

  const start = performance.now()
  for (let i = 0; i < iterations; i++) {
    fn()
  }
  const totalMs = Math.max(performance.now() - start, 1e-6)
  const avgUs = (totalMs * 1000) / iterations
  const opsPerSec = (iterations / totalMs) * 1000

  return { totalMs, avgUs, opsPerSec }
}

export function runBenchmarks(
  options: BenchmarkRunOptions = {},
): BenchmarkResult[] {
  const warmupIterations = options.warmupIterations ?? 50
  const iterations = options.iterations ?? 1000
  const results: BenchmarkResult[] = []

  for (const scenario of BENCHMARK_SCENARIOS) {
    const minicssgrid = measureEngine(
      () => runCssGridScenario(scenario),
      warmupIterations,
      iterations,
    )
    const yoga = measureEngine(
      () => runYogaScenario(scenario),
      warmupIterations,
      iterations,
    )

    results.push({
      scenario: scenario.name,
      itemCount: scenario.itemCount,
      minicssgrid,
      yoga,
      speedupVsYoga: minicssgrid.opsPerSec / yoga.opsPerSec,
    })
  }

  return results
}

export function formatBenchmarkMarkdownTable(
  results: BenchmarkResult[],
): string {
  const lines = [
    "| Scenario | Items | minicssgrid (ops/s) | minicssgrid (us/op) | yoga-layout (ops/s) | yoga-layout (us/op) | Relative speed |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ]

  for (const r of results) {
    lines.push(
      `| ${r.scenario} | ${r.itemCount} | ${Math.round(r.minicssgrid.opsPerSec).toLocaleString("en-US")} | ${r.minicssgrid.avgUs.toFixed(2)} | ${Math.round(r.yoga.opsPerSec).toLocaleString("en-US")} | ${r.yoga.avgUs.toFixed(2)} | ${r.speedupVsYoga.toFixed(2)}x |`,
    )
  }

  return lines.join("\n")
}

if (import.meta.main) {
  const iterations = Number(process.env.BENCHMARK_ITERATIONS ?? 2000)
  const warmupIterations = Number(process.env.BENCHMARK_WARMUP ?? 100)
  const results = runBenchmarks({ warmupIterations, iterations })
  console.log(
    `minicssgrid vs yoga-layout (${iterations} iterations, ${warmupIterations} warmup)\n`,
  )
  console.log(formatBenchmarkMarkdownTable(results))
}
