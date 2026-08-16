import { useEffect, useRef, useState } from 'react'
import type { Klass } from './types'
import * as db from './store'
import { getState, subscribe } from './store'
import { StandardPills, StandardTagger } from './standards'

function useStore() {
  const [s, setS] = useState(getState())
  useEffect(() => subscribe(() => setS(getState())), [])
  return s
}

export function gradeTone(pct: number | null) {
  if (pct == null) return ''
  if (pct >= 90) return 'tone-a'
  if (pct >= 80) return 'tone-b'
  if (pct >= 70) return 'tone-c'
  if (pct >= 60) return 'tone-d'
  return 'tone-f'
}

function fmtDate(iso: string) {
  const [y, m, d] = iso.split('-')
  return `${Number(m)}/${Number(d)}/${y.slice(2)}`
}

export function LiveGradebook({
  klass,
  onOpenStudent,
  onOpenAssignment,
}: {
  klass: Klass
  onOpenStudent: (id: string) => void
  onOpenAssignment: (id: string) => void
}) {
  const s = useStore()
  const [name, setName] = useState('')
  const [pts, setPts] = useState(10)
  const [cat, setCat] = useState('Homework')
  const [stdIds, setStdIds] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const [tools, setTools] = useState<'options' | 'filter' | 'categories' | 'groups' | null>(null)
  const [filterCat, setFilterCat] = useState('All')
  const [groupId, setGroupId] = useState('')
  const [full, setFull] = useState(false)
  const allStudents = db.studentsInClass(klass.id)
  const asgAll = s.assignments.filter((a) => a.classId === klass.id)
  const asg = filterCat === 'All' ? asgAll : asgAll.filter((a) => a.category === filterCat)
  const group = s.groups.find((g) => g.id === groupId)
  const students = group ? allStudents.filter((st) => group.studentIds.includes(st.id)) : allStudents
  const period = s.periods.find((p) => p.id === s.activePeriodId)
  const scroller = useRef<HTMLDivElement>(null)
  const [scroll, setScroll] = useState(0)
  const [maxScroll, setMaxScroll] = useState(0)

  const syncScroll = (left: number) => {
    const el = scroller.current
    if (!el) return
    const next = Math.max(0, Math.min(left, el.scrollWidth - el.clientWidth))
    el.scrollLeft = next
    setScroll(next)
    setMaxScroll(Math.max(0, el.scrollWidth - el.clientWidth))
  }

  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const measure = () => setMaxScroll(Math.max(0, el.scrollWidth - el.clientWidth))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [asg.length, students.length])

  const classAvgs = students
    .map((st) => db.studentAverage(klass.id, st.id))
    .filter((n): n is number => n != null)
  const classAvg = classAvgs.length ? Math.round((classAvgs.reduce((a, b) => a + b, 0) / classAvgs.length) * 10) / 10 : null

  return (
    <>
      <div className="kicker">
        {s.schools.find((x) => x.id === klass.schoolId)?.name.toUpperCase()} / CLASSES / {klass.name.toUpperCase()} /
        GRADEBOOK
      </div>
      <div className="page-head">
        <div>
          <h1>{klass.name} Gradebook</h1>
          <div className="gb-sub">
            Gradebook for {period?.name || 'Quarter 1'}
            {period ? ` ${period.start} – ${period.end}` : ''}
          </div>
        </div>
        <div className="right-tools">
          <label className="period-label">
            Marking Period:{' '}
            <select value={s.activePeriodId} onChange={(e) => db.setPeriod(e.target.value)}>
              {s.periods.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="toolbar gb-tools">
        <button className="btn outline" onClick={() => setAdding((v) => !v)}>
          + New Assignment
        </button>
        <button className="btn outline" onClick={() => setTools(tools === 'options' ? null : 'options')}>
          Options
        </button>
        <button className="btn outline" onClick={() => setFull((v) => !v)}>
          {full ? 'Exit Full Screen' : 'Full Screen'}
        </button>
        <button className="btn outline" onClick={() => setTools(tools === 'filter' ? null : 'filter')}>
          Filter
        </button>
        <button className="btn outline" onClick={() => setTools(tools === 'groups' ? null : 'groups')}>
          Groups
        </button>
        <button className="btn outline" onClick={() => setTools(tools === 'categories' ? null : 'categories')}>
          Categories
        </button>
        <span style={{ flex: 1 }} />
        <button className="btn outline" onClick={() => window.print()}>
          Print
        </button>
      </div>
      {tools === 'filter' && (
        <div className="panel">
          <label>Show category</label>
          <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
            <option>All</option>
            {s.gradeSettings.categories.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        </div>
      )}
      {tools === 'groups' && (
        <div className="panel">
          <label>Show group</label>
          <select value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            <option value="">Whole class</option>
            {s.groups.filter((g) => g.classId === klass.id).map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {tools === 'categories' && (
        <div className="panel">
          {s.gradeSettings.categories.map((c, i) => (
            <div className="form-row" key={c.name}>
              <label>{c.name} weight</label>
              <input
                type="number"
                value={c.weight}
                onChange={(e) => {
                  const categories = s.gradeSettings.categories.map((x, j) =>
                    j === i ? { ...x, weight: Number(e.target.value) } : x,
                  )
                  db.updateSettings({ categories })
                }}
              />
            </div>
          ))}
        </div>
      )}
      {tools === 'options' && (
        <div className="panel">
          <label>
            <input
              type="checkbox"
              checked={s.gradeSettings.percentages}
              onChange={(e) => db.updateSettings({ percentages: e.target.checked })}
            />{' '}
            Show percentages
          </label>
          <br />
          <label>
            <input
              type="checkbox"
              checked={s.gradeSettings.roundAverages}
              onChange={(e) => db.updateSettings({ roundAverages: e.target.checked })}
            />{' '}
            Round averages
          </label>
          <br />
          <label>
            <input
              type="checkbox"
              checked={s.gradeSettings.dropLowest}
              onChange={(e) => db.updateSettings({ dropLowest: e.target.checked })}
            />{' '}
            Drop lowest score
          </label>
        </div>
      )}
      {adding && (
        <div className="panel">
          <div className="form-row">
            <label>Assignment name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-row">
            <label>Category</label>
            <select value={cat} onChange={(e) => setCat(e.target.value)}>
              {s.gradeSettings.categories.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label>Points</label>
            <input type="number" value={pts} onChange={(e) => setPts(Number(e.target.value))} style={{ width: 70 }} />
          </div>
          <div className="form-row">
            <label>Standards</label>
            <StandardTagger ids={stdIds} onChange={setStdIds} />
          </div>
          <button
            className="btn"
            onClick={() => {
              if (!name.trim()) return
              db.addAssignment(klass.id, name, cat, pts, { standardIds: stdIds })
              setName('')
              setStdIds([])
              setAdding(false)
            }}
          >
            Add Assignment
          </button>
        </div>
      )}
      <div className={`gb-wrap ${full ? 'gb-full' : ''}`}>
        <GbSlider value={scroll} max={maxScroll} onChange={syncScroll} />
        <div
          className="gb-scroller"
          ref={scroller}
          onScroll={(e) => setScroll(e.currentTarget.scrollLeft)}
        >
          <table className="data gb">
            <thead>
              <tr>
                <th className="sticky-l">Student</th>
                <th className="sticky-g">Class Grade</th>
                {asg.map((a) => (
                  <th key={a.id}>
                    <a
                      href="#a"
                      onClick={(e) => {
                        e.preventDefault()
                        onOpenAssignment(a.id)
                      }}
                    >
                      {a.name}
                    </a>
                  </th>
                ))}
                <th className="new-col">
                  <button className="linkish" onClick={() => setAdding(true)}>
                    New Assignment
                  </button>
                </th>
              </tr>
              <tr className="meta">
                <th className="sticky-l" />
                <th className="sticky-g" />
                {asg.map((a) => (
                  <th key={a.id}>category: {a.category}</th>
                ))}
                <th className="new-col">category:</th>
              </tr>
              <tr className="meta">
                <th className="sticky-l" />
                <th className="sticky-g" />
                {asg.map((a) => (
                  <th key={a.id}>due: {fmtDate(a.date)}</th>
                ))}
                <th className="new-col">due:</th>
              </tr>
              <tr className="meta">
                <th className="sticky-l" />
                <th className="sticky-g" />
                {asg.map((a) => (
                  <th key={a.id} className="gb-std">
                    <span className="gb-meta-l">std:</span> <StandardPills ids={a.standardIds} />
                  </th>
                ))}
                <th className="new-col">std:</th>
              </tr>
              <tr className="meta">
                <th className="sticky-l" />
                <th className="sticky-g" />
                {asg.map((a) => (
                  <th key={a.id}>points: {a.extraCredit ? 'Ex. Credit' : a.points}</th>
                ))}
                <th className="new-col">points:</th>
              </tr>
            </thead>
            <tbody>
              {students.map((st) => {
                const avg = db.studentAverage(klass.id, st.id)
                return (
                  <tr key={st.id}>
                    <td className="sticky-l">
                      <a
                        href="#s"
                        onClick={(e) => {
                          e.preventDefault()
                          onOpenStudent(st.id)
                        }}
                      >
                        {st.name}
                      </a>
                    </td>
                    <td className={`sticky-g class-grade ${gradeTone(avg)}`}>
                      {avg == null ? '—' : `${avg}% ${db.letterFor(avg)}`}
                    </td>
                    {asg.map((a) => {
                      const sc = s.scores.find((x) => x.assignmentId === a.id && x.studentId === st.id)
                      const display = sc?.mark || (sc?.points == null ? '' : String(sc.points))
                      const pct = sc?.points != null && a.points ? (sc.points / a.points) * 100 : null
                      return (
                        <td key={a.id} className={`num ${gradeTone(pct)}`}>
                          <input
                            className="cell"
                            value={display}
                            onChange={(e) => db.setScoreRaw(a.id, st.id, e.target.value)}
                          />
                        </td>
                      )
                    })}
                    <td className="new-col" />
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <td className="sticky-l">
                  <b>Average</b>
                </td>
                <td className={`sticky-g class-grade ${gradeTone(classAvg)}`}>
                  {classAvg == null ? '—' : `${classAvg}%`}
                </td>
                {asg.map((a) => {
                  const av = db.assignmentAverage(a.id)
                  return (
                    <td key={a.id} className="num">
                      {av ? `${av.avg} / ${av.possible}` : '—'}
                    </td>
                  )
                })}
                <td className="new-col" />
              </tr>
            </tfoot>
          </table>
        </div>
        <GbSlider value={scroll} max={maxScroll} onChange={syncScroll} />
      </div>
      <p className="mini-links">
        Type a score, E (excused), or M (missing). Use the bars above and below to scroll assignments. Names stay in
        place.
      </p>
    </>
  )
}

function GbSlider({
  value,
  max,
  onChange,
}: {
  value: number
  max: number
  onChange: (n: number) => void
}) {
  return (
    <div className="gb-slider">
      <button type="button" onClick={() => onChange(value - 180)} disabled={value <= 0}>
        ◀
      </button>
      <input
        type="range"
        min={0}
        max={Math.max(1, max)}
        value={Math.min(value, max)}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <button type="button" onClick={() => onChange(value + 180)} disabled={value >= max}>
        ▶
      </button>
    </div>
  )
}
