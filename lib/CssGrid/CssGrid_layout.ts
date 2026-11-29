import type { CssGrid, GridCell } from "./CssGrid"
import { buildTrackSizes } from "./buildTrackSizes"
import { placeGridCells } from "./placeGridCells"

export const CssGrid_layout = (
  grid: CssGrid,
): {
  cells: GridCell[]
  rowSizes: number[]
  columnSizes: number[]
  rowGap: number
  columnGap: number
  itemCoordinates: Record<
    string,
    { x: number; y: number; width: number; height: number }
  >
} => {
  const opts = grid.opts
  const children = opts.children

  let rowsTpl: string | undefined
  let colsTpl: string | undefined

  if ("gridTemplate" in opts && typeof opts.gridTemplate === "string") {
    const [rows, cols] = opts.gridTemplate.split("/")
    rowsTpl = rows?.trim()
    colsTpl = cols?.trim()
  } else {
    rowsTpl = Array.isArray(opts.gridTemplateRows)
      ? opts.gridTemplateRows.join(" ")
      : typeof opts.gridTemplateRows === "string"
        ? opts.gridTemplateRows
        : undefined
    colsTpl = Array.isArray(opts.gridTemplateColumns)
      ? opts.gridTemplateColumns.join(" ")
      : typeof opts.gridTemplateColumns === "string"
        ? opts.gridTemplateColumns
        : undefined
  }

  const columnTrackCountDeclared = colsTpl
    ? colsTpl
        .replace(/repeat\((\d+),\s*([^)]+)\)/g, (_, count, tokenText) =>
          Array(Number(count)).fill(String(tokenText).trim()).join(" "),
        )
        .trim()
        .split(/\s+/)
        .filter(Boolean).length
    : 0
  const rowTrackCountDeclared = rowsTpl
    ? rowsTpl
        .replace(/repeat\((\d+),\s*([^)]+)\)/g, (_, count, tokenText) =>
          Array(Number(count)).fill(String(tokenText).trim()).join(" "),
        )
        .trim()
        .split(/\s+/)
        .filter(Boolean).length
    : 0

  const rowGap =
    typeof opts.gap === "number"
      ? opts.gap
      : Array.isArray(opts.gap)
        ? opts.gap[0]
        : 0
  const columnGap =
    typeof opts.gap === "number"
      ? opts.gap
      : Array.isArray(opts.gap)
        ? opts.gap[1]
        : 0

  const rowSizes = buildTrackSizes({
    template: rowsTpl,
    containerSize: opts.containerHeight,
    gap: rowGap,
    isWidth: false,
    crossTrackCount: columnTrackCountDeclared || 1,
    children,
  })

  const columnSizes = buildTrackSizes({
    template: colsTpl,
    containerSize: opts.containerWidth,
    gap: columnGap,
    isWidth: true,
    crossTrackCount: rowTrackCountDeclared || 1,
    children,
  })

  const rowCount = rowSizes.length
  let colCount = columnSizes.length
  if (colCount === 0 && children.length > 0) {
    colCount = 1
  }

  const cells = placeGridCells({
    children,
    rowCount,
    colCount,
  })

  let maxRow = rowSizes.length
  let maxCol = columnSizes.length
  for (const cell of cells) {
    if (cell.row + cell.rowSpan > maxRow) maxRow = cell.row + cell.rowSpan
    if (cell.column + cell.columnSpan > maxCol) {
      maxCol = cell.column + cell.columnSpan
    }
  }

  if (rowSizes.length === 0 && maxRow > 0 && opts.containerHeight) {
    const implicitRowCount = maxRow
    const availableHeight =
      opts.containerHeight - rowGap * (implicitRowCount - 1)
    const implicitRowHeight = availableHeight / implicitRowCount
    for (let i = 0; i < implicitRowCount; i++) {
      rowSizes.push(implicitRowHeight)
    }
  } else {
    while (rowSizes.length < maxRow) rowSizes.push(0)
  }

  if (columnSizes.length === 0 && maxCol > 0 && opts.containerWidth) {
    const implicitColCount = maxCol
    const availableWidth =
      opts.containerWidth - columnGap * (implicitColCount - 1)
    const implicitColWidth = availableWidth / implicitColCount
    for (let i = 0; i < implicitColCount; i++) {
      columnSizes.push(implicitColWidth)
    }
  } else if (
    columnSizes.length === 0 &&
    children.length > 0 &&
    opts.containerWidth
  ) {
    columnSizes.push(opts.containerWidth)
  } else {
    while (columnSizes.length < maxCol) columnSizes.push(0)
  }

  const itemCoordinates: Record<
    string,
    { x: number; y: number; width: number; height: number }
  > = {}

  for (const cell of cells) {
    const child = children.find((c) => c.key === cell.key)

    let cellX = 0
    for (let i = 0; i < cell.column; i++) {
      cellX += (columnSizes[i] || 0) + columnGap
    }
    let cellY = 0
    for (let i = 0; i < cell.row; i++) {
      cellY += (rowSizes[i] || 0) + rowGap
    }
    let cellWidth = 0
    for (let i = cell.column; i < cell.column + cell.columnSpan; i++) {
      cellWidth += columnSizes[i] || 0
      if (i > cell.column) cellWidth += columnGap
    }
    let cellHeight = 0
    for (let i = cell.row; i < cell.row + cell.rowSpan; i++) {
      cellHeight += rowSizes[i] || 0
      if (i > cell.row) cellHeight += rowGap
    }

    const rawW = child?.contentWidth
    const contentWidth =
      rawW === undefined
        ? 0
        : typeof rawW === "string"
          ? rawW.endsWith("%")
            ? 0
            : Number.parseFloat(rawW) || 0
          : rawW
    const rawH = child?.contentHeight
    const contentHeight =
      rawH === undefined
        ? 0
        : typeof rawH === "string"
          ? rawH.endsWith("%")
            ? 0
            : Number.parseFloat(rawH) || 0
          : rawH

    let itemWidth = cellWidth
    let itemHeight = cellHeight
    let itemX = cellX
    let itemY = cellY

    if (contentWidth > 0) {
      itemWidth = contentWidth
      const justifyItems = opts.justifyItems || "stretch"
      if (justifyItems === "end") {
        itemX = cellX + cellWidth - itemWidth
      } else if (justifyItems === "center") {
        itemX = cellX + (cellWidth - itemWidth) / 2
      } else if (justifyItems === "stretch") {
        itemWidth = cellWidth
        itemX = cellX
      }
    }

    if (contentHeight > 0) {
      itemHeight = contentHeight
      const alignItems = opts.alignItems || "stretch"
      if (alignItems === "end") {
        itemY = cellY + cellHeight - itemHeight
      } else if (alignItems === "center") {
        itemY = cellY + (cellHeight - itemHeight) / 2
      } else if (alignItems === "stretch") {
        itemHeight = cellHeight
        itemY = cellY
      }
    }

    cell.x = itemX
    cell.y = itemY
    cell.width = itemWidth
    cell.height = itemHeight

    itemCoordinates[cell.key] = {
      x: itemX,
      y: itemY,
      width: itemWidth,
      height: itemHeight,
    }
  }

  return {
    cells,
    rowSizes,
    columnSizes,
    rowGap,
    columnGap,
    itemCoordinates,
  }
}
