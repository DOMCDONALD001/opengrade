import { useEffect, useState } from 'react'
import type { Klass } from './types'
import * as db from './store'
import { getState, subscribe } from './store'
import { gradeTone } from './gradebook'
import { StandardPills, StandardTagger } from './standards'

function useStore() {
  const [s, setS] = useState(getState())
  useEffect(() => subscribe(() => setS(getState())), [])
  return s
}

export function AssignmentManage({
  assignmentId,
  onBack,
}: {
  assignmentId: string
  onBack: () => void
}) {
  const s = useStore()
  const a = s.assignments.find((x) => x.id === assignmentId)
  const user = s.users.find((u) => u.id === s.sessionUserId)
  const canEdit = user?.role === 'admin' || user?.role === 'teacher'
  const [copyTo, setCopyTo] = useState('')
  if (!a) return <p>Assignment not found.</p>
  const klass = s.classes.find((c) => c.id === a.classId)
  const students = db.studentsInClass(a.classId)
  const others = s.classes.filter((c) => c.id !== a.classId && !c.archived && !c.trash)
  const myIds = user?.role === 'student' ? [user.id] : user?.childIds || []
  const visible = canEdit ? students : students.filter((st) => myIds.includes(st.id))

  if (!canEdit) {
    return (
      <>
        <div className="kicker">
          {klass?.name.toUpperCase()} / ASSIGNMENTS / {a.name.toUpperCase()}
        </div>
        <div className="page-head">
          <h1>{a.name}</h1>
          <button className="btn ghost" onClick={onBack}>
            Back to list
          </button>
        </div>
        <p className="muted">
          {a.category} · Due {a.date} · {a.extraCredit ? 'Extra credit' : `${a.points} points`}
          {a.standardIds?.length ? ` · ${db.standardLabels(a.standardIds)}` : ''}
        </p>
        <table className="data">
          <thead>
            <tr>
              <th>Student</th>
              <th>Score</th>
              <th>Comment</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((st) => {
              const sc = s.scores.find((x) => x.assignmentId === a.id && x.studentId === st.id)
              return (
                <tr key={st.id}>
                  <td>{st.name}</td>
                  <td>
                    {sc?.mark || (sc?.points ?? '—')} / {a.points}
                  </td>
                  <td>{sc?.comment || ''}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </>
    )
  }

  return (
    <>
      <div className="kicker">
        {klass?.name.toUpperCase()} / ASSIGNMENTS / {a.name.toUpperCase()}
      </div>
      <div className="page-head">
        <h1>Manage Assignment</h1>
        <button className="btn ghost" onClick={onBack}>
          Back to list
        </button>
      </div>
      <div className="panel">
        <div className="form-row">
          <label>Name</label>
          <input value={a.name} onChange={(e) => db.updateAssignment(a.id, { name: e.target.value })} />
        </div>
        <div className="form-row">
          <label>Category</label>
          <select value={a.category} onChange={(e) => db.updateAssignment(a.id, { category: e.target.value })}>
            {s.gradeSettings.categories.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="form-row">
          <label>Points</label>
          <input
            type="number"
            value={a.points}
            onChange={(e) => db.updateAssignment(a.id, { points: Number(e.target.value) })}
          />
        </div>
        <div className="form-row">
          <label>Due date</label>
          <input type="date" value={a.date} onChange={(e) => db.updateAssignment(a.id, { date: e.target.value })} />
        </div>
        <label>
          <input
            type="checkbox"
            checked={!!a.extraCredit}
            onChange={(e) => db.updateAssignment(a.id, { extraCredit: e.target.checked })}
          />{' '}
          Extra credit
        </label>
        <div className="form-row" style={{ marginTop: 10 }}>
          <label>Standards</label>
          <div>
            <StandardTagger
              ids={a.standardIds}
              onChange={(standardIds) => db.updateAssignment(a.id, { standardIds })}
            />
          </div>
        </div>
        <div className="toolbar" style={{ marginTop: 12 }}>
          <select value={copyTo} onChange={(e) => setCopyTo(e.target.value)}>
            <option value="">Copy to this class</option>
            {others.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button className="btn ghost" onClick={() => db.copyAssignment(a.id, copyTo || undefined)}>
            Copy assignment
          </button>
          <button className="btn danger" onClick={() => { db.deleteAssignment(a.id); onBack() }}>
            Delete assignment
          </button>
        </div>
      </div>
      <h2>Scores</h2>
      <table className="data">
        <thead>
          <tr>
            <th>Student</th>
            <th>Score</th>
            <th>Comment</th>
          </tr>
        </thead>
        <tbody>
          {students.map((st) => {
            const sc = s.scores.find((x) => x.assignmentId === a.id && x.studentId === st.id)
            return (
              <tr key={st.id}>
                <td>{st.name}</td>
                <td>
                  <input
                    className="cell"
                    value={sc?.mark || (sc?.points ?? '')}
                    onChange={(e) => db.setScoreRaw(a.id, st.id, e.target.value)}
                  />{' '}
                  / {a.points}
                </td>
                <td>
                  <input
                    style={{ width: '100%' }}
                    value={sc?.comment ?? ''}
                    onChange={(e) => db.setScoreComment(a.id, st.id, e.target.value)}
                  />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

export function AssignmentsTable({
  klass,
  onOpen,
}: {
  klass: Klass
  onOpen: (id: string) => void
}) {
  const s = useStore()
  const asg = s.assignments.filter((a) => a.classId === klass.id)
  const user = s.users.find((u) => u.id === s.sessionUserId)
  const canEdit = user?.role === 'admin' || user?.role === 'teacher'
  const [name, setName] = useState('')
  return (
    <>
      <div className="kicker">
        {s.schools.find((x) => x.id === klass.schoolId)?.name.toUpperCase()} / CLASSES / {klass.name.toUpperCase()} /
        ASSIGNMENTS
      </div>
      <div className="page-head">
        <h1>{klass.name} Assignments</h1>
        {canEdit && (
          <div className="toolbar">
            <input placeholder="New assignment" value={name} onChange={(e) => setName(e.target.value)} />
            <button
              className="btn outline"
              onClick={() => {
                if (!name.trim()) return
                db.addAssignment(klass.id, name, 'Homework', 10)
                setName('')
              }}
            >
              + New Assignment
            </button>
          </div>
        )}
      </div>
      <table className="data">
        <thead>
          <tr>
            <th>Assignment</th>
            <th>Category</th>
            <th className="due">Due</th>
            <th>Points</th>
            <th>Standards</th>
            <th>Average</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {asg.map((a) => {
            const av = db.assignmentAverage(a.id)
            return (
              <tr key={a.id}>
                <td>
                  {canEdit ? (
                    <a
                      href="#a"
                      onClick={(e) => {
                        e.preventDefault()
                        onOpen(a.id)
                      }}
                    >
                      {a.name}
                    </a>
                  ) : (
                    a.name
                  )}
                </td>
                <td>{a.category}</td>
                <td className="due">{a.date}</td>
                <td>{a.extraCredit ? 'Ex. Credit' : a.points}</td>
                <td>
                  <StandardPills ids={a.standardIds} />
                </td>
                <td className={gradeTone(av ? (av.avg / av.possible) * 100 : null)}>
                  {av ? `${av.avg} / ${av.possible}` : '—'}
                </td>
                <td>
                  {canEdit && (
                    <button className="gear" onClick={() => onOpen(a.id)} title="Manage">
                      ⚙
                    </button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}
