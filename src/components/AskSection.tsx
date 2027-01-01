import { useRef, useState } from 'react'
import type {
  BookingChoice,
  EngineState,
  ProposedChange,
  Question,
} from '../engine'
import {
  SAMPLE_REPLIES,
  isBookingQuestion,
  proposeReplyChange,
} from '../engine'
import { copyToClipboard } from '../utils/clipboard'
import CopyFallback from './CopyFallback'
import SkeletonPanels from './SkeletonPanels'

interface AskSectionProps {
  hasReviewed: boolean
  isLoading: boolean
  exampleLoaded: boolean
  state: EngineState
  questions: Question[]
  onMoveQuestion: (questionId: string, direction: 'up' | 'down') => void
  onApproveChange: (proposal: ProposedChange) => void
}

export default function AskSection({
  hasReviewed,
  isLoading,
  exampleLoaded,
  state,
  questions,
  onMoveQuestion,
  onApproveChange,
}: AskSectionProps) {
  const replyInputRef = useRef<HTMLTextAreaElement>(null)
  const [selectedQuestionId, setSelectedQuestionId] = useState('')
  const [bookingChoice, setBookingChoice] = useState<BookingChoice>('other')
  const [replyText, setReplyText] = useState('')
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null)
  const [fallback, setFallback] = useState<{ label: string; text: string } | null>(
    null,
  )

  const activeQuestion =
    questions.find((q) => q.id === selectedQuestionId) ?? questions[0] ?? null

  const booking = activeQuestion ? isBookingQuestion(activeQuestion) : false

  const proposal = activeQuestion
    ? proposeReplyChange(state, {
        questionId: activeQuestion.id,
        bookingChoice: booking ? bookingChoice : undefined,
        text: replyText,
      })
    : null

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

  function handleSelectPreset(choice: BookingChoice, text: string) {
    setBookingChoice(choice)
    setReplyText(text)
  }

  function handleApprove() {
    if (!proposal) return
    onApproveChange(proposal)
    setReplyText('')
    setBookingChoice('other')
  }

  return (
    <section id="ask" className="band step-section" data-reveal>
      <div className="container">
        <div className="glass-surface step-glass-card">
          <p className="step-kicker">Step 3</p>
          <h2 className="step-title">Ask</h2>

          {isLoading ? (
            <SkeletonPanels variant="ask" />
          ) : !hasReviewed ? (
            <p className="empty-state">
              Open questions appear here once a message has been reviewed.
            </p>
          ) : questions.length === 0 ? (
            <p className="empty-state panel-merge">
              No open questions remaining. Check your brief and checklist below.
            </p>
          ) : (
            <div className="panel-merge">
              <p className="step-lead">
                Ranked by how many tasks each answer affects, then deadline risk.
                Reorder to suit your call.
              </p>

              <div className="ask-toolbar">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleCopy('top question', questions[0].text)}
                >
                  Copy top question
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() =>
                    handleCopy(
                      'all questions',
                      questions.map((q, i) => `${i + 1}. ${q.text}`).join('\n'),
                    )
                  }
                >
                  Copy all
                </button>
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

              <ol className="question-list">
                {questions.map((q, index) => (
                  <li key={q.id} className="question-item">
                    <div className="question-head">
                      <div className="question-title-group">
                        <span className="question-rank">{index + 1}.</span>
                        <div>
                          <p className="question-text">{q.text}</p>
                          <p className="question-weights">
                            Tasks affected: {q.tasksAffected} · Deadline risk:{' '}
                            {q.deadlineRisk}
                          </p>
                        </div>
                      </div>
                      <div className="question-controls">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={index === 0}
                          aria-label={`Move question ${index + 1} up`}
                          onClick={() => onMoveQuestion(q.id, 'up')}
                        >
                          Move up
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={index === questions.length - 1}
                          aria-label={`Move question ${index + 1} down`}
                          onClick={() => onMoveQuestion(q.id, 'down')}
                        >
                          Move down
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setSelectedQuestionId(q.id)
                            setReplyText('')
                            setBookingChoice('other')
                            window.setTimeout(() => replyInputRef.current?.focus(), 0)
                          }}
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>

              {activeQuestion && (
                <div className="reply-panel">
                  <h3 className="reply-title">Client replied</h3>
                  <p className="reply-sub">
                    Enter what the client answered. Nothing changes in your brief
                    until you click Approve.
                  </p>

                  <div className="reply-field">
                    <label className="reply-label" htmlFor="reply-question-select">
                      Question answered
                    </label>
                    <select
                      id="reply-question-select"
                      className="field-select"
                      value={activeQuestion.id}
                      onChange={(e) => {
                        setSelectedQuestionId(e.target.value)
                        setReplyText('')
                        setBookingChoice('other')
                      }}
                    >
                      {questions.map((q, i) => (
                        <option key={q.id} value={q.id}>
                          {i + 1}. {q.text}
                        </option>
                      ))}
                    </select>
                  </div>

                  {booking && (
                    <>
                      <fieldset className="booking-radios">
                        <legend className="reply-label">Booking option</legend>
                        <label className="booking-option">
                          <input
                            type="radio"
                            name="booking-choice"
                            value="callback"
                            checked={bookingChoice === 'callback'}
                            onChange={() => setBookingChoice('callback')}
                          />
                          Request a callback
                        </label>
                        <label className="booking-option">
                          <input
                            type="radio"
                            name="booking-choice"
                            value="live"
                            checked={bookingChoice === 'live'}
                            onChange={() => setBookingChoice('live')}
                          />
                          Reserve a slot
                        </label>
                        <label className="booking-option">
                          <input
                            type="radio"
                            name="booking-choice"
                            value="other"
                            checked={bookingChoice === 'other'}
                            onChange={() => setBookingChoice('other')}
                          />
                          Something else
                        </label>
                      </fieldset>

                      {exampleLoaded && (
                        <div className="preset-row">
                          <span className="privacy-note">Try preset reply:</span>
                          {SAMPLE_REPLIES.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() =>
                                handleSelectPreset(
                                  preset.bookingChoice,
                                  preset.text,
                                )
                              }
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  <div className="reply-field">
                    <label className="reply-label" htmlFor="client-reply-text">
                      {booking ? 'Client reply note' : 'Typed answer'}
                    </label>
                    <textarea
                      id="client-reply-text"
                      ref={replyInputRef}
                      className="reply-textarea"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={
                        booking
                          ? 'Optional note for callback or slot booking, or type what else they want...'
                          : 'Type the client’s answer...'
                      }
                    />
                  </div>

                  {proposal && (
                    <div className="proposal-box" role="region" aria-label="Proposed change">
                      <p className="proposal-title">Proposed change</p>
                      <p>{proposal.summary}</p>
                      {(proposal.addItems.length > 0 ||
                        proposal.replaceWithItem) && (
                        <ul className="proposal-list">
                          {proposal.replaceWithItem && (
                            <li>Update: {proposal.replaceWithItem.label}</li>
                          )}
                          {proposal.addItems.map((draft, i) => (
                            <li key={`${draft.label}-${i}`}>
                              Add ({draft.status}): {draft.label}
                            </li>
                          ))}
                          {proposal.addQuestions.map((nq) => (
                            <li key={nq.id}>Ask next: {nq.text}</li>
                          ))}
                        </ul>
                      )}
                      <div className="proposal-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={handleApprove}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setReplyText('')
                            setBookingChoice('other')
                          }}
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
