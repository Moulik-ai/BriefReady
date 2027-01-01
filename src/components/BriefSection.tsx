import { useState } from 'react'
import type { DerivedBrief } from '../engine'
import { formatBriefText, formatChecklistText } from '../engine'
import { copyToClipboard } from '../utils/clipboard'
import CopyFallback from './CopyFallback'
import SkeletonPanels from './SkeletonPanels'

interface BriefSectionProps {
  hasReviewed: boolean
  isLoading: boolean
  derived: DerivedBrief
  briefDraft: string | null
  checkedIds: ReadonlySet<string>
  onBriefDraftChange: (value: string | null) => void
  onToggleCheck: (itemId: string) => void
}

export default function BriefSection({
  hasReviewed,
  isLoading,
  derived,
  briefDraft,
  checkedIds,
  onBriefDraftChange,
  onToggleCheck,
}: BriefSectionProps) {
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null)
  const [fallback, setFallback] = useState<{ label: string; text: string } | null>(
    null,
  )

  const briefValue = briefDraft ?? formatBriefText(derived)

  async function handleCopy(label: string, text: string) {
    setFallback(null)
    const ok = await copyToClipboard(text)
    if (ok) {
      setCopyFeedback(`Copied ${label}.`)
      window.setTimeout(() => setCopyFeedback(null), 2000)
    } else {
      setCopyFeedback(null)
      setFallback({ label, text })
    }
  }

  return (
    <section id="brief" className="band step-section" data-reveal>
      <div className="container">
        <div className="glass-surface step-glass-card">
          <p className="step-kicker">Step 4</p>
          <h2 className="step-title">Brief</h2>

          {isLoading ? (
            <SkeletonPanels variant="brief" />
          ) : !hasReviewed ? (
            <p className="empty-state">
              Your editable brief and delivery checklist appear here after review.
            </p>
          ) : (
            <div className="panel-merge">
              <p className="step-lead">
                Only confirmed or approved, non-excluded items enter the
                checklist.
              </p>

              <div className="brief-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleCopy('brief', briefValue)}
                >
                  Copy brief
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() =>
                    handleCopy(
                      'checklist',
                      formatChecklistText(derived, checkedIds),
                    )
                  }
                >
                  Copy checklist
                </button>
                {briefDraft !== null && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onBriefDraftChange(null)}
                  >
                    Sync from review
                  </button>
                )}
                {copyFeedback && (
                  <span className="copy-status" role="status" aria-live="polite">
                    {copyFeedback}
                  </span>
                )}
              </div>

              {fallback && (
                <CopyFallback
                  label={fallback.label}
                  text={fallback.text}
                  onDismiss={() => setFallback(null)}
                />
              )}

              <div className="brief-grid">
                <div>
                  <h3 className="brief-heading">Editable brief</h3>
                  <label className="sr-only" htmlFor="editable-brief-text">
                    Editable brief
                  </label>
                  <textarea
                    id="editable-brief-text"
                    className="brief-textarea"
                    value={briefValue}
                    onChange={(e) => onBriefDraftChange(e.target.value)}
                  />
                </div>

                <div>
                  <h3 className="brief-heading">Checklist</h3>
                  {derived.checklist.length === 0 ? (
                    <p className="empty-state">
                      No confirmed deliverables yet. Confirm items in Review or
                      approve a reply above.
                    </p>
                  ) : (
                    <ul className="checklist">
                      {derived.checklist.map((item) => {
                        const checked = checkedIds.has(item.id)
                        return (
                          <li key={item.id} className="checklist-item">
                            <label className="checklist-label">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => onToggleCheck(item.id)}
                              />
                              <span
                                className={checked ? 'checklist-checked' : undefined}
                              >
                                {item.label}
                              </span>
                            </label>
                          </li>
                        )
                      })}
                    </ul>
                  )}

                  <div className="tbc-section">
                    <h3 className="brief-heading">To be confirmed</h3>
                    {derived.toBeConfirmed.length === 0 ? (
                      <p className="privacy-note">Nothing left to confirm.</p>
                    ) : (
                      <ul className="tbc-list">
                        {derived.toBeConfirmed.map((item) => (
                          <li key={item.id} className="tbc-item">
                            <span>{item.label}</span>
                            <span
                              className={`status-badge status-${item.status}`}
                            >
                              {item.status === 'missing' ? 'Missing' : 'Unclear'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {derived.excluded.length > 0 && (
                    <div className="tbc-section">
                      <h3 className="brief-heading">Excluded</h3>
                      <ul className="tbc-list">
                        {derived.excluded.map((item) => (
                          <li key={item.id} className="tbc-item">
                            <span>{item.label}</span>
                            <span className="status-badge status-excluded">
                              Excluded
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
