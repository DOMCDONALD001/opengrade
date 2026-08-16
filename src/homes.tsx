import { useEffect, useState } from 'react'
import type { Klass } from './types'
import * as db from './store'
import { getState, subscribe } from './store'
import { Alert } from './icons'

function dueLabel(iso: string) {
  const d = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  const days = ['Sun.', 'Mon.', 'Tue.', 'Wed.', 'Thu.', 'Fri.', 'Sat.']
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${days[d.getDay()]} ${months[d.getMonth()]} ${d.getDate()}`
}

function categoryPct(classId: string, studentId: string, cat: string) {
  const s = getState()
  const asg = s.assignments.filter((a) => a.classId === classId && a.category === cat)
  let e = 0
  let p = 0
  for (const a of asg) {
    const sc = s.scores.find((x) => x.assignmentId === a.id && x.studentId === studentId)
    if (sc?.mark === 'E' || sc?.points == null) continue
    e += sc.points
    p += a.extraCredit ? 0 : a.points
  }
  if (!p) return null
  return s.gradeSettings.roundAverages ? Math.round((e / p) * 100) : Math.round((e / p) * 1000) / 10
}

function useStore() {
  const [s, setS] = useState(getState())
  useEffect(() => subscribe(() => setS(getState())), [])
  return s
}

export function StudentHome({
  studentId,
  onOpenClass,
}: {
  studentId: string
  onOpenClass: (classId: string) => void
}) {
  const s = useStore()
  const me = s.students.find((x) => x.id === studentId) || s.users.find((u) => u.id === studentId)
  const classIds = s.enrollments.filter((e) => e.studentId === studentId).map((e) => e.classId)
  const klasses = s.classes.filter((c) => classIds.includes(c.id) && !c.archived)
  return (
    <>
      <h1>My Classes</h1>
      <p>Welcome, {me?.name}. Open a class to see grades, assignments, and attendance.</p>
      <table className="data">
        <thead>
          <tr>
            <th className="th-g">Class</th>
            <th className="th-b">Period</th>
            <th className="th-b">Teacher</th>
            <th className="th-b">Average</th>
            <th className="th-b">Letter</th>
          </tr>
        </thead>
        <tbody>
          {klasses.map((c) => {
            const avg = db.studentAverage(c.id, studentId)
            return (
              <tr key={c.id}>
                <td>
                  <a
                    href="#c"
                    onClick={(e) => {
                      e.preventDefault()
                      onOpenClass(c.id)
                    }}
                  >
                    {c.name}
                  </a>
                </td>
                <td>{c.period}</td>
                <td>{s.users.find((u) => u.id === c.teacherId)?.name}</td>
                <td>{avg == null ? '—' : `${avg}%`}</td>
                <td>{avg == null ? '—' : db.letterFor(avg)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

export function ParentHome({
  parentId,
  onOpenStudent,
}: {
  parentId: string
  onOpenStudent: (studentId: string) => void
}) {
  const s = useStore()
  const parent = s.users.find((u) => u.id === parentId)
  const kids = s.students.filter((st) => parent?.childIds?.includes(st.id))
  return (
    <>
      <h1>My Students</h1>
      <p>You can view grades, attendance, and assignments for each student linked to this account.</p>
      <table className="data">
        <thead>
          <tr>
            <th className="th-g">Student</th>
            <th className="th-b">ID</th>
            <th className="th-b">Classes</th>
          </tr>
        </thead>
        <tbody>
          {kids.map((st) => (
            <tr key={st.id}>
              <td>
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
              <td>{st.studentCode}</td>
              <td>{s.enrollments.filter((e) => e.studentId === st.id).length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

export function AdminSchoolsPage({
  onOpen,
  onCreate,
  onEdit,
}: {
  onOpen: (schoolId: string) => void
  onCreate: () => void
  onEdit: (schoolId: string) => void
}) {
  const s = useStore()
  const me = s.users.find((u) => u.id === s.sessionUserId)
  const campuses = db.schoolsForUser(me?.id)
  const [menuId, setMenuId] = useState<string | null>(null)
  const canCreate = me?.role === 'admin'
  return (
    <>
      <div className="kicker">SCHOOLS / ALL SCHOOLS</div>
      <div className="page-head">
        <div>
          <h1>Schools</h1>
          <div className="toolbar" style={{ marginTop: 10 }}>
            {canCreate && (
              <button className="btn outline" onClick={onCreate}>
                + Create a School
              </button>
            )}
          </div>
        </div>
      </div>
      <p>Open a campus to manage only that school’s teachers, students, classes, and grades.</p>
      <table className="data">
        <thead>
          <tr>
            <th>School</th>
            <th>Teachers</th>
            <th>Students</th>
            <th>Classes</th>
            <th className="num" />
          </tr>
        </thead>
        <tbody>
          {campuses.map((sch) => (
            <tr key={sch.id}>
              <td>
                <a
                  href="#school"
                  onClick={(e) => {
                    e.preventDefault()
                    onOpen(sch.id)
                  }}
                >
                  {sch.name}
                </a>
                {sch.city ? <div className="muted">{sch.city}</div> : null}
              </td>
              <td>{s.users.filter((u) => u.role === 'teacher' && (u.schoolId === sch.id || u.schoolIds?.includes(sch.id))).length}</td>
              <td>{s.students.filter((st) => st.schoolId === sch.id).length}</td>
              <td>{s.classes.filter((c) => c.schoolId === sch.id && !c.trash).length}</td>
              <td className="num" style={{ position: 'relative' }}>
                <button className="gear" title="School actions" onClick={() => setMenuId(menuId === sch.id ? null : sch.id)}>
                  ⚙
                </button>
                {menuId === sch.id && (
                  <div className="menu">
                    <button
                      onClick={() => {
                        setMenuId(null)
                        onOpen(sch.id)
                      }}
                    >
                      Open
                    </button>
                    <button
                      onClick={() => {
                        setMenuId(null)
                        onEdit(sch.id)
                      }}
                    >
                      Edit
                    </button>
                    {campuses.length > 1 && (
                      <button
                        onClick={() => {
                          setMenuId(null)
                          db.deleteSchool(sch.id)
                        }}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

export function AdminStudentsPage({
  onOpenStudent,
}: {
  onOpenStudent: (studentId: string, classId?: string) => void
}) {
  const s = useStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [classId, setClassId] = useState('')
  const [editId, setEditId] = useState<string | null>(null)
  const school = s.schools.find((x) => x.id === s.activeSchoolId)
  const students = s.students.filter((st) => st.schoolId === s.activeSchoolId)
  const klasses = s.classes.filter((c) => c.schoolId === s.activeSchoolId && !c.archived && !c.trash)
  const editing = students.find((st) => st.id === editId)
  return (
    <>
      <h1>{school?.name} Students</h1>
      <p>Add students to the school, then enroll them in classes. Each student gets a login (password: demo).</p>
      <div className="panel">
        <div className="form-row">
          <label>Full name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="form-row">
          <label>Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="optional" />
        </div>
        <div className="form-row">
          <label>Enroll in class</label>
          <select value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">School only</option>
            {klasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <button
          className="btn"
          onClick={() => {
            if (!name.trim()) return
            const mail = email.trim() || db.studentEmailFor(name)
            db.addStudent(name, mail, classId || undefined)
            setName('')
            setEmail('')
          }}
        >
          Add Student
        </button>
      </div>
      {editing && (
        <div className="panel">
          <strong>Manage {editing.name}</strong>
          <div className="form-row">
            <label>Name</label>
            <input value={editing.name} onChange={(e) => db.updateStudent(editing.id, { name: e.target.value })} />
          </div>
          <div className="form-row">
            <label>Email</label>
            <input value={editing.email} onChange={(e) => db.updateStudent(editing.id, { email: e.target.value })} />
          </div>
          <div className="form-row">
            <label>Student ID</label>
            <input
              value={editing.studentCode}
              onChange={(e) => db.updateStudent(editing.id, { studentCode: e.target.value })}
            />
          </div>
          <div>
            <label>Classes</label>
            <div className="toolbar" style={{ marginTop: 8 }}>
              {klasses.map((c) => {
                const on = s.enrollments.some((e) => e.classId === c.id && e.studentId === editing.id)
                return (
                  <label key={c.id} style={{ marginRight: 12 }}>
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => (on ? db.unenrollStudent(c.id, editing.id) : db.enrollStudent(c.id, editing.id))}
                    />{' '}
                    {c.name}
                  </label>
                )
              })}
            </div>
          </div>
          <div className="toolbar" style={{ marginTop: 12 }}>
            <button className="btn" onClick={() => onOpenStudent(editing.id, s.enrollments.find((e) => e.studentId === editing.id)?.classId)}>
              Open grades
            </button>
            <button
              className="btn danger"
              onClick={() => {
                db.deleteStudent(editing.id)
                setEditId(null)
              }}
            >
              Delete student
            </button>
            <button className="btn ghost" onClick={() => setEditId(null)}>
              Done
            </button>
          </div>
        </div>
      )}
      <table className="data">
        <thead>
          <tr>
            <th className="th-g">Student</th>
            <th className="th-b">ID</th>
            <th className="th-b">Email</th>
            <th className="th-b">Classes</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {students.map((st) => {
            const enrolled = s.enrollments.filter((e) => e.studentId === st.id)
            return (
              <tr key={st.id}>
                <td>
                  <a
                    href="#s"
                    onClick={(e) => {
                      e.preventDefault()
                      onOpenStudent(st.id, enrolled[0]?.classId)
                    }}
                  >
                    {st.name}
                  </a>
                </td>
                <td>{st.studentCode}</td>
                <td>{st.email}</td>
                <td>{enrolled.length}</td>
                <td>
                  <button className="gear" onClick={() => setEditId(st.id)}>
                    ⚙
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

export function StudentProfile({
  klass,
  studentId,
  editable,
}: {
  klass: Klass
  studentId: string
  editable: boolean
}) {
  const s = useStore()
  const st = s.students.find((x) => x.id === studentId)
  const asg = s.assignments.filter((a) => a.classId === klass.id)
  const avg = db.studentAverage(klass.id, studentId)
  const [tab, setTab] = useState('Scores')
  if (!st) return <p>Student not found.</p>
  const cats = [...new Set(asg.map((a) => a.category))]
  return (
    <>
      <div className="kicker">
        {s.schools.find((x) => x.id === klass.schoolId)?.name.toUpperCase()} / CLASSES / {klass.name.toUpperCase()} /{' '}
        {st.name.toUpperCase()}
      </div>
      <h1>
        {klass.name} Grades for {st.name}
      </h1>
      <div className="att-tabs">
        {['Scores', 'Marking Periods', 'Classes', 'Attendance', 'Behavior Plus', 'Assessments', 'Info', 'Accounts'].map(
          (t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {t}
            </button>
          ),
        )}
      </div>
      <div className="page-head">
        <div>Average Grade: {avg == null ? '—' : `${db.letterFor(avg)} (${avg}%)`}</div>
        <div className="toolbar">
          <button className="btn ghost">{st.name}</button>
          <button className="btn ghost" onClick={() => window.print()}>
            Print
          </button>
        </div>
      </div>
      {editable && (
        <Alert>Note: Any changes you make to this page will save as you type them.</Alert>
      )}
      {tab === 'Scores' &&
        cats.map((cat) => {
          const weight = s.gradeSettings.categories.find((c) => c.name === cat)?.weight
          const catAvg = categoryPct(klass.id, st.id, cat)
          return (
          <table className="data scores" key={cat}>
              <thead>
                <tr className="cat-row">
                  <th colSpan={4}>
                    {cat}
                    {catAvg != null ? ` (${catAvg}% avg.)` : ''}
                    {weight != null && <span className="cat-sub"> (counts as {weight}% of overall grade)</span>}
                  </th>
                </tr>
                <tr>
                  <th></th>
                  <th className="due">
                    Due <span className="sort-ico">⇅</span>
                  </th>
                  <th>Score</th>
                  <th>Comment</th>
                </tr>
              </thead>
              <tbody>
                {asg
                  .filter((a) => a.category === cat)
                  .map((a) => {
                    const sc = s.scores.find((x) => x.assignmentId === a.id && x.studentId === st.id)
                    return (
                      <tr key={a.id}>
                        <td>
                          <a href="#a">{a.name}</a>
                        </td>
                        <td className="due">{dueLabel(a.date)}</td>
                        <td className="score">
                          {editable ? (
                            <input
                              className="score-box"
                              value={sc?.mark || (sc?.points ?? '')}
                              onChange={(e) => db.setScoreRaw(a.id, st.id, e.target.value)}
                            />
                          ) : (
                            <span className="score-box ro">{sc?.mark || sc?.points || ''}</span>
                          )}
                          <span className="out-of"> / {a.extraCredit ? 'EC' : a.points}</span>
                        </td>
                        <td>
                          {editable ? (
                            <input
                              className="comment-box"
                              placeholder=""
                              value={sc?.comment ?? ''}
                              onChange={(e) => db.setScoreComment(a.id, st.id, e.target.value)}
                            />
                          ) : (
                            sc?.comment || ''
                          )}
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          )
        })}
      {tab === 'Attendance' && <AttendanceSlice klassId={klass.id} studentId={st.id} />}
      {tab === 'Classes' && (
        <table className="data">
          <thead>
            <tr>
              <th>Class</th>
              <th>Average</th>
            </tr>
          </thead>
          <tbody>
            {s.classes
              .filter((c) => s.enrollments.some((e) => e.classId === c.id && e.studentId === st.id))
              .map((c) => {
                const a = db.studentAverage(c.id, st.id)
                return (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{a == null ? '—' : `${db.letterFor(a)} (${a}%)`}</td>
                  </tr>
                )
              })}
          </tbody>
        </table>
      )}
      {tab === 'Info' && (
        <div className="panel">
          <div className="form-row">
            <label>Name</label>
            {editable ? (
              <input value={st.name} onChange={(e) => db.updateStudent(st.id, { name: e.target.value })} />
            ) : (
              <span>{st.name}</span>
            )}
          </div>
          <div className="form-row">
            <label>Student ID</label>
            {editable ? (
              <input value={st.studentCode} onChange={(e) => db.updateStudent(st.id, { studentCode: e.target.value })} />
            ) : (
              <span>{st.studentCode}</span>
            )}
          </div>
          <div className="form-row">
            <label>Email</label>
            {editable ? (
              <input value={st.email} onChange={(e) => db.updateStudent(st.id, { email: e.target.value })} />
            ) : (
              <span>{st.email}</span>
            )}
          </div>
          <p>
            <b>Login:</b> {st.email} / demo
          </p>
        </div>
      )}
      {tab === 'Marking Periods' && <p>Current marking period grades use the school scale and category weights.</p>}
      {tab === 'Behavior Plus' && (
        <table className="data">
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {s.behaviors
              .filter((b) => b.studentId === st.id)
              .map((b) => (
                <tr key={b.id}>
                  <td>{b.date}</td>
                  <td>{b.kind}</td>
                  <td>{b.note}</td>
                </tr>
              ))}
            {!s.behaviors.some((b) => b.studentId === st.id) && (
              <tr>
                <td colSpan={3}>No behavior incidents recorded for {st.name}.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      {tab === 'Assessments' && (
        <table className="data">
          <thead>
            <tr>
              <th>Test</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {s.tests
              .filter((t) => t.classId === klass.id && !t.bank)
              .map((t) => {
                const att = s.attempts.find((a) => a.testId === t.id && a.studentId === st.id)
                return (
                  <tr key={t.id}>
                    <td>{t.name}</td>
                    <td>{att?.submitted ? 'Submitted' : att ? 'In progress' : 'Not started'}</td>
                  </tr>
                )
              })}
          </tbody>
        </table>
      )}
      {tab === 'Accounts' && <LinkedAccounts studentId={st.id} editable={editable} />}
    </>
  )
}

function LinkedAccounts({ studentId, editable }: { studentId: string; editable: boolean }) {
  const s = useStore()
  const parents = s.users.filter((u) => u.role === 'parent' && u.childIds?.includes(studentId))
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  return (
    <div className="panel">
      <p>Linked parent accounts can view this student’s grades.</p>
      <table className="data">
        <thead>
          <tr>
            <th>Parent</th>
            <th>Email</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {parents.map((p) => (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td>{p.email}</td>
              <td>
                {editable && (
                  <button className="linkish" onClick={() => db.unlinkParent(p.id, studentId)}>
                    Unlink
                  </button>
                )}
              </td>
            </tr>
          ))}
          {!parents.length && (
            <tr>
              <td colSpan={3}>No linked parents.</td>
            </tr>
          )}
        </tbody>
      </table>
      {editable && (
        <div style={{ marginTop: 12 }}>
          <div className="form-row">
            <label>Parent name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-row">
            <label>Parent email</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button
            className="btn"
            onClick={() => {
              if (!name.trim() || !email.trim()) return
              db.linkParent(studentId, name, email)
              setName('')
              setEmail('')
            }}
          >
            Link parent account
          </button>
        </div>
      )}
    </div>
  )
}

function AttendanceSlice({ klassId, studentId }: { klassId: string; studentId: string }) {
  const s = useStore()
  const rows = s.attendance.filter((a) => a.classId === klassId && a.studentId === studentId)
  return (
    <table className="data">
      <thead>
        <tr>
          <th>Date</th>
          <th>Code</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.date}>
            <td>{r.date}</td>
            <td>{r.code}</td>
          </tr>
        ))}
        {!rows.length && (
          <tr>
            <td colSpan={2}>No attendance recorded yet.</td>
          </tr>
        )}
      </tbody>
    </table>
  )
}
