import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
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
import { useLiveSpotlight } from './utils/useLiveSpotlight'
import { useScrollMotion } from './utils/useScrollMotion'

type ThemeMode = 'light' | 'dark' | 'knight'

const THEME_OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'knight', label: 'Knight' },
]

const EMPTY_STATE: EngineState = {
  rawText: '',
  items: [],
  questions: [],
  questionOrder: [],
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>('light')
  const [themePulse, setThemePulse] = useState(false)
  const [draftText, setDraftText] = useState('')
  const [pasteError, setPasteError] = useState<string | null>(null)
  const [hasReviewed, setHasReviewed] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [exampleLoaded, setExampleLoaded] = useState(false)
  const [engineState, setEngineState] = useState<EngineState>(EMPTY_STATE)
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [briefDraft, setBriefDraft] = useState<string | null>(null)
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set())
  const [liveAnnouncement, setLiveAnnouncement] = useState('')

  const pasteInputRef = useRef<HTMLTextAreaElement>(null)
  const analyzeTimerRef = useRef<number | null>(null)
  const themeTimerRef = useRef<number | null>(null)

  useLiveSpotlight(theme)
  const { scrollProgress, scrollY, activeSection } = useScrollMotion()
  const derived = deriveBrief(engineState)

  const unclearCount = engineState.items.filter(
    (i) => !i.excluded && i.status === 'unclear' && !i.approved,
  ).length
  const missingCount = engineState.items.filter(
    (i) => !i.excluded && i.status === 'missing' && !i.approved,
  ).length

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    return () => {
      if (analyzeTimerRef.current !== null) {
        window.clearTimeout(analyzeTimerRef.current)
      }
      if (themeTimerRef.current !== null) {
        window.clearTimeout(themeTimerRef.current)
      }
    }
  }, [])

  function prefersReducedMotion(): boolean {
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  }

  function scrollToSection(id: string) {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  function handleGlassPointerMove(e: PointerEvent<HTMLElement>) {
    if (prefersReducedMotion()) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100
    e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`)
    e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`)
  }

  function handleThemeChange(next: ThemeMode) {
    if (next === theme) return
    setTheme(next)
    setLiveAnnouncement(`Switched theme to ${next} mode.`)
    if (!prefersReducedMotion()) {
      setThemePulse(false)
      window.requestAnimationFrame(() => setThemePulse(true))
      if (themeTimerRef.current !== null) {
        window.clearTimeout(themeTimerRef.current)
      }
      themeTimerRef.current = window.setTimeout(() => setThemePulse(false), 400)
    }
  }

  function runWithTransition(nextState: EngineState, isExample: boolean, note: string) {
    if (analyzeTimerRef.current !== null) {
      window.clearTimeout(analyzeTimerRef.current)
    }
    setSelectedItemId(null)
    setBriefDraft(null)
    setCheckedIds(new Set())
    setExampleLoaded(isExample)
    scrollToSection('review')

    if (prefersReducedMotion()) {
      setEngineState(nextState)
      setHasReviewed(true)
      setIsAnalyzing(false)
      setLiveAnnouncement(note)
      return
    }

    setIsAnalyzing(true)
    setLiveAnnouncement('Analysing message.')
    analyzeTimerRef.current = window.setTimeout(() => {
      setEngineState(nextState)
      setHasReviewed(true)
      setIsAnalyzing(false)
      setLiveAnnouncement(note)
    }, 440)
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
    runWithTransition(
      nextState,
      draftText.trim() === SAMPLE_MESSAGE,
      `Reviewed request: ${nextState.items.length} details found and ${nextState.questions.length} open questions.`,
    )
  }

  function handleLoadExample() {
    setDraftText(SAMPLE_MESSAGE)
    setPasteError(null)
    const nextState = analyzeRequest(SAMPLE_MESSAGE)
    runWithTransition(
      nextState,
      true,
      `Loaded football academy example: ${nextState.items.length} details found and ${nextState.questions.length} open questions.`,
    )
  }

  function handleReset() {
    if (analyzeTimerRef.current !== null) {
      window.clearTimeout(analyzeTimerRef.current)
    }
    setDraftText('')
    setPasteError(null)
    setHasReviewed(false)
    setIsAnalyzing(false)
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

  const navItems = [
    { id: 'paste', label: 'Paste', count: draftText.length > 0 ? 1 : 0 },
    { id: 'review', label: 'Review', count: engineState.items.length },
    { id: 'ask', label: 'Ask', count: derived.questions.length },
    { id: 'brief', label: 'Brief', count: derived.checklist.length },
  ]

  const shellStyle = { '--scroll-y': `${scrollY}px` } as CSSProperties

  return (
    <div
      className="app-shell"
      data-theme-transition={themePulse ? 'true' : undefined}
      style={shellStyle}
    >
      <div className="ambient-canvas" aria-hidden="true">
        <div className="aurora-layer aurora-a" />
        <div className="aurora-layer aurora-b" />
        <div className="live-spotlight" />
        <div className="ambient-orb orb-1" />
        <div className="ambient-orb orb-2" />
        <div className="ambient-orb orb-3" />
        <div className="ambient-grid" />
      </div>
      <div className="live-reflection" aria-hidden="true" />

      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      <header className="site-header">
        <div className="header-inner">
          <a href="#top" className="wordmark">
            <span className="wordmark-mark">Brief</span>Ready
          </a>

          <nav aria-label="Page sections" className="header-nav">
            <ul className="nav-links">
              {navItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={activeSection === item.id ? 'nav-active' : undefined}
                  >
                    {item.label}
                    {hasReviewed && item.count > 0 && (
                      <span className="nav-count">{item.count}</span>
                    )}
                  </a>
                </li>
              ))}
            </ul>

            <div className="theme-switch" role="group" aria-label="Color theme">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={theme === opt.id}
                  className={
                    theme === opt.id ? 'theme-btn theme-btn-active' : 'theme-btn'
                  }
                  onClick={() => handleThemeChange(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleReset}
            >
              Reset
            </button>
          </nav>
        </div>
        <div className="scroll-progress-track" aria-hidden="true">
          <div
            className="scroll-progress-bar"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      </header>

      <main id="main" className="workspace-main">
        <section id="top" className="hero-strip">
          <div
            className="hero-glass"
            onPointerMove={handleGlassPointerMove}
          >
            <div>
              <div className="hero-top-row">
                <span className="hero-badge">
                  <span className="hero-dot" aria-hidden="true" />
                  Client-side only · Zero storage
                </span>
              </div>
              <h1 className="hero-title">What did the client actually ask for?</h1>
              <p className="hero-sub">
                Turn a client message into an editable brief, a checklist and the
                questions worth asking.
              </p>
            </div>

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

            <div className="metrics-strip" aria-label="Live request summary">
              <div className="metric-cell">
                <p className="metric-value">{derived.confirmed.length}</p>
                <p className="metric-label">Confirmed</p>
              </div>
              <div className="metric-cell">
                <p className="metric-value">{unclearCount}</p>
                <p className="metric-label">Unclear</p>
              </div>
              <div className="metric-cell">
                <p className="metric-value">{missingCount}</p>
                <p className="metric-label">Missing</p>
              </div>
              <div className="metric-cell">
                <p className="metric-value">{derived.questions.length}</p>
                <p className="metric-label">Questions</p>
              </div>
            </div>
          </div>

          <aside className="hero-note" aria-label="Sample client message">
            <p className="hero-note-kicker">Sample request</p>
            <p className="hero-note-quote">
              &ldquo;We need a{' '}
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
              <span className="inline-tag tag-unclear">Unclear</span>?&rdquo;
            </p>
            <div className="hero-note-legend">
              <span className="tag-confirmed">Confirmed: ready to quote</span>
              <span className="tag-unclear">Unclear: ask first</span>
            </div>
          </aside>
        </section>

        <div className="workbench">
          <div className="workbench-sidebar">
            <PasteSection
              draftText={draftText}
              error={pasteError}
              textareaRef={pasteInputRef}
              onDraftChange={(val) => {
                setDraftText(val)
                if (pasteError) setPasteError(null)
              }}
              onSubmit={handleReviewSubmit}
              onLoadExample={handleLoadExample}
            />

            <section id="faq" className="glass-surface pane" data-reveal>
              <div className="pane-head">
                <h2 className="step-title">FAQ</h2>
                <span className="step-kicker">Help</span>
              </div>
              <div className="faq-list">
                <details className="faq-item">
                  <summary className="faq-summary">
                    Does my message leave the browser?
                  </summary>
                  <p className="faq-answer">
                    No. Analysis runs directly in this tab using local rules.
                    Nothing is saved to storage or sent to a server.
                  </p>
                </details>
                <details className="faq-item">
                  <summary className="faq-summary">What can it read?</summary>
                  <p className="faq-answer">
                    Plain English website requests up to 4,000 characters: pages,
                    features, content, launch dates, owners, exclusions, and
                    limits.
                  </p>
                </details>
                <details className="faq-item">
                  <summary className="faq-summary">
                    What if it misses something?
                  </summary>
                  <p className="faq-answer">
                    Select any missed phrase inside Review, pick its category and
                    status, and add it directly to your table and brief.
                  </p>
                </details>
              </div>
            </section>
          </div>

          <div className="workbench-main">
            <ReviewSection
              hasReviewed={hasReviewed}
              isLoading={isAnalyzing}
              rawText={engineState.rawText}
              items={engineState.items}
              selectedItemId={selectedItemId}
              onSelectItem={setSelectedItemId}
              onUpdateLabel={handleUpdateLabel}
              onAddManualItem={handleAddManualItem}
            />

            <div className="workbench-split">
              <AskSection
                hasReviewed={hasReviewed}
                isLoading={isAnalyzing}
                exampleLoaded={exampleLoaded}
                state={engineState}
                questions={derived.questions}
                onMoveQuestion={handleMoveQuestion}
                onApproveChange={handleApproveChange}
              />

              <BriefSection
                hasReviewed={hasReviewed}
                isLoading={isAnalyzing}
                derived={derived}
                briefDraft={briefDraft}
                checkedIds={checkedIds}
                onBriefDraftChange={setBriefDraft}
                onToggleCheck={handleToggleCheck}
              />
            </div>
          </div>
        </div>
      </main>

      <footer className="site-footer">
        <p className="footer-text">BriefReady by BuildOps</p>
        <p className="privacy-note">
          Theme: {theme.charAt(0).toUpperCase() + theme.slice(1)} · Font: Oxanium + Chakra Petch
        </p>
      </footer>
    </div>
  )
}
