import type { CssGridOptions } from "../types"

export interface BuildTrackSizesInput {
  template: string | undefined
  containerSize: number | undefined
  gap: number
  isWidth: boolean
  crossTrackCount: number
  children: CssGridOptions["children"]
}

export function buildTrackSizes({
  template,
  containerSize,
  gap,
  isWidth,
  crossTrackCount,
  children,
}: BuildTrackSizesInput): number[] {
  if (!template) return []

  const expanded = template.replace(
    /repeat\((\d+),\s*([^)]+)\)/g,
    (_, count, tokenText) =>
      Array(Number(count)).fill(String(tokenText).trim()).join(" "),
  )
  const tokens = expanded.trim().split(/\s+/).filter(Boolean)
  const trackCount = tokens.length
  if (trackCount === 0) return []

  if (containerSize == null) {
    const sizes = new Array<number>(trackCount).fill(0)
    let autoCursor = 0

    for (const child of children) {
      const rawSpan = isWidth ? child.columnSpan : child.rowSpan
      const span =
        typeof rawSpan === "number"
          ? rawSpan
          : rawSpan
            ? Number.parseInt(String(rawSpan), 10)
            : 1
      const safeSpan = Math.max(1, Number.isNaN(span) ? 1 : span)
      const rawContent = isWidth ? child.contentWidth : child.contentHeight
      const contentPx =
        rawContent === undefined
          ? 0
          : typeof rawContent === "number"
            ? rawContent
            : Number.parseFloat(rawContent) || 0
      const sizePerTrack = contentPx / safeSpan

      let startIdx: number | undefined
      if (isWidth) {
        if (child.columnStart !== undefined || child.column !== undefined) {
          startIdx =
            Number.parseInt(String(child.columnStart ?? child.column), 10) - 1
        }
      } else if (child.rowStart !== undefined || child.row !== undefined) {
        startIdx = Number.parseInt(String(child.rowStart ?? child.row), 10) - 1
      }

      if (startIdx === undefined || Number.isNaN(startIdx)) {
        startIdx = isWidth
          ? autoCursor % trackCount
          : Math.floor(autoCursor / Math.max(1, crossTrackCount))
        autoCursor += safeSpan
      }

      for (let i = 0; i < safeSpan && startIdx + i < trackCount; i++) {
        if (startIdx + i >= 0) {
          sizes[startIdx + i] = Math.max(sizes[startIdx + i]!, sizePerTrack)
        }
      }
    }

    for (let idx = 0; idx < tokens.length; idx++) {
      const tok = tokens[idx]!
      if (tok === "auto" || tok.endsWith("fr")) continue
      if (tok.endsWith("%")) {
        sizes[idx] = 0
      } else if (tok.endsWith("em")) {
        sizes[idx] = Number.parseFloat(tok) * 16
      } else {
        const parsed = Number.parseFloat(tok)
        sizes[idx] = Number.isNaN(parsed) ? 0 : parsed
      }
    }
    return sizes
  }

  const sizeForTracks = containerSize - gap * (trackCount - 1)
  let sumFixed = 0
  let totalFr = 0
  const parsedTracks: (number | { fr: number })[] = []

  for (const token of tokens) {
    if (token === "auto") {
      parsedTracks.push({ fr: 1 })
      totalFr += 1
    } else if (token.endsWith("fr")) {
      const fr = Number.parseFloat(token)
      parsedTracks.push({ fr })
      totalFr += fr
    } else if (token.endsWith("%")) {
      const px = (sizeForTracks * Number.parseFloat(token)) / 100
      parsedTracks.push(px)
      sumFixed += px
    } else if (token.endsWith("em")) {
      const px = Number.parseFloat(token) * 16
      parsedTracks.push(px)
      sumFixed += px
    } else {
      const parsed = Number.parseFloat(token)
      const px = Number.isNaN(parsed) ? 0 : parsed
      parsedTracks.push(px)
      sumFixed += px
    }
  }

  const free = Math.max(sizeForTracks - sumFixed, 0)
  return parsedTracks.map((entry) =>
    typeof entry === "number"
      ? entry
      : totalFr > 0
        ? (free / totalFr) * entry.fr
        : 0,
  )
}
