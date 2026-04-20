import { useEffect, useRef } from 'react'
import type { Segment } from '../lib/segments'
import { SEGMENT_DETAILS, type SegmentDetail } from '../lib/segment-details'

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
  const focusedDetail =
    focused !== null ? SEGMENT_DETAILS[focused.id] ?? null : null

  const panelRef = useRef<HTMLElement>(null)
  const itemRefs = useRef(new Map<number, HTMLLIElement>())
  const cardHoverSourceRef = useRef<number | null>(null)

  useEffect(() => {
    if (hoveredSegmentId === null) return
    if (cardHoverSourceRef.current === hoveredSegmentId) return
    const container = panelRef.current
    const item = itemRefs.current.get(hoveredSegmentId)
    if (!container || !item) return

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
        focusedDetail ? (
          <SegmentDetailView
            segment={focused}
            detail={focusedDetail}
            nextSegment={segments.find((s) => s.id === focused.id + 1) ?? null}
            onFocusSegment={onFocusSegment}
          />
        ) : (
          <div className="log-panel__detail">
            <div className="log-panel__detail-name">
              {focused.properties.from} → {focused.properties.to}
            </div>
            <div className="log-panel__detail-meta">
              {focused.properties.miles}mi {focused.properties.hours}hr
            </div>
          </div>
        )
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
                <span className="log-panel__item-check" aria-hidden="true" />
                <span className="log-panel__item-text">
                  <span className="log-panel__item-name">
                    {seg.properties.from} → {seg.properties.to}
                  </span>{' '}
                  <span className="log-panel__item-meta">
                    {seg.properties.miles}mi {seg.properties.hours}hr
                  </span>
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </aside>
  )
}

function SegmentDetailView({
  segment,
  detail,
  nextSegment,
  onFocusSegment,
}: {
  segment: Segment
  detail: SegmentDetail
  nextSegment: Segment | null
  onFocusSegment: (id: number | null) => void
}) {
  return (
    <div className="segment-detail">
      <div className="segment-detail__header">
        <span className="log-panel__item-check" aria-hidden="true" />
        <span className="log-panel__item-text">
          <span className="log-panel__item-name">
            {segment.properties.from} → {segment.properties.to}
          </span>{' '}
          <span className="log-panel__item-meta">
            {segment.properties.miles}mi {segment.properties.hours}hr
          </span>
        </span>
      </div>

      <div className="segment-detail__rule" />

      <div className="segment-detail__prose">
        {detail.description.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      <div className="segment-detail__rule" />

      <section className="segment-detail__section">
        <div className="segment-detail__section-head">
          <img src="/put_in.svg" alt="" width={30} height={30} />
          <h2>Put-In</h2>
        </div>
        <div className="segment-detail__section-body">
          <div className="segment-detail__place">{detail.putIn.name}</div>
          <ul className="segment-detail__bullets">
            {detail.putIn.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="segment-detail__section">
        <div className="segment-detail__section-head">
          <img
            src="/take_out.svg"
            alt=""
            width={30}
            height={30}
          />
          <h2>Take Out</h2>
        </div>
        <div className="segment-detail__section-body">
          <div className="segment-detail__place">{detail.takeOut.name}</div>
          <ul className="segment-detail__bullets">
            {detail.takeOut.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="segment-detail__section">
        <div className="segment-detail__section-head">
          <img src="/locations.svg" alt="" width={30} height={30} />
          <h2>Afterwards</h2>
        </div>
        <div className="segment-detail__section-body">
          {detail.afterwards.map((stop, i) => (
            <div key={i} className="segment-detail__stop">
              <div className="segment-detail__place">
                {stop.url ? (
                  <a
                    href={stop.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="segment-detail__place-link"
                  >
                    {stop.name}
                  </a>
                ) : (
                  stop.name
                )}
              </div>
              <div className="segment-detail__tagline">{stop.tagline}</div>
              <div className="segment-detail__address">{stop.address}</div>
            </div>
          ))}
        </div>
      </section>

      {nextSegment && (
        <>
          <div className="segment-detail__rule" />
          <button
            type="button"
            className="segment-detail__next"
            onClick={() => onFocusSegment(nextSegment.id)}
          >
            <span className="segment-detail__next-label">Next segment</span>
            <span className="segment-detail__next-name">
              {nextSegment.properties.from} → {nextSegment.properties.to}
            </span>
          </button>
        </>
      )}
    </div>
  )
}
