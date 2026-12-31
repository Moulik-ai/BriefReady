import type { FormEvent, RefObject } from 'react'
import { MAX_INPUT_LENGTH } from '../engine'

interface PasteSectionProps {
  draftText: string
  error: string | null
  textareaRef: RefObject<HTMLTextAreaElement | null>
  onDraftChange: (value: string) => void
  onSubmit: () => void
  onLoadExample: () => void
}

export default function PasteSection({
  draftText,
  error,
  textareaRef,
  onDraftChange,
  onSubmit,
  onLoadExample,
}: PasteSectionProps) {
  const overLimit = draftText.length > MAX_INPUT_LENGTH

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    onSubmit()
  }

  return (
    <section id="paste" className="glass-surface pane" data-reveal>
      <div className="pane-head">
        <h2 className="step-title">Paste</h2>
        <span className="step-kicker">Step 1</span>
      </div>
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
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onLoadExample}
            >
              Load example
            </button>
          </div>
          <div className="paste-footer-row">
            <span className="privacy-note">Stays in this tab</span>
            <span
              className={overLimit ? 'char-count char-count-over' : 'char-count'}
            >
              {draftText.length.toLocaleString()} /{' '}
              {MAX_INPUT_LENGTH.toLocaleString()} chars
            </span>
          </div>
        </div>

        {error && (
          <p id="paste-error" className="error-msg" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  )
}
