import { useRef, useState } from 'react'
import './App.css'
import AskSection from './components/AskSection'
import BriefSection from './components/BriefSection'
import PasteSection from './components/PasteSection'
import ReviewSection from './components/ReviewSection'
import type { Category, EngineState, ProposedChange, Status } from './engine'
import {
  SAMPLE_MESSAGE,
  addManualItem,
  analyzeRequest,
  applyProposedChange,
  deriveBrief,
  moveQuestion,
  reanalyzeWithText,
  updateItem,
  validateInput,
} from './engine'

const EMPTY_STATE: EngineState = {
  rawText: '',
  items: [],
  questions: [],
  questionOrder: [],
}

export default function App() {
  const [draftText, setDraftText] = useState('')
  const [pasteError, setPasteError] = useState<string | null>(null)
  const [hasReviewed, setHasReviewed] = useState(false)
  const [exampleLoaded, setExampleLoaded] = useState(false)
  const [engineState, setEngineState] = useState<EngineState>(EMPTY_STATE)
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [briefDraft, setBriefDraft] = useState<string | null>(null)
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set())
  const [liveAnnouncement, setLiveAnnouncement] = useState('')
  const pasteInputRef = useRef<HTMLTextAreaElement>(null)

  const derived = deriveBrief(engineState)

  function scrollToSection(id: string) {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
  }

  function handlePasteFocus() {
    scrollToSection('paste')
    window.setTimeout(() => pasteInputRef.current?.focus(), 180)
  }

  function handleReviewSubmit() {
    const error = validateInput(draftText)
    if (error) {
      setPasteError(error)
      return
    }
    setPasteError(null)
    const nextState = hasReviewed
      ? reanalyzeWithText(engineState, draftText)
      : analyzeRequest(draftText)
    setEngineState(nextState)
    setHasReviewed(true)
    setExampleLoaded(draftText.trim() === SAMPLE_MESSAGE)
    setSelectedItemId(null)
    setBriefDraft(null)
    setCheckedIds(new Set())
    setLiveAnnouncement(
      `Reviewed request: ${nextState.items.length} details found and ${nextState.questions.length} open questions.`,
    )
    scrollToSection('review')
  }

  function handleLoadExample() {
    setDraftText(SAMPLE_MESSAGE)
    setPasteError(null)
    const nextState = analyzeRequest(SAMPLE_MESSAGE)
    setEngineState(nextState)
    setHasReviewed(true)
    setExampleLoaded(true)
    setSelectedItemId(null)
    setBriefDraft(null)
    setCheckedIds(new Set())
    setLiveAnnouncement(
      `Loaded football academy example: ${nextState.items.length} details found and ${nextState.questions.length} open questions.`,
    )
    scrollToSection('review')
  }

  function handleReset() {
    setDraftText('')
    setPasteError(null)
    setHasReviewed(false)
    setExampleLoaded(false)
    setEngineState(EMPTY_STATE)
    setSelectedItemId(null)
    setBriefDraft(null)
    setCheckedIds(new Set())
    setLiveAnnouncement('Cleared message, review table, questions, and brief.')
    scrollToSection('top')
  }

  function handleUpdateLabel(itemId: string, label: string) {
    setEngineState((prev) => updateItem(prev, itemId, { label }))
    setBriefDraft(null)
  }

  function handleAddManualItem(input: {
    start: number
    end: number
    category: Category
    status: Status
    label: string
  }) {
    setEngineState((prev) => addManualItem(prev, input))
    setBriefDraft(null)
  }

  function handleMoveQuestion(questionId: string, direction: 'up' | 'down') {
    setEngineState((prev) => moveQuestion(prev, questionId, direction))
  }

  function handleApproveChange(proposal: ProposedChange) {
    setEngineState((prev) => applyProposedChange(prev, proposal))
    setBriefDraft(null)
    setLiveAnnouncement(`Approved change: ${proposal.summary}`)
  }

  function handleToggleCheck(itemId: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev)
      if (next.has(itemId)) next.delete(itemId)
      else next.add(itemId)
      return next
    })
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="wordmark">
            <span className="wordmark-mark">Brief</span>Ready
          </a>
          <nav aria-label="Page sections" className="header-nav">
            <ul className="nav-links">
              <li>
                <a href="#paste">Paste</a>
              </li>
              <li>
                <a href="#review">Review</a>
              </li>
              <li>
                <a href="#ask">Ask</a>
              </li>
              <li>
                <a href="#brief">Brief</a>
              </li>
            </ul>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleReset}
            >
              Reset
            </button>
          </nav>
        </div>
      </header>

      <main id="main">
        <section id="top" className="band band-blue hero-band">
          <div className="container hero-grid">
            <div>
              <h1 className="hero-title">What did the client actually ask for?</h1>
              <p className="hero-sub">
                Turn a client message into an editable brief, a checklist and the
                questions worth asking.
              </p>
              <div className="hero-actions">
                <a
                  href="#paste"
                  className="btn btn-yellow"
                  onClick={(e) => {
                    e.preventDefault()
                    handlePasteFocus()
                  }}
                >
                  Paste a message
                </a>
                <button
                  type="button"
                  className="btn btn-outline-light"
                  onClick={handleLoadExample}
                >
                  Try the academy example
                </button>
              </div>
            </div>

            <aside className="hero-note" aria-label="Sample client message">
              <p className="hero-note-kicker">Sample request</p>
              <p className="hero-note-quote">
                “We need a{' '}
                <span className="note-hl note-hl-confirmed">
                  one-page site for our football academy
                </span>
                <span className="inline-tag tag-confirmed">Confirmed</span>.{' '}
                <span className="note-hl note-hl-confirmed">
                  Show the training schedule
                </span>
                <span className="inline-tag tag-confirmed">Confirmed</span> and let
                parents{' '}
                <span className="note-hl note-hl-unclear">book a trial</span>
                <span className="inline-tag tag-unclear">Unclear</span>.{' '}
                <span className="note-hl note-hl-confirmed">
                  I&rsquo;ll send the photos
                </span>
                <span className="inline-tag tag-confirmed">Confirmed</span>. Can we
                go live{' '}
                <span className="note-hl note-hl-unclear">ASAP</span>
                <span className="inline-tag tag-unclear">Unclear</span>?”
              </p>
              <div className="hero-note-legend">
                <span className="tag-confirmed">Confirmed: ready to quote</span>
                <span className="tag-unclear">Unclear: ask first</span>
              </div>
            </aside>
          </div>
        </section>

        <PasteSection
          draftText={draftText}
          error={pasteError}
          textareaRef={pasteInputRef}
          onDraftChange={(val) => {
            setDraftText(val)
            if (pasteError) setPasteError(null)
          }}
          onSubmit={handleReviewSubmit}
        />

        <ReviewSection
          hasReviewed={hasReviewed}
          rawText={engineState.rawText}
          items={engineState.items}
          selectedItemId={selectedItemId}
          onSelectItem={setSelectedItemId}
          onUpdateLabel={handleUpdateLabel}
          onAddManualItem={handleAddManualItem}
        />

        <AskSection
          hasReviewed={hasReviewed}
          exampleLoaded={exampleLoaded}
          state={engineState}
          questions={derived.questions}
          onMoveQuestion={handleMoveQuestion}
          onApproveChange={handleApproveChange}
        />

        <BriefSection
          hasReviewed={hasReviewed}
          derived={derived}
          briefDraft={briefDraft}
          checkedIds={checkedIds}
          onBriefDraftChange={setBriefDraft}
          onToggleCheck={handleToggleCheck}
        />

        <section id="faq" className="band band-paper step-section">
          <div className="container">
            <p className="step-kicker">FAQ</p>
            <h2 className="step-title">Common questions</h2>
            <div className="faq-list">
              <details className="faq-item">
                <summary className="faq-summary">
                  Does my message leave the browser?
                </summary>
                <p className="faq-answer">
                  No. Analysis runs directly in this tab using local rules. Nothing is
                  saved to storage or sent to a server.
                </p>
              </details>
              <details className="faq-item">
                <summary className="faq-summary">What can it read?</summary>
                <p className="faq-answer">
                  Plain English website requests up to 4,000 characters: pages,
                  features, content, launch dates, owners, exclusions, and limits.
                </p>
              </details>
              <details className="faq-item">
                <summary className="faq-summary">What if it misses something?</summary>
                <p className="faq-answer">
                  Select any missed phrase inside Step 2, pick its category and
                  status, and add it directly to your review table and brief.
                </p>
              </details>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <p className="footer-text">BriefReady by BuildOps</p>
        </div>
      </footer>
    </div>
  )
}
