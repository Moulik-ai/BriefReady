import { useEffect, useRef } from 'react'

interface CopyFallbackProps {
  label: string
  text: string
  onDismiss: () => void
}

export default function CopyFallback({
  label,
  text,
  onDismiss,
}: CopyFallbackProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.focus()
    el.select()
  }, [text])

  return (
    <div className="copy-fallback" role="region" aria-label="Manual copy">
      <label className="copy-fallback-label" htmlFor="copy-fallback-text">
        Clipboard unavailable — press Ctrl+C (or Cmd+C) to copy {label}
      </label>
      <textarea
        id="copy-fallback-text"
        ref={textareaRef}
        readOnly
        value={text}
        onFocus={(e) => e.currentTarget.select()}
      />
      <div className="proposal-actions">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onDismiss}
        >
          Close
        </button>
      </div>
    </div>
  )
}
