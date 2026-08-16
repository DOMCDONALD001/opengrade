import { useRef, useState, type PointerEvent } from 'react'
import type { GraphGuide, GraphPoint, GraphSpec, NumberLineSpec } from './types'

export function defaultGraphSpec(): GraphSpec {
  return {
    xmin: -10,
    xmax: 10,
    ymin: -10,
    ymax: 10,
    step: 1,
    snap: true,
    mode: 'line',
    pointCount: 2,
    guides: [],
    answer: [],
  }
}

export function parseGraphAnswer(raw: string): GraphPoint[] {
  if (!raw) return []
  try {
    const v = JSON.parse(raw) as GraphPoint[]
    return Array.isArray(v) ? v.filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y)) : []
  } catch {
    return []
  }
}

export function serializeGraphAnswer(points: GraphPoint[]) {
  return JSON.stringify(points)
}

function snapCoord(n: number, spec: GraphSpec) {
  if (!spec.snap) return Math.round(n * 100) / 100
  const s = spec.step || 1
  return Math.round(n / s) * s
}

function maxPoints(spec: GraphSpec) {
  if (spec.mode === 'view') return 0
  if (spec.mode === 'points') return Math.max(1, spec.pointCount || 1)
  return 2
}

function lineOf(a: GraphPoint, b: GraphPoint) {
  if (Math.abs(a.x - b.x) < 1e-9) return { vertical: true as const, x: a.x, m: 0, b: 0 }
  const m = (b.y - a.y) / (b.x - a.x)
  return { vertical: false as const, x: 0, m, b: a.y - m * a.x }
}

function onLine(pt: GraphPoint, a: GraphPoint, b: GraphPoint, eps = 0.25) {
  const L = lineOf(a, b)
  if (L.vertical) return Math.abs(pt.x - L.x) <= eps
  return Math.abs(pt.y - (L.m * pt.x + L.b)) <= eps
}

function samePoint(a: GraphPoint, b: GraphPoint, eps = 0.25) {
  return Math.abs(a.x - b.x) <= eps && Math.abs(a.y - b.y) <= eps
}

export function scoreGraph(spec: GraphSpec, raw: string) {
  if (spec.mode === 'view') return true
  const got = parseGraphAnswer(raw)
  const want = spec.answer || []
  if (spec.mode === 'line') {
    if (got.length < 2 || want.length < 2) return false
    if (samePoint(got[0], got[1])) return false
    return got.every((p) => onLine(p, want[0], want[1]))
  }
  if (got.length !== want.length) return false
  const used = new Set<number>()
  return want.every((w) => {
    const i = got.findIndex((g, n) => !used.has(n) && samePoint(g, w))
    if (i < 0) return false
    used.add(i)
    return true
  })
}

const PAD = 36
const SIZE = 520

function toPx(x: number, y: number, spec: GraphSpec) {
  return {
    X: PAD + ((x - spec.xmin) / (spec.xmax - spec.xmin)) * SIZE,
    Y: PAD + (1 - (y - spec.ymin) / (spec.ymax - spec.ymin)) * SIZE,
  }
}

function fromPx(X: number, Y: number, spec: GraphSpec) {
  return {
    x: snapCoord(spec.xmin + ((X - PAD) / SIZE) * (spec.xmax - spec.xmin), spec),
    y: snapCoord(spec.ymin + (1 - (Y - PAD) / SIZE) * (spec.ymax - spec.ymin), spec),
  }
}

function clipLine(a: GraphPoint, b: GraphPoint, spec: GraphSpec): [GraphPoint, GraphPoint] | null {
  const L = lineOf(a, b)
  const pts: GraphPoint[] = []
  const add = (p: GraphPoint) => {
    if (p.x < spec.xmin - 1e-6 || p.x > spec.xmax + 1e-6 || p.y < spec.ymin - 1e-6 || p.y > spec.ymax + 1e-6) return
    if (!pts.some((q) => Math.abs(q.x - p.x) < 1e-6 && Math.abs(q.y - p.y) < 1e-6)) pts.push(p)
  }
  if (L.vertical) {
    add({ x: L.x, y: spec.ymin })
    add({ x: L.x, y: spec.ymax })
  } else {
    add({ x: spec.xmin, y: L.m * spec.xmin + L.b })
    add({ x: spec.xmax, y: L.m * spec.xmax + L.b })
    if (Math.abs(L.m) > 1e-9) {
      add({ x: (spec.ymin - L.b) / L.m, y: spec.ymin })
      add({ x: (spec.ymax - L.b) / L.m, y: spec.ymax })
    }
  }
  return pts.length >= 2 ? [pts[0], pts[1]] : null
}

function ticks(min: number, max: number, step: number) {
  const out: number[] = []
  const s = step || 1
  const start = Math.ceil(min / s) * s
  for (let n = start; n <= max + 1e-9; n = Math.round((n + s) * 1000) / 1000) out.push(n)
  return out
}

export function GraphBoard({
  spec,
  points,
  onChange,
  readOnly,
  showKey,
}: {
  spec: GraphSpec
  points: GraphPoint[]
  onChange?: (next: GraphPoint[]) => void
  readOnly?: boolean
  showKey?: boolean
}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const box = SIZE + PAD * 2
  const xs = ticks(spec.xmin, spec.xmax, spec.step)
  const ys = ticks(spec.ymin, spec.ymax, spec.step)
  const origin = toPx(0, 0, spec)

  const local = (e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return { x: 0, y: 0 }
    const r = svg.getBoundingClientRect()
    const X = ((e.clientX - r.left) / r.width) * box
    const Y = ((e.clientY - r.top) / r.height) * box
    return fromPx(X, Y, spec)
  }

  const nearIndex = (pt: GraphPoint) =>
    points.findIndex((p) => Math.hypot(p.x - pt.x, p.y - pt.y) <= Math.max(0.45, spec.step * 0.6))

  const place = (pt: GraphPoint) => {
    if (readOnly || !onChange) return
    const hit = nearIndex(pt)
    if (hit >= 0) {
      setDrag(hit)
      return
    }
    const cap = maxPoints(spec)
    if (cap <= 0) return
    if (points.length < cap) onChange([...points, pt])
    else onChange([...points.slice(1), pt])
  }

  const moveDrag = (pt: GraphPoint) => {
    if (drag == null || !onChange) return
    onChange(points.map((p, i) => (i === drag ? pt : p)))
  }

  const linePts = points.length >= 2 ? clipLine(points[0], points[1], spec) : null
  const keyLine = showKey && spec.answer.length >= 2 ? clipLine(spec.answer[0], spec.answer[1], spec) : null

  return (
    <svg
      ref={svgRef}
      className="graph-board"
      viewBox={`0 0 ${box} ${box}`}
      onPointerDown={(e) => {
        if (readOnly) return
        e.currentTarget.setPointerCapture(e.pointerId)
        place(local(e))
      }}
      onPointerMove={(e) => {
        if (drag == null) return
        moveDrag(local(e))
      }}
      onPointerUp={() => setDrag(null)}
    >
      <rect x={PAD} y={PAD} width={SIZE} height={SIZE} fill="#fff" stroke="#c5d4de" />
      {xs.map((x) => {
        const { X } = toPx(x, 0, spec)
        return <line key={`vx${x}`} x1={X} y1={PAD} x2={X} y2={PAD + SIZE} stroke={x === 0 ? '#222' : '#e6edf2'} strokeWidth={x === 0 ? 1.6 : 1} />
      })}
      {ys.map((y) => {
        const { Y } = toPx(0, y, spec)
        return <line key={`hy${y}`} x1={PAD} y1={Y} x2={PAD + SIZE} y2={Y} stroke={y === 0 ? '#222' : '#e6edf2'} strokeWidth={y === 0 ? 1.6 : 1} />
      })}
      {xs.filter((x) => x !== 0).map((x) => {
        const { X } = toPx(x, 0, spec)
        return (
          <text key={`tx${x}`} x={X} y={Math.min(PAD + SIZE + 16, origin.Y + 16)} textAnchor="middle" fontSize="11" fill="#555">
            {x}
          </text>
        )
      })}
      {ys.filter((y) => y !== 0).map((y) => {
        const { Y } = toPx(0, y, spec)
        return (
          <text key={`ty${y}`} x={Math.max(10, origin.X - 8)} y={Y + 4} textAnchor="end" fontSize="11" fill="#555">
            {y}
          </text>
        )
      })}
      <text x={PAD + SIZE - 8} y={origin.Y - 8} fontSize="12" fill="#333">
        x
      </text>
      <text x={origin.X + 8} y={PAD + 12} fontSize="12" fill="#333">
        y
      </text>
      {(spec.guides || []).map((g, i) => (
        <GuideDraw key={i} guide={g} spec={spec} />
      ))}
      {keyLine && spec.mode === 'line' && (
        <line
          x1={toPx(keyLine[0].x, keyLine[0].y, spec).X}
          y1={toPx(keyLine[0].x, keyLine[0].y, spec).Y}
          x2={toPx(keyLine[1].x, keyLine[1].y, spec).X}
          y2={toPx(keyLine[1].x, keyLine[1].y, spec).Y}
          stroke="#2e7d32"
          strokeWidth="2"
          strokeDasharray="6 4"
        />
      )}
      {showKey &&
        spec.mode !== 'line' &&
        spec.answer.map((p, i) => {
          const { X, Y } = toPx(p.x, p.y, spec)
          return <circle key={`k${i}`} cx={X} cy={Y} r="7" fill="none" stroke="#2e7d32" strokeWidth="2" strokeDasharray="3 2" />
        })}
      {linePts && spec.mode === 'line' && (
        <line
          x1={toPx(linePts[0].x, linePts[0].y, spec).X}
          y1={toPx(linePts[0].x, linePts[0].y, spec).Y}
          x2={toPx(linePts[1].x, linePts[1].y, spec).X}
          y2={toPx(linePts[1].x, linePts[1].y, spec).Y}
          stroke="#2a6fdb"
          strokeWidth="3"
          markerStart="url(#graph-arrow)"
          markerEnd="url(#graph-arrow)"
        />
      )}
      {points.length === 2 && spec.mode === 'segment' && (
        <line
          x1={toPx(points[0].x, points[0].y, spec).X}
          y1={toPx(points[0].x, points[0].y, spec).Y}
          x2={toPx(points[1].x, points[1].y, spec).X}
          y2={toPx(points[1].x, points[1].y, spec).Y}
          stroke="#2a6fdb"
          strokeWidth="3"
        />
      )}
      <defs>
        <marker id="graph-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#2a6fdb" />
        </marker>
      </defs>
      {points.map((p, i) => {
        const { X, Y } = toPx(p.x, p.y, spec)
        return (
          <g key={`${p.x},${p.y},${i}`}>
            <circle cx={X} cy={Y} r="11" fill="#2a6fdb" fillOpacity="0.28" stroke="#2a6fdb" strokeWidth="2" />
            <title>{`(${p.x}, ${p.y})`}</title>
          </g>
        )
      })}
    </svg>
  )
}

function GuideDraw({ guide, spec }: { guide: GraphGuide; spec: GraphSpec }) {
  const color = guide.color || '#c0392b'
  if (guide.kind === 'curve') {
    const a = guide.a ?? 0
    const b = guide.b ?? 0
    const c = guide.c ?? 0
    const d: string[] = []
    for (let i = 0; i <= 80; i++) {
      const x = spec.xmin + (i / 80) * (spec.xmax - spec.xmin)
      const y = a * x * x + b * x + c
      if (y < spec.ymin - 2 || y > spec.ymax + 2) continue
      const p = toPx(x, y, spec)
      d.push(`${d.length ? 'L' : 'M'} ${p.X} ${p.Y}`)
    }
    return (
      <g>
        <path d={d.join(' ')} fill="none" stroke={color} strokeWidth="2.2" />
        {guide.label && (
          <text x={toPx(spec.xmax - 1.2, a * (spec.xmax - 1.2) ** 2 + b * (spec.xmax - 1.2) + c, spec).X} y={PAD + 18} fontSize="13" fill={color} fontStyle="italic">
            {guide.label}
          </text>
        )}
      </g>
    )
  }
  if (guide.kind === 'point') {
    const { X, Y } = toPx(guide.x1, guide.y1, spec)
    const tag = guide.showCoords !== false ? `(${guide.x1}, ${guide.y1})` : guide.label
    return (
      <g>
        <circle cx={X} cy={Y} r="5" fill={color} />
        {tag && (
          <text x={X + 8} y={Y - 8} fontSize="11" fill="#222">
            {guide.label && guide.showCoords !== false ? `${guide.label} ${tag}` : tag}
          </text>
        )}
      </g>
    )
  }
  const a = { x: guide.x1, y: guide.y1 }
  const b = { x: guide.x2 ?? guide.x1 + 1, y: guide.y2 ?? guide.y1 + 1 }
  const clip = clipLine(a, b, spec)
  if (!clip) return null
  const p = toPx(clip[0].x, clip[0].y, spec)
  const q = toPx(clip[1].x, clip[1].y, spec)
  return (
    <g>
      <line x1={p.X} y1={p.Y} x2={q.X} y2={q.Y} stroke={color} strokeWidth="1.75" />
      {guide.label && (
        <text x={q.X - 8} y={q.Y - 8} fontSize="11" fill={color}>
          {guide.label}
        </text>
      )}
    </g>
  )
}

export function GraphPlay({
  spec,
  value,
  onChange,
  readOnly,
}: {
  spec: GraphSpec
  value: string
  onChange: (next: string) => void
  readOnly?: boolean
}) {
  const points = parseGraphAnswer(value)
  const need = maxPoints(spec)
  const hint =
    spec.mode === 'view'
      ? 'Use the graph to answer the question.'
      : spec.mode === 'line'
        ? 'Plot two points. A line will extend through them.'
        : spec.mode === 'segment'
          ? 'Plot the two endpoints of the segment.'
          : `Plot ${need} point${need === 1 ? '' : 's'} on the coordinate plane.`
  const locked = readOnly || spec.mode === 'view'
  return (
    <div className="graph-wrap">
      <p className="match-help">
        <b>{hint}</b> {!locked && spec.snap ? 'Points snap to the grid. Click a point and drag to move it.' : ''}
      </p>
      <GraphBoard
        spec={spec}
        points={spec.mode === 'view' ? [] : points}
        readOnly={locked}
        showKey={readOnly && spec.mode !== 'view'}
        onChange={(next) => onChange(serializeGraphAnswer(next))}
      />
      {spec.mode !== 'view' && (
      <div className="graph-tools">
        <span className="muted">
          {points.length} / {need} points
          {points.length ? ` · ${points.map((p) => `(${p.x}, ${p.y})`).join('  ')}` : ''}
        </span>
        {!locked && (
          <button type="button" className="linkish" onClick={() => onChange('[]')}>
            Clear points
          </button>
        )}
      </div>
      )}
    </div>
  )
}

export function GraphAuthor({ spec, onChange }: { spec: GraphSpec; onChange: (next: GraphSpec) => void }) {
  const patch = (p: Partial<GraphSpec>) => onChange({ ...spec, ...p })
  const [gx1, setGx1] = useState('0')
  const [gy1, setGy1] = useState('0')
  const [gx2, setGx2] = useState('1')
  const [gy2, setGy2] = useState('1')
  const [glabel, setGlabel] = useState('')
  return (
    <div className="graph-author">
      <p className="hint-inline">
        Click the graph to set the keyed answer. Students plot points the same way. For a line, any two points on that
        line score.
      </p>
      <div className="graph-settings">
        <label>
          X min
          <input type="number" value={spec.xmin} onChange={(e) => patch({ xmin: Number(e.target.value) })} />
        </label>
        <label>
          X max
          <input type="number" value={spec.xmax} onChange={(e) => patch({ xmax: Number(e.target.value) })} />
        </label>
        <label>
          Y min
          <input type="number" value={spec.ymin} onChange={(e) => patch({ ymin: Number(e.target.value) })} />
        </label>
        <label>
          Y max
          <input type="number" value={spec.ymax} onChange={(e) => patch({ ymax: Number(e.target.value) })} />
        </label>
        <label>
          Grid step
          <input type="number" min={0.25} step={0.25} value={spec.step} onChange={(e) => patch({ step: Number(e.target.value) || 1 })} />
        </label>
        <label>
          Interaction
          <select value={spec.mode} onChange={(e) => patch({ mode: e.target.value as GraphSpec['mode'], pointCount: e.target.value === 'points' ? spec.pointCount : 2 })}>
            <option value="line">Plot a line (2 points)</option>
            <option value="segment">Plot a segment</option>
            <option value="points">Plot points</option>
            <option value="view">Display only (labeled graph)</option>
          </select>
        </label>
        {spec.mode === 'points' && (
          <label>
            How many points
            <input type="number" min={1} max={8} value={spec.pointCount} onChange={(e) => patch({ pointCount: Number(e.target.value) || 1 })} />
          </label>
        )}
        <label className="graph-check">
          <input type="checkbox" checked={spec.snap} onChange={(e) => patch({ snap: e.target.checked })} />
          Snap to grid
        </label>
      </div>
      <GraphBoard spec={spec} points={spec.answer} onChange={(answer) => patch({ answer })} />
      <div className="graph-tools">
        <span className="muted">
          Keyed {spec.answer.length ? spec.answer.map((p) => `(${p.x}, ${p.y})`).join('  ') : '— click the graph'}
        </span>
        <button type="button" className="linkish" onClick={() => patch({ answer: [] })}>
          Clear key
        </button>
      </div>
      <div className="graph-guides">
        <strong>Reference marks (students see these, cannot move)</strong>
        {(spec.guides || []).map((g, i) => (
          <div className="choice-row" key={i}>
            <span>
              {g.kind === 'point'
                ? `Point (${g.x1}, ${g.y1})`
                : g.kind === 'curve'
                  ? `Curve y=${g.a ?? 0}x²+${g.b ?? 0}x+${g.c ?? 0}`
                  : `Line (${g.x1}, ${g.y1}) → (${g.x2}, ${g.y2})`}
              {g.label ? ` · ${g.label}` : ''}
            </span>
            <button
              type="button"
              className="linkish"
              onClick={() => patch({ guides: spec.guides.filter((_, n) => n !== i) })}
            >
              ×
            </button>
          </div>
        ))}
        <div className="graph-guide-add">
          <input value={gx1} onChange={(e) => setGx1(e.target.value)} placeholder="x1" />
          <input value={gy1} onChange={(e) => setGy1(e.target.value)} placeholder="y1" />
          <input value={gx2} onChange={(e) => setGx2(e.target.value)} placeholder="x2" />
          <input value={gy2} onChange={(e) => setGy2(e.target.value)} placeholder="y2" />
          <input value={glabel} onChange={(e) => setGlabel(e.target.value)} placeholder="label (optional)" />
          <button
            type="button"
            className="btn outline"
            onClick={() =>
              patch({
                guides: [
                  ...spec.guides,
                  { kind: 'line', x1: Number(gx1), y1: Number(gy1), x2: Number(gx2), y2: Number(gy2), label: glabel, color: '#c0392b' },
                ],
              })
            }
          >
            + Line
          </button>
          <button
            type="button"
            className="btn outline"
            onClick={() =>
              patch({
                guides: [...spec.guides, { kind: 'point', x1: Number(gx1), y1: Number(gy1), label: glabel, color: '#c0392b' }],
              })
            }
          >
            + Point
          </button>
          <button
            type="button"
            className="btn outline"
            onClick={() =>
              patch({
                guides: [
                  ...spec.guides,
                  {
                    kind: 'curve',
                    x1: 0,
                    y1: 0,
                    a: Number(gx1) || -0.25,
                    b: Number(gy1) || 0,
                    c: Number(gx2) || 1,
                    label: glabel || 'g(x)',
                    color: '#1f5f8b',
                  },
                ],
              })
            }
          >
            + Curve y=ax²+bx+c
          </button>
        </div>
        <p className="hint-inline">Curve uses x1=a, y1=b, x2=c. Point labels show coordinates.</p>
      </div>
    </div>
  )
}

export function defaultNumberLine(): NumberLineSpec {
  return { min: -10, max: 10, step: 1, snap: true, answer: [], maxPoints: 2 }
}

export function parseLineAnswer(raw: string): number[] {
  if (!raw) return []
  try {
    const v = JSON.parse(raw) as number[]
    return Array.isArray(v) ? v.filter((n) => Number.isFinite(n)) : []
  } catch {
    return []
  }
}

export function scoreNumberLine(spec: NumberLineSpec, raw: string) {
  const got = parseLineAnswer(raw)
  const want = spec.answer || []
  if (got.length !== want.length) return false
  const used = new Set<number>()
  const eps = Math.max(0.2, (spec.step || 1) * 0.35)
  return want.every((w) => {
    const i = got.findIndex((g, n) => !used.has(n) && Math.abs(g - w) <= eps)
    if (i < 0) return false
    used.add(i)
    return true
  })
}

export function NumberLinePlay({
  spec,
  value,
  onChange,
  readOnly,
}: {
  spec: NumberLineSpec
  value: string
  onChange: (next: string) => void
  readOnly?: boolean
}) {
  const points = parseLineAnswer(value)
  const w = 640
  const h = 88
  const pad = 28
  const toX = (n: number) => pad + ((n - spec.min) / (spec.max - spec.min)) * (w - pad * 2)
  const fromX = (X: number) => {
    const raw = spec.min + ((X - pad) / (w - pad * 2)) * (spec.max - spec.min)
    const s = spec.step || 1
    return spec.snap ? Math.round(raw / s) * s : Math.round(raw * 100) / 100
  }
  const ticks: number[] = []
  for (let n = spec.min; n <= spec.max + 1e-9; n = Math.round((n + (spec.step || 1)) * 1000) / 1000) ticks.push(n)
  const toggle = (n: number) => {
    if (readOnly) return
    const hit = points.find((p) => Math.abs(p - n) <= (spec.step || 1) * 0.35)
    if (hit != null) onChange(JSON.stringify(points.filter((p) => p !== hit)))
    else if (points.length < (spec.maxPoints || 8)) onChange(JSON.stringify([...points, n]))
  }
  return (
    <div className="nline-wrap">
      <p className="match-help">
        <b>Click the number line to plot or remove points.</b> {spec.snap ? 'Points snap to tick marks.' : ''}
      </p>
      <svg
        className="nline-board"
        viewBox={`0 0 ${w} ${h}`}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          const X = ((e.clientX - r.left) / r.width) * w
          toggle(fromX(X))
        }}
      >
        <line x1={pad} y1={40} x2={w - pad} y2={40} stroke="#222" strokeWidth="2" />
        {ticks.map((n) => (
          <g key={n}>
            <line x1={toX(n)} y1={32} x2={toX(n)} y2={48} stroke="#222" strokeWidth={n === 0 ? 2 : 1} />
            <text x={toX(n)} y={68} textAnchor="middle" fontSize="11" fill="#444">
              {n}
            </text>
          </g>
        ))}
        {readOnly &&
          spec.answer.map((n) => (
            <circle key={`k${n}`} cx={toX(n)} cy={40} r="8" fill="none" stroke="#2e7d32" strokeWidth="2" strokeDasharray="3 2" />
          ))}
        {points.map((n) => (
          <circle key={n} cx={toX(n)} cy={40} r="9" fill="#2a6fdb" fillOpacity="0.35" stroke="#2a6fdb" strokeWidth="2" />
        ))}
      </svg>
      <div className="graph-tools">
        <span className="muted">
          {points.length} / {spec.maxPoints} points{points.length ? ` · ${points.join(', ')}` : ''}
        </span>
        {!readOnly && (
          <button type="button" className="linkish" onClick={() => onChange('[]')}>
            Clear points
          </button>
        )}
      </div>
    </div>
  )
}

export function NumberLineAuthor({ spec, onChange }: { spec: NumberLineSpec; onChange: (next: NumberLineSpec) => void }) {
  const patch = (p: Partial<NumberLineSpec>) => onChange({ ...spec, ...p })
  return (
    <div className="graph-author">
      <p className="hint-inline">Click the number line to set the keyed solution points.</p>
      <div className="graph-settings">
        <label>
          Min
          <input type="number" value={spec.min} onChange={(e) => patch({ min: Number(e.target.value) })} />
        </label>
        <label>
          Max
          <input type="number" value={spec.max} onChange={(e) => patch({ max: Number(e.target.value) })} />
        </label>
        <label>
          Step
          <input type="number" min={0.25} step={0.25} value={spec.step} onChange={(e) => patch({ step: Number(e.target.value) || 1 })} />
        </label>
        <label>
          How many points
          <input type="number" min={1} max={8} value={spec.maxPoints} onChange={(e) => patch({ maxPoints: Number(e.target.value) || 1 })} />
        </label>
        <label className="graph-check">
          <input type="checkbox" checked={spec.snap} onChange={(e) => patch({ snap: e.target.checked })} />
          Snap to ticks
        </label>
      </div>
      <NumberLinePlay spec={spec} value={JSON.stringify(spec.answer)} onChange={(raw) => patch({ answer: parseLineAnswer(raw) })} />
    </div>
  )
}

export const SAMPLE_GRAPH_SPEC: GraphSpec = {
  xmin: -10,
  xmax: 10,
  ymin: -10,
  ymax: 10,
  step: 1,
  snap: true,
  mode: 'line',
  pointCount: 2,
  guides: [{ kind: 'line', x1: -10, y1: -10, x2: 10, y2: 10, color: '#c0392b', label: 'f(x) = x' }],
  answer: [
    { x: 0, y: 2 },
    { x: 1, y: 5 },
  ],
}
