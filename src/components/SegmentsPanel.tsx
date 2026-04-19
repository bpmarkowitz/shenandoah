import type { Segment } from '../lib/segments'

type Props = {
  segments: Segment[]
  hoveredSegmentId: number | null
  onHoverSegment: (id: number | null) => void
  focusedSegmentId: number | null
  onFocusSegment: (id: number | null) => void
}

export default function SegmentsPanel({
  segments,
  hoveredSegmentId,
  onHoverSegment,
  focusedSegmentId,
  onFocusSegment,
}: Props) {
  const focused =
    focusedSegmentId !== null
      ? segments.find((s) => s.id === focusedSegmentId) ?? null
      : null

  return (
    <aside className="log-panel">
      {focused && (
        <button
          type="button"
          className="log-panel__back"
          onClick={() => onFocusSegment(null)}
          aria-label="Back to segment list"
        >
          ← Back
        </button>
      )}

      <h1
        className="log-panel__title"
        onClick={() => onFocusSegment(null)}
        title={focused ? 'Back to full river' : 'Show full river'}
      >
        South Fork Log
      </h1>

      {focused ? (
        <div className="log-panel__detail">
          <div className="log-panel__detail-name">
            {focused.properties.from} → {focused.properties.to}
          </div>
          <div className="log-panel__detail-meta">
            {focused.properties.miles}mi · {focused.properties.hours}hr
          </div>
        </div>
      ) : (
        <ol className="log-panel__list">
          {segments.map((seg) => {
            const classes = ['log-panel__item']
            if (hoveredSegmentId === seg.id) classes.push('log-panel__item--hover')
            return (
              <li
                key={seg.id}
                className={classes.join(' ')}
                onMouseEnter={() => onHoverSegment(seg.id)}
                onMouseLeave={() => onHoverSegment(null)}
                onClick={() => onFocusSegment(seg.id)}
              >
                <div className="log-panel__item-name">
                  {seg.properties.from} → {seg.properties.to}
                </div>
                <div className="log-panel__item-meta">
                  {seg.properties.miles}mi · {seg.properties.hours}hr
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </aside>
  )
}
