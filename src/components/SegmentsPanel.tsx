import { useEffect, useRef } from 'react'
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

  const panelRef = useRef<HTMLElement>(null)
  const itemRefs = useRef(new Map<number, HTMLLIElement>())
  // Hover that originated from a card's own mouseenter — used to skip
  // auto-scroll, so moving the mouse across the list doesn't scroll under
  // the cursor.
  const cardHoverSourceRef = useRef<number | null>(null)

  useEffect(() => {
    if (hoveredSegmentId === null) return
    if (cardHoverSourceRef.current === hoveredSegmentId) return
    const container = panelRef.current
    const item = itemRefs.current.get(hoveredSegmentId)
    if (!container || !item) return

    // Scroll only if the item is within `margin` px of either edge. Keeps
    // some breathing room above/below instead of pinning to the edge.
    const margin = 48
    const containerRect = container.getBoundingClientRect()
    const itemRect = item.getBoundingClientRect()
    const topOverflow = itemRect.top - (containerRect.top + margin)
    const bottomOverflow = itemRect.bottom - (containerRect.bottom - margin)

    if (topOverflow < 0) {
      container.scrollBy({ top: topOverflow, behavior: 'smooth' })
    } else if (bottomOverflow > 0) {
      container.scrollBy({ top: bottomOverflow, behavior: 'smooth' })
    }
  }, [hoveredSegmentId])

  return (
    <aside className="log-panel" ref={panelRef}>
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

      {!focused && (
        <header
          className="log-panel__header"
          onClick={() => onFocusSegment(null)}
          title="Show full river"
        >
          <h1 className="log-panel__title">Shenandoah River</h1>
          <div className="log-panel__subtitle">South Fork</div>
        </header>
      )}

      {focused ? (
        <div className="log-panel__detail">
          <div className="log-panel__detail-name">
            {focused.properties.from} → {focused.properties.to}
          </div>
          <div className="log-panel__detail-meta">
            {focused.properties.miles}mi {focused.properties.hours}hr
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
                ref={(el) => {
                  if (el) itemRefs.current.set(seg.id, el)
                  else itemRefs.current.delete(seg.id)
                }}
                className={classes.join(' ')}
                onMouseEnter={() => {
                  cardHoverSourceRef.current = seg.id
                  onHoverSegment(seg.id)
                }}
                onMouseLeave={() => {
                  cardHoverSourceRef.current = null
                  onHoverSegment(null)
                }}
                onClick={() => onFocusSegment(seg.id)}
              >
                <div className="log-panel__item-name">
                  {seg.properties.from} → {seg.properties.to}
                </div>
                <div className="log-panel__item-meta">
                  {seg.properties.miles}mi {seg.properties.hours}hr
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </aside>
  )
}
