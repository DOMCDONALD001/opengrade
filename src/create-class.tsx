import { useEffect, useState } from 'react'
import * as db from './store'
import { getState, subscribe } from './store'
import { CLASS_APPS, defaultClassApps } from './nav'
import type { ClassAppId } from './types'
import { NavIcon } from './icons'

function useStore() {
  const [s, setS] = useState(getState())
  useEffect(() => subscribe(() => setS(getState())), [])
  return s
}

const GRADES = [
  'Select...',
  'Kindergarten',
  '1st Grade',
  '2nd Grade',
  '3rd Grade',
  '4th Grade',
  '5th Grade',
  '6th Grade',
  '7th Grade',
  '8th Grade',
  '9th Grade',
  '10th Grade',
  '11th Grade',
  '12th Grade',
]

const SUBJECTS = [
  'Select one...',
  'English',
  'Math',
  'Science',
  'Social Studies',
  'PE',
  'Art',
  'Music',
  'World Language',
  'Elective',
]

const defaultScale = [
  { letter: 'A', min: 90 },
  { letter: 'B', min: 80 },
  { letter: 'C', min: 70 },
  { letter: 'D', min: 60 },
  { letter: 'F', min: 0 },
]

export function CreateClassWizard({
  step,
  onStep,
  onCancel,
  onCreated,
}: {
  step: 1 | 2 | 3
  onStep: (n: 1 | 2 | 3) => void
  onCancel: () => void
  onCreated: (classId: string) => void
}) {
  const s = useStore()
  const user = s.users.find((u) => u.id === s.sessionUserId)!
  const admin = user.role === 'admin'
  const [schoolId, setSchoolId] = useState(s.activeSchoolId)
  const [name, setName] = useState('')
  const [year, setYear] = useState('2025-2026')
  const [gp, setGp] = useState('1')
  const [period, setPeriod] = useState('')
  const [grade, setGrade] = useState('Select...')
  const [subject, setSubject] = useState('Select one...')
  const [sortBy, setSortBy] = useState<'last' | 'first'>('last')
  const [nameOrder, setNameOrder] = useState<'first_last' | 'last_first'>('first_last')
  const [msgTeacher, setMsgTeacher] = useState(true)
  const [discuss, setDiscuss] = useState(false)
  const [msgPeers, setMsgPeers] = useState(false)
  const [gb, setGb] = useState<'classic' | 'standards'>('classic')
  const [teacherId, setTeacherId] = useState(user.role === 'teacher' ? user.id : s.users.find((u) => u.role === 'teacher' && u.schoolId === schoolId)?.id || '')
  const [scale, setScale] = useState(defaultScale)
  const [apps, setApps] = useState<ClassAppId[]>(defaultClassApps())
  const teachers = s.users.filter((u) => u.role === 'teacher' && u.schoolId === schoolId)

  const finish = () => {
    if (!name.trim()) {
      onStep(1)
      return
    }
    const id = db.createClass({
      name: name.trim(),
      period: period.trim() || '1',
      subject: subject === 'Select one...' ? 'English' : subject,
      teacherId: admin ? teacherId : user.id,
      schoolId,
      yearLabel: `${year} GP ${gp}`,
      gradeLevel: grade === 'Select...' ? undefined : grade,
      gradingPeriod: gp,
      sortStudents: sortBy,
      nameOrder,
      allowStudentMessageTeacher: msgTeacher,
      allowDiscussionPosts: discuss,
      allowStudentMessageEachOther: msgPeers,
      gradebookConfig: gb,
      scale,
      apps,
    })
    db.setSchool(schoolId)
    onCreated(id)
  }

  return (
    <div className="create-wrap">
      <div className="kicker">CLASSES / CREATE NEW CLASS</div>
      <h1>{step === 1 ? 'Create New Class' : step === 2 ? 'Class Apps' : 'Grading Scale'}</h1>
      {step === 1 && (
        <>
          <div className="create-grid">
            <label>School</label>
            <select
              value={schoolId}
              onChange={(e) => {
                setSchoolId(e.target.value)
                const t = s.users.find((u) => u.role === 'teacher' && u.schoolId === e.target.value)
                if (t) setTeacherId(t.id)
              }}
              disabled={!admin}
            >
              {s.schools.filter((sch) => db.schoolsForUser(user.id).some((x) => x.id === sch.id)).map((sch) => (
                <option key={sch.id} value={sch.id}>
                  {sch.name}
                </option>
              ))}
            </select>
            <span className="help">Select the school to which this class belongs</span>

            <label>Class Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
            <span className="help">Ex: Biology</span>

            <label>School Year</label>
            <select value={year} onChange={(e) => setYear(e.target.value)}>
              <option>2024-2025</option>
              <option>2025-2026</option>
              <option>2026-2027</option>
            </select>
            <span />

            <label>Grading Period</label>
            <select className="narrow" value={gp} onChange={(e) => setGp(e.target.value)}>
              <option>1</option>
              <option>2</option>
              <option>3</option>
              <option>4</option>
            </select>
            <span className="help">The number of the semester, quarter, trimester, or other grading period.</span>

            <label>Period of the Day</label>
            <input className="narrow" value={period} onChange={(e) => setPeriod(e.target.value)} />
            <span className="help">Ex: 1, 1a, 07-08, 2nd</span>

            <label>Grade Level</label>
            <select value={grade} onChange={(e) => setGrade(e.target.value)}>
              {GRADES.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
            <span />

            <label>Subject</label>
            <select value={subject} onChange={(e) => setSubject(e.target.value)}>
              {SUBJECTS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
            <span />

            {admin && (
              <>
                <label>Teacher</label>
                <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <span className="help">Instructor for this class</span>
              </>
            )}

            <label>Sort Students</label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'last' | 'first')}>
              <option value="last">Last Name</option>
              <option value="first">First Name</option>
            </select>
            <span />

            <label>Name Order</label>
            <select value={nameOrder} onChange={(e) => setNameOrder(e.target.value as 'first_last' | 'last_first')}>
              <option value="first_last">First Last</option>
              <option value="last_first">Last, First</option>
            </select>
            <span />

            <span />
            <div className="create-checks">
              <label>
                <input type="checkbox" checked={msgTeacher} onChange={(e) => setMsgTeacher(e.target.checked)} /> Allow
                students to message teachers
              </label>
              <label>
                <input type="checkbox" checked={discuss} onChange={(e) => setDiscuss(e.target.checked)} /> Allow students
                to post topics to the discussion board
              </label>
              <label>
                <input type="checkbox" checked={msgPeers} onChange={(e) => setMsgPeers(e.target.checked)} /> Allow
                students to message each other
              </label>
            </div>
            <span />

            <label>Gradebook</label>
            <select value={gb} onChange={(e) => setGb(e.target.value as 'classic' | 'standards')}>
              <option value="classic">Classic Gradebook</option>
              <option value="standards">Standards Gradebook</option>
            </select>
            <span className="help">
              {gb === 'classic'
                ? 'I want to use a classic gradebook configuration.'
                : 'I want to use a standards-based gradebook.'}
            </span>
          </div>
          <div className="create-actions">
            <button className="btn green" disabled={!name.trim()} onClick={() => onStep(2)}>
              Next &gt;
            </button>
            <button className="btn gray" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </>
      )}
      {step === 2 && (
        <>
          <p>
            The class sidebar is a list of apps. Turn on only what this class needs — attendance, tests, lesson plans,
            and the rest. Gradebook is always included.
          </p>
          <div className="app-pick">
            {CLASS_APPS.map((app) => {
              const on = apps.includes(app.id)
              return (
                <label key={app.id} className={`app-chip ${on ? 'on' : ''}`}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(e) =>
                      setApps(e.target.checked ? [...apps, app.id] : apps.filter((id) => id !== app.id))
                    }
                  />
                  <span className="ico">
                    <NavIcon name={app.ico} />
                  </span>
                  {app.label}
                </label>
              )
            })}
          </div>
          <div className="toolbar">
            <button className="linkish" onClick={() => setApps(defaultClassApps())}>
              Select all
            </button>
            <button className="linkish" onClick={() => setApps([])}>
              Clear
            </button>
          </div>
          <div className="create-actions">
            <button className="btn gray" onClick={() => onStep(1)}>
              &lt; Back
            </button>
            <button className="btn green" onClick={() => onStep(3)}>
              Next &gt;
            </button>
            <button className="btn gray" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </>
      )}
      {step === 3 && (
        <>
          <p>Set the letter scale for this class. You can change this later in Settings.</p>
          <table className="data">
            <thead>
              <tr>
                <th>Letter</th>
                <th>Minimum %</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {scale.map((row, i) => (
                <tr key={i}>
                  <td>
                    <input
                      value={row.letter}
                      onChange={(e) =>
                        setScale(scale.map((x, j) => (j === i ? { ...x, letter: e.target.value } : x)))
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={row.min}
                      onChange={(e) =>
                        setScale(scale.map((x, j) => (j === i ? { ...x, min: Number(e.target.value) } : x)))
                      }
                    />
                  </td>
                  <td>
                    <button className="linkish" onClick={() => setScale(scale.filter((_, j) => j !== i))}>
                      Drop
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button className="linkish" onClick={() => setScale([...scale, { letter: 'N', min: 0 }])}>
            Add Row
          </button>
          <div className="create-actions">
            <button className="btn gray" onClick={() => onStep(2)}>
              &lt; Back
            </button>
            <button className="btn green" onClick={finish}>
              Create Class
            </button>
            <button className="btn gray" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export function CreateClassSidebar({ step, onStep }: { step: 1 | 2 | 3; onStep: (n: 1 | 2 | 3) => void }) {
  return (
    <div className="create-side">
      <h3>Create Class</h3>
      <button className={`step-ribbon ${step === 1 ? 'on' : ''}`} onClick={() => onStep(1)}>
        Step 1: Class Info
      </button>
      <button className={`step-ribbon ${step === 2 ? 'on' : ''}`} onClick={() => onStep(2)}>
        Step 2: Apps
      </button>
      <button className={`step-ribbon ${step === 3 ? 'on' : ''}`} onClick={() => onStep(3)}>
        Step 3: Grading Scale
      </button>
    </div>
  )
}
