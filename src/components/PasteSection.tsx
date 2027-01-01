import type { FormEvent, RefObject } from 'react'
import { MAX_INPUT_LENGTH } from '../engine'

interface PasteSectionProps {
  draftText: string
  error: string | null
  textareaRef: RefObject<HTMLTextAreaElement | null>
  onDraftChange: (value: string) => void
  onSubmit: () => void
}

export default function PasteSection({
  draftText,
  error,
  textareaRef,
  onDraftChange,
  onSubmit,
}: PasteSectionProps) {
  const overLimit = draftText.length > MAX_INPUT_LENGTH

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    onSubmit()
  }

  return (
    <section id="paste" className="band step-section" data-reveal>
      <div className="container">
        <div className="glass-surface step-glass-card">
          <p className="step-kicker">Step 1</p>
          <h2 className="step-title">Paste</h2>
          <p className="step-lead">
            Drop in the client&rsquo;s email, WhatsApp, or brief snippet.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <label className="paste-label" htmlFor="client-message-input">
              Client message
            </label>
            <textarea
              id="client-message-input"
              ref={textareaRef}
              className="paste-textarea"
              value={draftText}
              onChange={(e) => onDraftChange(e.target.value)}
              placeholder="Paste what the client sent you..."
              aria-invalid={error !== null || overLimit}
              aria-describedby={
                error ? 'paste-meta-info paste-error' : 'paste-meta-info'
              }
            />

            <div className="paste-meta" id="paste-meta-info">
              <div className="paste-actions">
                <button type="submit" className="btn btn-primary">
                  Review request
                </button>
                <span className="privacy-note">Stays in this tab</span>
              </div>
              <span
                className={overLimit ? 'char-count char-count-over' : 'char-count'}
              >
                {draftText.length.toLocaleString()} /{' '}
                {MAX_INPUT_LENGTH.toLocaleString()} characters
              </span>
            </div>

            {error && (
              <p id="paste-error" className="error-msg" role="alert">
                {error}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  )
}
