interface SkeletonPanelsProps {
  variant: 'review' | 'ask' | 'brief'
}

export default function SkeletonPanels({ variant }: SkeletonPanelsProps) {
  if (variant === 'review') {
    return (
      <div className="review-grid" aria-busy="true" aria-label="Analysing message">
        <div className="glass-surface skeleton-card">
          <div className="skeleton-line skeleton-short" />
          <div className="skeleton-line skeleton-full" />
          <div className="skeleton-line skeleton-mid" />
          <div className="skeleton-line skeleton-full" />
          <div className="skeleton-line skeleton-short" />
        </div>
        <div className="glass-surface skeleton-card">
          <div className="skeleton-row">
            <div className="skeleton-pill" />
            <div className="skeleton-line skeleton-mid" />
          </div>
          <div className="skeleton-row">
            <div className="skeleton-pill" />
            <div className="skeleton-line skeleton-full" />
          </div>
          <div className="skeleton-row">
            <div className="skeleton-pill" />
            <div className="skeleton-line skeleton-mid" />
          </div>
          <div className="skeleton-row">
            <div className="skeleton-pill" />
            <div className="skeleton-line skeleton-short" />
          </div>
        </div>
      </div>
    )
  }

  if (variant === 'ask') {
    return (
      <div className="glass-surface skeleton-card" aria-busy="true" aria-label="Ranking questions">
        <div className="skeleton-line skeleton-full" />
        <div className="skeleton-line skeleton-mid" />
        <div className="skeleton-line skeleton-full" />
        <div className="skeleton-line skeleton-short" />
      </div>
    )
  }

  return (
    <div className="brief-grid" aria-busy="true" aria-label="Building brief">
      <div className="glass-surface skeleton-card">
        <div className="skeleton-line skeleton-short" />
        <div className="skeleton-block" />
      </div>
      <div className="glass-surface skeleton-card">
        <div className="skeleton-line skeleton-short" />
        <div className="skeleton-line skeleton-full" />
        <div className="skeleton-line skeleton-mid" />
        <div className="skeleton-line skeleton-full" />
      </div>
    </div>
  )
}
