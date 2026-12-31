import { useRef, useState } from 'react'
import type { Category, Item, Status } from '../engine'
import {
  buildHighlightSegments,
  getStatusKey,
  getStatusLabel,
} from '../utils/segments'
import SkeletonPanels from './SkeletonPanels'

interface ReviewSectionProps {
  hasReviewed: boolean
  isLoading: boolean
  rawText: string
  items: Item[]
  selectedItemId: string | null
  onSelectItem: (itemId: string | null) => void
  onUpdateLabel: (itemId: string, label: string) => void
  onAddManualItem: (input: {
    start: number
    end: number
    category: Category
    status: Status
    label: string
  }) => void
}

const CATEGORIES: Category[] = [
  'page',
  'feature',
  'content',
  'date',
  'owner',
  'limit',
]

const STATUSES: Status[] = ['confirmed', 'unclear', 'missing']

export default function ReviewSection({
  hasReviewed,
  isLoading,
  rawText,
  items,
  selectedItemId,
  onSelectItem,
  onUpdateLabel,
  onAddManualItem,
}: ReviewSectionProps) {
  const quoteRef = useRef<HTMLDivElement>(null)
  const [manualText, setManualText] = useState('')
  const [manualRange, setManualRange] = useState<{
    start: number
    end: number
  } | null>(null)
  const [manualCategory, setManualCategory] = useState<Category>('feature')
  const [manualStatus, setManualStatus] = useState<Status>('confirmed')
  const [manualError, setManualError] = useState<string | null>(null)

  function captureSelection() {
    const sel = window.getSelection()
    const container = quoteRef.current
    if (!sel || sel.isCollapsed || !container || sel.rangeCount === 0) return
    const range = sel.getRangeAt(0)
    if (!container.contains(range.commonAncestorContainer)) return

    const resolveOffset = (node: Node, offset: number): number | null => {
      const el =
        node.nodeType === Node.ELEMENT_NODE
          ? (node as HTMLElement)
          : node.parentElement
      const host = el?.closest('[data-start]') as HTMLElement | null
      if (!host || !container.contains(host)) return null
      const base = Number(host.dataset.start)
      if (Number.isNaN(base)) return null
      const textNode = node.nodeType === Node.TEXT_NODE ? node : null
      if (!textNode) return base
      return base + Math.min(offset, textNode.textContent?.length ?? 0)
    }

    const a = resolveOffset(range.startContainer, range.startOffset)
    const b = resolveOffset(range.endContainer, range.endOffset)
    if (a !== null && b !== null && b > a) {
      const slice = rawText.slice(a, b).trim()
      if (slice) {
        const leading = rawText.slice(a, b).length - rawText.slice(a, b).trimStart().length
        const start = a + leading
        setManualRange({ start, end: start + slice.length })
        setManualText(slice)
        setManualError(null)
        return
      }
    }

    const fallback = sel.toString().trim()
    if (!fallback) return
    const idx = rawText.indexOf(fallback)
    if (idx !== -1) {
      setManualRange({ start: idx, end: idx + fallback.length })
      setManualText(fallback)
      setManualError(null)
    }
  }

  function handleAddManual() {
    const trimmed = manualText.trim()
    if (!trimmed) {
      setManualError('Select a phrase in the message or type one to match.')
      return
    }
    const range =
      manualRange && rawText.slice(manualRange.start, manualRange.end) === trimmed
        ? manualRange
        : (() => {
            const idx = rawText.toLowerCase().indexOf(trimmed.toLowerCase())
            return idx !== -1 ? { start: idx, end: idx + trimmed.length } : null
          })()
    if (!range) {
      setManualError('That phrase does not appear in the message.')
      return
    }
    onAddManualItem({
      start: range.start,
      end: range.end,
      category: manualCategory,
      status: manualStatus,
      label: trimmed,
    })
    setManualText('')
    setManualRange(null)
    setManualError(null)
  }

  const segments = hasReviewed
    ? buildHighlightSegments(rawText, items, selectedItemId)
    : []

  return (
    <section id="review" className="band step-section" data-reveal>
      <div className="container">
        <div className="glass-surface step-glass-card">
          <p className="step-kicker">Step 2</p>
          <h2 className="step-title">Review</h2>

          {isLoading ? (
            <SkeletonPanels variant="review" />
          ) : !hasReviewed ? (
            <p className="empty-state">
              Paste a client message above and select Review request to highlight
              what is confirmed, unclear, or missing.
            </p>
          ) : (
            <div className="panel-merge">
              <p className="step-lead">
                Select a highlighted phrase or a table row to link them. Edit any
                detail label directly.
              </p>
              <div className="review-grid">
                <div className="glass-surface quote-surface">
                  <p className="quote-heading">Original message</p>
                  <div
                    ref={quoteRef}
                    className="client-quote"
                    onMouseUp={captureSelection}
                    onKeyUp={captureSelection}
                  >
                    {segments.map((seg) => {
                      if (seg.kind === 'text') {
                        return (
                          <span key={`t-${seg.start}-${seg.end}`} data-start={seg.start}>
                            {seg.text}
                          </span>
                        )
                      }
                      const statusKey = getStatusKey(seg.item)
                      const statusLabel = getStatusLabel(seg.item)
                      const active = seg.item.id === selectedItemId
                      return (
                        <button
                          key={seg.item.id}
                          type="button"
                          className={`hl hl-${statusKey}${active ? ' hl-active' : ''}`}
                          aria-pressed={active}
                          onClick={() =>
                            onSelectItem(active ? null : seg.item.id)
                          }
                        >
                          <span data-start={seg.start}>{seg.text}</span>
                          <span className={`inline-tag tag-${statusKey}`}>
                            {statusLabel}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="manual-add">
                    <p className="manual-add-title">Add missed text</p>
                    <p className="manual-add-hint">
                      Highlight text above (or type an exact phrase), pick a
                      category and status, then add it.
                    </p>
                    <div className="manual-add-row">
                      <label className="sr-only" htmlFor="manual-phrase">
                        Missed phrase
                      </label>
                      <input
                        id="manual-phrase"
                        type="text"
                        className="field-input"
                        value={manualText}
                        placeholder="Selected phrase"
                        onChange={(e) => {
                          setManualText(e.target.value)
                          setManualRange(null)
                        }}
                      />
                      <label className="sr-only" htmlFor="manual-category">
                        Category
                      </label>
                      <select
                        id="manual-category"
                        className="field-select"
                        value={manualCategory}
                        onChange={(e) =>
                          setManualCategory(e.target.value as Category)
                        }
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <label className="sr-only" htmlFor="manual-status">
                        Status
                      </label>
                      <select
                        id="manual-status"
                        className="field-select"
                        value={manualStatus}
                        onChange={(e) =>
                          setManualStatus(e.target.value as Status)
                        }
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={handleAddManual}
                      >
                        Add
                      </button>
                    </div>
                    {manualError && (
                      <p className="error-msg" role="alert">
                        {manualError}
                      </p>
                    )}
                  </div>
                </div>

                <div className="glass-surface table-wrap">
                  <table className="review-table">
                    <thead>
                      <tr>
                        <th scope="col">Status</th>
                        <th scope="col">Detail</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.length === 0 ? (
                        <tr>
                          <td colSpan={2}>
                            No phrases matched automatically. Select text on the
                            left to add items manually.
                          </td>
                        </tr>
                      ) : (
                        items.map((item) => {
                          const statusKey = getStatusKey(item)
                          const statusLabel = getStatusLabel(item)
                          const active = item.id === selectedItemId
                          return (
                            <tr
                              key={item.id}
                              data-selected={active ? 'true' : undefined}
                              className={
                                active
                                  ? 'review-row review-row-active'
                                  : 'review-row'
                              }
                              onClick={() => onSelectItem(item.id)}
                            >
                              <td>
                                <span
                                  className={`status-badge status-${statusKey}`}
                                >
                                  {statusLabel}
                                </span>
                              </td>
                              <td>
                                <label
                                  className="sr-only"
                                  htmlFor={`detail-${item.id}`}
                                >
                                  Detail for {item.label}
                                </label>
                                <input
                                  id={`detail-${item.id}`}
                                  type="text"
                                  className="detail-input"
                                  value={item.label}
                                  onFocus={() => onSelectItem(item.id)}
                                  onChange={(e) =>
                                    onUpdateLabel(item.id, e.target.value)
                                  }
                                />
                                <span className="row-category">
                                  {item.category}
                                </span>
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
