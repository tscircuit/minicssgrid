import { expect, test } from "bun:test"
import {
  BENCHMARK_SCENARIOS,
  formatBenchmarkMarkdownTable,
  runBenchmarks,
  runCssGridScenario,
  runYogaScenario,
} from "../benchmarks/benchmark-vs-yoga"

test("benchmark scenarios produce identical coordinates in minicssgrid and yoga-layout", () => {
  expect(BENCHMARK_SCENARIOS.length).toBeGreaterThanOrEqual(4)

  for (const scenario of BENCHMARK_SCENARIOS) {
    const cssGridCoords = runCssGridScenario(scenario)
    const yogaCoords = runYogaScenario(scenario)

    expect(Object.keys(cssGridCoords).sort()).toEqual(
      Object.keys(yogaCoords).sort(),
    )

    for (const [key, gridBox] of Object.entries(cssGridCoords)) {
      const yogaBox = yogaCoords[key]
      expect(yogaBox).toBeDefined()
      expect(gridBox.x).toBeCloseTo(yogaBox!.x, 4)
      expect(gridBox.y).toBeCloseTo(yogaBox!.y, 4)
      expect(gridBox.width).toBeCloseTo(yogaBox!.width, 4)
      expect(gridBox.height).toBeCloseTo(yogaBox!.height, 4)
    }
  }
})

test("runBenchmarks computes positive throughput and formats markdown report", () => {
  const results = runBenchmarks({ warmupIterations: 2, iterations: 10 })

  expect(results.length).toBe(BENCHMARK_SCENARIOS.length)
  for (const result of results) {
    expect(result.minicssgrid.opsPerSec).toBeGreaterThan(0)
    expect(result.minicssgrid.avgUs).toBeGreaterThan(0)
    expect(result.yoga.opsPerSec).toBeGreaterThan(0)
    expect(result.yoga.avgUs).toBeGreaterThan(0)
    expect(result.speedupVsYoga).toBeGreaterThan(0)
  }

  const markdown = formatBenchmarkMarkdownTable(results)
  expect(markdown).toContain("| Scenario |")
  expect(markdown).toContain("minicssgrid")
  expect(markdown).toContain("yoga-layout")
  for (const scenario of BENCHMARK_SCENARIOS) {
    expect(markdown).toContain(scenario.name)
  }
})
