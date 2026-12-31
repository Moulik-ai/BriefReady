import type { Item } from '../engine'

export type TextSegment =
  | { kind: 'text'; start: number; end: number; text: string }
  | { kind: 'item'; start: number; end: number; text: string; item: Item }

/** Turn rawText + sourced items into ordered, non-overlapping render segments. */
export function buildHighlightSegments(
  rawText: string,
  items: Item[],
  activeItemId: string | null,
): TextSegment[] {
  const candidates = items
    .filter(
      (item): item is Item & { source: { start: number; end: number } } =>
        item.source !== null &&
        item.source.start >= 0 &&
        item.source.end > item.source.start &&
        item.source.end <= rawText.length,
    )
    .sort((a, b) => {
      const aActive = a.id === activeItemId ? 1 : 0
      const bActive = b.id === activeItemId ? 1 : 0
      if (bActive !== aActive) return bActive - aActive
      const lenDiff =
        b.source.end - b.source.start - (a.source.end - a.source.start)
      if (lenDiff !== 0) return lenDiff
      return a.source.start - b.source.start
    })

  const accepted: (Item & { source: { start: number; end: number } })[] = []
  for (const cand of candidates) {
    const overlaps = accepted.some(
      (ex) => cand.source.start < ex.source.end && cand.source.end > ex.source.start,
    )
    if (!overlaps) accepted.push(cand)
  }

  accepted.sort((a, b) => a.source.start - b.source.start)

  const segments: TextSegment[] = []
  let cursor = 0
  for (const item of accepted) {
    if (item.source.start > cursor) {
      segments.push({
        kind: 'text',
        start: cursor,
        end: item.source.start,
        text: rawText.slice(cursor, item.source.start),
      })
    }
    segments.push({
      kind: 'item',
      start: item.source.start,
      end: item.source.end,
      text: rawText.slice(item.source.start, item.source.end),
      item,
    })
    cursor = item.source.end
  }

  if (cursor < rawText.length) {
    segments.push({
      kind: 'text',
      start: cursor,
      end: rawText.length,
      text: rawText.slice(cursor),
    })
  }

  return segments
}

export function getStatusLabel(item: Item): string {
  if (item.excluded) return 'Excluded'
  if (item.approved) return 'Approved'
  if (item.status === 'confirmed') return 'Confirmed'
  if (item.status === 'unclear') return 'Unclear'
  return 'Missing'
}

export function getStatusKey(
  item: Item,
): 'confirmed' | 'unclear' | 'missing' | 'excluded' {
  if (item.excluded) return 'excluded'
  if (item.approved || item.status === 'confirmed') return 'confirmed'
  if (item.status === 'unclear') return 'unclear'
  return 'missing'
}
