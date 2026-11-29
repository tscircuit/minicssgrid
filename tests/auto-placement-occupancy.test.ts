import { expect, test } from "bun:test"
import { CssGrid } from "../lib"

test("wraps multi-column auto spans and avoids explicitly occupied or row-spanned cells", () => {
  const wrappedSpan = new CssGrid({
    containerWidth: 200,
    containerHeight: 100,
    gridTemplateColumns: "100px 100px",
    gridTemplateRows: "50px 50px",
    children: [{ key: "first" }, { key: "wide", columnSpan: 2 }],
  }).layout()

  expect(wrappedSpan.itemCoordinates.first).toEqual({
    x: 0,
    y: 0,
    width: 100,
    height: 50,
  })
  expect(wrappedSpan.itemCoordinates.wide).toEqual({
    x: 0,
    y: 50,
    width: 200,
    height: 50,
  })

  const explicitReservation = new CssGrid({
    containerWidth: 200,
    containerHeight: 100,
    gridTemplateColumns: "100px 100px",
    gridTemplateRows: "50px 50px",
    children: [
      { key: "pinned", row: 1, column: 2 },
      { key: "autoA" },
      { key: "autoB" },
    ],
  }).layout()

  expect(explicitReservation.itemCoordinates.pinned).toEqual({
    x: 100,
    y: 0,
    width: 100,
    height: 50,
  })
  expect(explicitReservation.itemCoordinates.autoA).toEqual({
    x: 0,
    y: 0,
    width: 100,
    height: 50,
  })
  expect(explicitReservation.itemCoordinates.autoB).toEqual({
    x: 0,
    y: 50,
    width: 100,
    height: 50,
  })

  const rowSpanBlocking = new CssGrid({
    containerWidth: 200,
    containerHeight: 150,
    gridTemplateColumns: ["100px", "100px"],
    gridTemplateRows: ["50px", "50px", "50px"],
    children: [
      { key: "tall", rowSpan: 2 },
      { key: "rightTop" },
      { key: "rightMiddle" },
      { key: "bottomWide", columnSpan: 2 },
    ],
  }).layout()

  expect(rowSpanBlocking.itemCoordinates.tall).toEqual({
    x: 0,
    y: 0,
    width: 100,
    height: 100,
  })
  expect(rowSpanBlocking.itemCoordinates.rightMiddle).toEqual({
    x: 100,
    y: 50,
    width: 100,
    height: 50,
  })
  expect(rowSpanBlocking.itemCoordinates.bottomWide).toEqual({
    x: 0,
    y: 100,
    width: 200,
    height: 50,
  })
})
