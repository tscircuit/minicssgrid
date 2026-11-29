import type { CssGridOptions } from "../types"
import type { GridCell } from "./CssGrid"

export interface PlaceGridCellsInput {
  children: CssGridOptions["children"]
  rowCount: number
  colCount: number
}

interface ParsedPlacement {
  index: number
  key: string
  row: number | undefined
  column: number | undefined
  rowSpan: number
  colSpan: number
}

export function placeGridCells({
  children,
  rowCount,
  colCount,
}: PlaceGridCellsInput): GridCell[] {
  const safeCols = Math.max(1, colCount)
  const parsedItems: ParsedPlacement[] = []

  for (let index = 0; index < children.length; index++) {
    const child = children[index]!
    let rowStart: number | string | undefined =
      child.rowStart !== undefined ? child.rowStart : child.row
    let colStart: number | string | undefined =
      child.columnStart !== undefined ? child.columnStart : child.column

    let rowSpan =
      child.rowSpan !== undefined
        ? typeof child.rowSpan === "string"
          ? Number.parseInt(child.rowSpan, 10)
          : child.rowSpan
        : 1
    let colSpan =
      child.columnSpan !== undefined
        ? typeof child.columnSpan === "string"
          ? Number.parseInt(child.columnSpan, 10)
          : child.columnSpan
        : 1

    if (typeof rowStart === "string") rowStart = Number.parseInt(rowStart, 10)
    if (typeof colStart === "string") colStart = Number.parseInt(colStart, 10)
    if (typeof rowStart === "number" && rowStart < 0) {
      rowStart = rowCount + 2 + rowStart
    }
    if (typeof colStart === "number" && colStart < 0) {
      colStart = colCount + 2 + colStart
    }

    if (child.rowEnd !== undefined) {
      let end =
        typeof child.rowEnd === "string"
          ? Number.parseInt(child.rowEnd, 10)
          : child.rowEnd
      if (end < 0) end = rowCount + 2 + end
      if (rowStart !== undefined) {
        rowSpan = end - rowStart
      } else {
        rowStart = end - rowSpan
      }
    }
    if (child.columnEnd !== undefined) {
      let end =
        typeof child.columnEnd === "string"
          ? Number.parseInt(child.columnEnd, 10)
          : child.columnEnd
      if (end < 0) end = colCount + 2 + end
      if (colStart !== undefined) {
        colSpan = end - colStart
      } else {
        colStart = end - colSpan
      }
    }

    rowSpan = Math.max(1, Number.isNaN(rowSpan) ? 1 : rowSpan)
    colSpan = Math.max(1, Number.isNaN(colSpan) ? 1 : colSpan)

    parsedItems.push({
      index,
      key: child.key,
      row:
        rowStart !== undefined && !Number.isNaN(rowStart)
          ? Math.max(0, rowStart - 1)
          : undefined,
      column:
        colStart !== undefined && !Number.isNaN(colStart)
          ? Math.max(0, colStart - 1)
          : undefined,
      rowSpan,
      colSpan,
    })
  }

  const occupied: Record<string, boolean> = Object.create(null)
  const placedByIndex: (GridCell | undefined)[] = new Array(parsedItems.length)

  // CSS Grid §8.5 Step 1: place items with definite row and definite column
  for (const item of parsedItems) {
    if (item.row === undefined || item.column === undefined) continue
    for (let r = item.row; r < item.row + item.rowSpan; r++) {
      for (let c = item.column; c < item.column + item.colSpan; c++) {
        occupied[`${r}:${c}`] = true
      }
    }
    placedByIndex[item.index] = {
      key: item.key,
      row: item.row,
      column: item.column,
      rowSpan: item.rowSpan,
      columnSpan: item.colSpan,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    }
  }

  // CSS Grid §8.5 Step 2: place items locked to a given row
  for (const item of parsedItems) {
    if (item.row === undefined || item.column !== undefined) continue
    const fitSpan = Math.min(item.colSpan, safeCols)
    let chosenCol = 0
    for (
      let colCandidate = 0;
      colCandidate <= safeCols - fitSpan;
      colCandidate++
    ) {
      let free = true
      for (let r = item.row; r < item.row + item.rowSpan && free; r++) {
        for (let c = colCandidate; c < colCandidate + fitSpan; c++) {
          if (occupied[`${r}:${c}`]) {
            free = false
            break
          }
        }
      }
      if (free) {
        chosenCol = colCandidate
        break
      }
      if (colCandidate === safeCols - fitSpan) {
        chosenCol = 0
      }
    }
    for (let r = item.row; r < item.row + item.rowSpan; r++) {
      for (let c = chosenCol; c < chosenCol + item.colSpan; c++) {
        occupied[`${r}:${c}`] = true
      }
    }
    placedByIndex[item.index] = {
      key: item.key,
      row: item.row,
      column: chosenCol,
      rowSpan: item.rowSpan,
      columnSpan: item.colSpan,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    }
  }

  // CSS Grid §8.5 Step 3 & 4: auto-placement cursor for remaining items
  let cursorRow = 0
  let cursorCol = 0
  for (const item of parsedItems) {
    if (placedByIndex[item.index]) continue

    if (item.column !== undefined) {
      if (cursorCol > item.column) {
        cursorRow++
      }
      cursorCol = item.column
      let placedRow = cursorRow
      while (true) {
        let free = true
        for (let r = placedRow; r < placedRow + item.rowSpan && free; r++) {
          for (let c = item.column; c < item.column + item.colSpan; c++) {
            if (occupied[`${r}:${c}`]) {
              free = false
              break
            }
          }
        }
        if (free) break
        placedRow++
      }
      for (let r = placedRow; r < placedRow + item.rowSpan; r++) {
        for (let c = item.column; c < item.column + item.colSpan; c++) {
          occupied[`${r}:${c}`] = true
        }
      }
      cursorRow = placedRow
      cursorCol = item.column + item.colSpan
      if (cursorCol >= safeCols) {
        cursorRow++
        cursorCol = 0
      }
      placedByIndex[item.index] = {
        key: item.key,
        row: placedRow,
        column: item.column,
        rowSpan: item.rowSpan,
        columnSpan: item.colSpan,
        x: 0,
        y: 0,
        width: 0,
        height: 0,
      }
      continue
    }

    const fitSpan = Math.min(item.colSpan, safeCols)
    while (true) {
      if (cursorCol + fitSpan > safeCols) {
        cursorRow++
        cursorCol = 0
      }
      let free = true
      for (let r = cursorRow; r < cursorRow + item.rowSpan && free; r++) {
        for (let c = cursorCol; c < cursorCol + fitSpan; c++) {
          if (occupied[`${r}:${c}`]) {
            free = false
            break
          }
        }
      }
      if (free) break
      cursorCol++
    }

    const placedRow = cursorRow
    const placedCol = cursorCol
    for (let r = placedRow; r < placedRow + item.rowSpan; r++) {
      for (let c = placedCol; c < placedCol + item.colSpan; c++) {
        occupied[`${r}:${c}`] = true
      }
    }
    cursorCol = placedCol + fitSpan
    if (cursorCol >= safeCols) {
      cursorRow++
      cursorCol = 0
    }
    placedByIndex[item.index] = {
      key: item.key,
      row: placedRow,
      column: placedCol,
      rowSpan: item.rowSpan,
      columnSpan: item.colSpan,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    }
  }

  return placedByIndex.filter((cell): cell is GridCell => cell !== undefined)
}
