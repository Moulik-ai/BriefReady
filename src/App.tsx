import './App.css'

export default function App() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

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
            <button type="button" className="btn btn-outline btn-sm">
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
                <a href="#paste" className="btn btn-yellow">
                  Paste a message
                </a>
                <button type="button" className="btn btn-outline-light">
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

        <section id="paste" className="band band-paper step-section">
          <div className="container">
            <p className="step-kicker">Step 1</p>
            <h2 className="step-title">Paste</h2>
            <p className="step-lead">
              Drop in the client&rsquo;s email, WhatsApp, or brief snippet.
            </p>
          </div>
        </section>

        <section id="review" className="band band-mist step-section">
          <div className="container">
            <p className="step-kicker">Step 2</p>
            <h2 className="step-title">Review</h2>
            <p className="empty-state">
              Paste a client message above and select Review request to highlight
              what is confirmed, unclear, or missing.
            </p>
          </div>
        </section>

        <section id="ask" className="band band-paper step-section">
          <div className="container">
            <p className="step-kicker">Step 3</p>
            <h2 className="step-title">Ask</h2>
            <p className="empty-state">
              Open questions appear here once a message has been reviewed.
            </p>
          </div>
        </section>

        <section id="brief" className="band band-mist step-section">
          <div className="container">
            <p className="step-kicker">Step 4</p>
            <h2 className="step-title">Brief</h2>
            <p className="empty-state">
              Your editable brief and delivery checklist appear here after review.
            </p>
          </div>
        </section>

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
