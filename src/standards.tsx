import { useEffect, useMemo, useState } from 'react'
import * as db from './store'
import { getState, subscribe } from './store'

function useStore() {
  const [s, setS] = useState(getState())
  useEffect(() => subscribe(() => setS(getState())), [])
  return s
}

const SUBJECTS = ['Math', 'English', 'Science', 'Social Studies', 'PE', 'Art', 'Music', 'World Language', 'Elective']
const GRADES = [
  'K-2',
  '3rd Grade',
  '4th Grade',
  '5th Grade',
  '6th Grade',
  '6-8',
  '7th Grade',
  '8th Grade',
  '9th Grade',
  '10th Grade',
  '11th Grade',
  '12th Grade',
]

function shortStandardNote(description: string) {
  const t = description.replace(/^PARCC evidence statement:\s*/i, '').trim()
  const words = t.split(/\s+/).filter(Boolean)
  if (words.length <= 5) return t
  return `${words.slice(0, 5).join(' ')}…`
}

export function StandardPills({ ids }: { ids?: string[] }) {
  const s = useStore()
  const bank = s.standards.bank || []
  const items = (ids || []).map((id) => bank.find((x) => x.id === id)).filter(Boolean)
  if (!items.length) return <span className="muted">—</span>
  return (
    <span className="std-pills">
      {items.map((st) => (
        <span key={st!.id} className="std-pill" title={`${st!.code} — ${st!.description}`}>
          <span className="std-code">{st!.code}</span>
          {st!.description ? <span className="std-snip"> · {shortStandardNote(st!.description)}</span> : null}
        </span>
      ))}
    </span>
  )
}

export function StandardTagger({
  ids,
  onChange,
}: {
  ids?: string[]
  onChange: (ids: string[]) => void
}) {
  const s = useStore()
  const selected = ids || []
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [subject, setSubject] = useState('All')
  const bank = s.standards.bank || []
  const picked = selected.map((id) => bank.find((x) => x.id === id)).filter(Boolean)
  const query = q.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      bank.filter((st) => {
        if (subject !== 'All' && st.subject !== subject) return false
        if (!query) return true
        return (
          st.code.toLowerCase().includes(query) ||
          st.description.toLowerCase().includes(query) ||
          st.grade.toLowerCase().includes(query)
        )
      }),
    [bank, query, subject],
  )

  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  }

  return (
    <div className="std-tagger">
      <div className="std-picked">
        {picked.map((st) => (
          <span key={st!.id} className="std-pill" title={st!.description}>
            {st!.code}
            <button type="button" className="std-x" onClick={() => toggle(st!.id)} aria-label={`Remove ${st!.code}`}>
              ×
            </button>
          </span>
        ))}
        <button type="button" className="btn outline" onClick={() => setOpen((v) => !v)}>
          {open ? 'Done' : selected.length ? 'Edit tags' : 'Tag standards'}
        </button>
      </div>
      {open && (
        <div className="std-picker">
          <div className="std-pick-bar">
            <input
              placeholder="Search code or description"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option>All</option>
              {SUBJECTS.map((sub) => (
                <option key={sub}>{sub}</option>
              ))}
            </select>
          </div>
          <div className="std-list">
            {filtered.map((st) => (
              <label key={st.id} className={selected.includes(st.id) ? 'on' : ''}>
                <input type="checkbox" checked={selected.includes(st.id)} onChange={() => toggle(st.id)} />
                <span>
                  <b>{st.code}</b> {st.description}
                  <span className="muted">
                    {' '}
                    · {st.subject} · {st.grade}
                  </span>
                </span>
              </label>
            ))}
            {!filtered.length && <div className="muted">No matching standards. Add some on the Standards page.</div>}
          </div>
        </div>
      )}
    </div>
  )
}

export function StandardsPage() {
  const s = useStore()
  const st = s.standards
  const bank = st.bank || []
  const [code, setCode] = useState('')
  const [description, setDescription] = useState('')
  const [subject, setSubject] = useState('Math')
  const [grade, setGrade] = useState('8th Grade')
  const [q, setQ] = useState('')
  const [filterSub, setFilterSub] = useState('All')
  const query = q.trim().toLowerCase()
  const shown = bank.filter((item) => {
    if (filterSub !== 'All' && item.subject !== filterSub) return false
    if (!query) return true
    return (
      item.code.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      item.grade.toLowerCase().includes(query)
    )
  })

  return (
    <>
      <div className="page-head">
        <h1>Standards Bank</h1>
        <div className="period-drop">
          <select value={s.activePeriodId} onChange={(e) => db.setPeriod(e.target.value)}>
            {s.periods.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
          <span className="arrow">▾</span>
        </div>
      </div>
      <p className="muted">
        Tag test questions and gradebook assignments from this bank. Teachers and admins can add or edit codes.
      </p>
      <div className="panel">
        <strong>Add a standard</strong>
        <div className="form-row">
          <label>Code</label>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="8.EE.A.1" />
        </div>
        <div className="form-row">
          <label>Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What students should know or do" />
        </div>
        <div className="form-row">
          <label>Subject</label>
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            {SUBJECTS.map((sub) => (
              <option key={sub}>{sub}</option>
            ))}
          </select>
        </div>
        <div className="form-row">
          <label>Grade</label>
          <select value={grade} onChange={(e) => setGrade(e.target.value)}>
            {GRADES.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </div>
        <button
          className="btn"
          onClick={() => {
            if (!code.trim()) return
            db.addStandard({ code, description, subject, grade })
            setCode('')
            setDescription('')
          }}
        >
          Add to Bank
        </button>
      </div>
      <div className="toolbar">
        <input placeholder="Search the bank" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={filterSub} onChange={(e) => setFilterSub(e.target.value)}>
          <option>All</option>
          {SUBJECTS.map((sub) => (
            <option key={sub}>{sub}</option>
          ))}
        </select>
      </div>
      <table className="data">
        <thead>
          <tr>
            <th>Code</th>
            <th>Description</th>
            <th>Subject</th>
            <th>Grade</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {shown.map((item) => (
            <tr key={item.id}>
              <td>
                <input value={item.code} onChange={(e) => db.updateStandard(item.id, { code: e.target.value })} />
              </td>
              <td>
                <input
                  value={item.description}
                  onChange={(e) => db.updateStandard(item.id, { description: e.target.value })}
                />
              </td>
              <td>
                <select value={item.subject} onChange={(e) => db.updateStandard(item.id, { subject: e.target.value })}>
                  {SUBJECTS.map((sub) => (
                    <option key={sub}>{sub}</option>
                  ))}
                </select>
              </td>
              <td>
                <select value={item.grade} onChange={(e) => db.updateStandard(item.id, { grade: e.target.value })}>
                  {GRADES.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </td>
              <td>
                <button className="btn danger" onClick={() => db.deleteStandard(item.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
          {!shown.length && (
            <tr>
              <td colSpan={5}>No standards in the bank yet.</td>
            </tr>
          )}
        </tbody>
      </table>
      <h2 style={{ marginTop: 32 }}>Mastery Scale</h2>
      <div className="form-row">
        <label>Select your standards scale</label>
        <input value={st.scaleName} onChange={(e) => db.updateStandards({ scaleName: e.target.value })} />
      </div>
      <div className="form-row">
        <label>Scale Max Value</label>
        <input
          type="number"
          value={st.max}
          style={{ width: 70 }}
          onChange={(e) => db.updateStandards({ max: Number(e.target.value) })}
        />
      </div>
      <table className="data">
        <thead>
          <tr>
            <th>LOW</th>
            <th>HIGH</th>
            <th>GRADE</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {st.bands.map((b, i) => (
            <tr key={i}>
              <td>
                <input
                  type="number"
                  value={b.low}
                  onChange={(e) => {
                    const bands = st.bands.map((x, j) => (j === i ? { ...x, low: Number(e.target.value) } : x))
                    db.updateStandards({ bands })
                  }}
                />
              </td>
              <td>
                <input
                  type="number"
                  value={b.high}
                  onChange={(e) => {
                    const bands = st.bands.map((x, j) => (j === i ? { ...x, high: Number(e.target.value) } : x))
                    db.updateStandards({ bands })
                  }}
                />
              </td>
              <td>
                <input
                  value={b.grade}
                  onChange={(e) => {
                    const bands = st.bands.map((x, j) => (j === i ? { ...x, grade: e.target.value } : x))
                    db.updateStandards({ bands })
                  }}
                />
              </td>
              <td>
                <button
                  className="linkish"
                  onClick={() => db.updateStandards({ bands: st.bands.filter((_, j) => j !== i) })}
                >
                  Drop
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        <button
          className="linkish"
          onClick={() => db.updateStandards({ bands: [...st.bands, { low: 0, high: 0, grade: 'New' }] })}
        >
          Add Row
        </button>
      </p>
      <div className="form-row">
        <label>Mastery Score</label>
        <input
          type="number"
          value={st.mastery}
          style={{ width: 70 }}
          onChange={(e) => db.updateStandards({ mastery: Number(e.target.value) })}
        />
      </div>
    </>
  )
}
