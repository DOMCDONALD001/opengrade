import { useEffect, useMemo, useState } from 'react'
import type { Klass, Role, TurnInFile } from './types'
import * as db from './store'
import { getState, subscribe } from './store'
import { PrintOverlay, LessonPrintSheet } from './print'
import { attachmentFromFile } from './q-media'
import { RichText } from './rich-text'

function useStore() {
  const [s, setS] = useState(getState())
  useEffect(() => subscribe(() => setS(getState())), [])
  return s
}

const LESSON_TEMPLATES: Record<string, { label: string; headings: string[] }> = {
  blank: { label: 'Blank plan', headings: ['Notes'] },
  daily: { label: 'Daily lesson', headings: ['Objective', 'Activities', 'Assessment'] },
  lab: { label: 'Lab / investigation', headings: ['Objective', 'Materials', 'Procedure', 'Safety', 'Analysis'] },
  reading: { label: 'Reading / discussion', headings: ['Objective', 'Text / Passage', 'Discussion', 'Assessment'] },
}

const LESSON_SECTIONS = [
  'Objective',
  'Materials',
  'Warm-up',
  'Activities',
  'Direct Instruction',
  'Guided Practice',
  'Independent Practice',
  'Assessment',
  'Homework',
  'Differentiation',
  'Closure',
  'Notes',
  'Text / Passage',
  'Discussion',
  'Procedure',
  'Safety',
  'Analysis',
]

function shuffleIds(ids: string[]) {
  const a = [...ids]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const t = a[i]
    a[i] = a[j]
    a[j] = t
  }
  return a
}

function splitRoster(ids: string[], method: 'count' | 'size', n: number) {
  const shuffled = shuffleIds(ids)
  if (method === 'size') {
    const size = Math.max(1, n)
    const buckets: string[][] = []
    for (let i = 0; i < shuffled.length; i += size) buckets.push(shuffled.slice(i, i + size))
    return buckets.length ? buckets : [[]]
  }
  const count = Math.max(1, Math.min(n, Math.max(1, shuffled.length)))
  const buckets: string[][] = Array.from({ length: count }, () => [])
  shuffled.forEach((id, i) => buckets[i % count].push(id))
  return buckets
}

function WizardSteps({
  step,
  labels,
  onStep,
}: {
  step: number
  labels: string[]
  onStep: (n: number) => void
}) {
  return (
    <div className="wiz-ribbons">
      {labels.map((label, i) => (
        <button
          key={label}
          type="button"
          className={`step-ribbon ${step === i + 1 ? 'on' : ''}`}
          onClick={() => onStep(i + 1)}
        >
          Step {i + 1}: {label}
        </button>
      ))}
    </div>
  )
}

function LessonWizard({ klass, onCancel }: { klass: Klass; onCancel: () => void }) {
  const [step, setStep] = useState(1)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [period, setPeriod] = useState(klass.period || '')
  const [duration, setDuration] = useState('45 minutes')
  const [template, setTemplate] = useState('daily')
  const [headings, setHeadings] = useState<string[]>(LESSON_TEMPLATES.daily.headings)
  const [bodies, setBodies] = useState<Record<string, string>>({})
  const [standards, setStandards] = useState('')
  const [share, setShare] = useState(false)
  const [submit, setSubmit] = useState(false)

  const applyTemplate = (id: string) => {
    setTemplate(id)
    const next = LESSON_TEMPLATES[id]?.headings || ['Notes']
    setHeadings(next)
  }

  const toggleHeading = (h: string) => {
    setHeadings((cur) => (cur.includes(h) ? cur.filter((x) => x !== h) : [...cur, h]))
  }

  const create = () => {
    if (!title.trim()) {
      setStep(1)
      return
    }
    db.addLesson(klass.id, {
      title: title.trim(),
      date,
      period,
      duration,
      fromTemplate: template !== 'blank',
      sections: headings.map((heading) => ({ heading, body: bodies[heading] || '' })),
      standards: standards
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
      submitted: submit,
      shareWithStudents: share,
    })
    onCancel()
  }

  return (
    <div className="create-wrap">
      <div className="kicker">
        CLASSES / {klass.name.toUpperCase()} / LESSON PLANS / CREATE
      </div>
      <h1>
        {step === 1 ? 'Create Lesson Plan' : step === 2 ? 'Lesson Plan Options' : 'Write Lesson Plan'}
      </h1>
      <WizardSteps step={step} labels={['Info', 'Options', 'Write']} onStep={setStep} />
      {step === 1 && (
        <div className="create-test">
          <div className="ct-row">
            <label>Title</label>
            <div>
              <input value={title} onChange={(e) => setTitle(e.target.value)} />
              <div className="hint-inline">Ex: Cell Structure — Day 2</div>
            </div>
          </div>
          <div className="ct-row">
            <label>Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="ct-row">
            <label>Period of the Day</label>
            <div>
              <input className="narrow" value={period} onChange={(e) => setPeriod(e.target.value)} />
              <div className="hint-inline">Defaults to this class period.</div>
            </div>
          </div>
          <div className="ct-row">
            <label>Length</label>
            <select value={duration} onChange={(e) => setDuration(e.target.value)}>
              <option>30 minutes</option>
              <option>45 minutes</option>
              <option>50 minutes</option>
              <option>60 minutes</option>
              <option>90 minutes</option>
              <option>Block</option>
            </select>
          </div>
          <div className="ct-row">
            <label>Start From</label>
            <div>
              <select value={template} onChange={(e) => applyTemplate(e.target.value)}>
                {Object.entries(LESSON_TEMPLATES).map(([id, t]) => (
                  <option key={id} value={id}>
                    {t.label}
                  </option>
                ))}
              </select>
              <div className="hint-inline">Choose a layout, then pick sections on the next step.</div>
            </div>
          </div>
          <div className="create-actions">
            <button className="btn green" disabled={!title.trim()} onClick={() => setStep(2)}>
              Next &gt;
            </button>
            <button className="btn gray" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {step === 2 && (
        <div className="create-test">
          <div className="ct-row">
            <label>Sections to Include</label>
            <div className="create-checks">
              {LESSON_SECTIONS.map((h) => (
                <label key={h}>
                  <input type="checkbox" checked={headings.includes(h)} onChange={() => toggleHeading(h)} /> {h}
                </label>
              ))}
            </div>
          </div>
          <div className="ct-row">
            <label>Sharing</label>
            <div className="create-checks">
              <label>
                <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} /> Share plan
                with students
              </label>
              <label>
                <input type="checkbox" checked={submit} onChange={(e) => setSubmit(e.target.checked)} /> Submit to
                administrator when created
              </label>
            </div>
          </div>
          <div className="create-actions">
            <button className="btn" onClick={() => setStep(1)}>
              &lt; Back
            </button>
            <button className="btn green" onClick={() => setStep(3)}>
              Next &gt;
            </button>
            <button className="btn gray" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {step === 3 && (
        <div className="create-test">
          {headings.map((h) => (
            <div className="ct-row" key={h}>
              <label>{h}</label>
              <RichText
                minHeight={72}
                value={bodies[h] || ''}
                onChange={(html) => setBodies((cur) => ({ ...cur, [h]: html }))}
              />
            </div>
          ))}
          {!headings.length && <p className="muted">No sections selected. Go back and choose at least one.</p>}
          <div className="ct-row">
            <label>Standards</label>
            <div>
              <input
                value={standards}
                onChange={(e) => setStandards(e.target.value)}
                placeholder="MS-LS1-2, 8.EE.A.1"
              />
              <div className="hint-inline">Comma-separated codes.</div>
            </div>
          </div>
          <div className="create-actions">
            <button className="btn" onClick={() => setStep(2)}>
              &lt; Back
            </button>
            <button className="btn green" disabled={!title.trim() || !headings.length} onClick={create}>
              Create Lesson Plan
            </button>
            <button className="btn gray" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function LessonsPage({ klass }: { klass: Klass }) {
  const s = useStore()
  const items = s.lessons.filter((l) => l.classId === klass.id)
  const [creating, setCreating] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [printId, setPrintId] = useState<string | null>(null)
  const editing = items.find((l) => l.id === editId)

  if (creating) return <LessonWizard klass={klass} onCancel={() => setCreating(false)} />

  return (
    <>
      <div className="kicker">
        {s.schools.find((x) => x.id === klass.schoolId)?.name.toUpperCase()} / CLASSES / {klass.name.toUpperCase()} /
        LESSON PLANS
      </div>
      <div className="page-head">
        <h1>Lesson Plans</h1>
        <div className="toolbar">
          <button className="btn" onClick={() => setCreating(true)}>
            Create Lesson Plan
          </button>
        </div>
      </div>
      {editing && (
        <div className="panel">
          <strong>Manage lesson</strong>
          <div className="form-row">
            <label>Title</label>
            <input value={editing.title} onChange={(e) => db.updateLesson(editing.id, { title: e.target.value })} />
          </div>
          <div className="form-row">
            <label>Date</label>
            <input
              type="date"
              value={editing.date || ''}
              onChange={(e) => db.updateLesson(editing.id, { date: e.target.value })}
            />
          </div>
          <div className="form-row">
            <label>Period</label>
            <input
              value={editing.period || ''}
              onChange={(e) => db.updateLesson(editing.id, { period: e.target.value })}
            />
          </div>
          <div className="form-row">
            <label>Length</label>
            <input
              value={editing.duration || ''}
              onChange={(e) => db.updateLesson(editing.id, { duration: e.target.value })}
            />
          </div>
          {editing.sections.map((sec, i) => (
            <div className="form-row" key={`${sec.heading}-${i}`}>
              <label>
                <input
                  value={sec.heading}
                  onChange={(e) => {
                    const sections = editing.sections.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x))
                    db.updateLesson(editing.id, { sections })
                  }}
                />
              </label>
              <RichText
                minHeight={72}
                value={sec.body}
                onChange={(body) => {
                  const sections = editing.sections.map((x, j) => (j === i ? { ...x, body } : x))
                  db.updateLesson(editing.id, { sections })
                }}
              />
              <button
                className="linkish"
                onClick={() => db.updateLesson(editing.id, { sections: editing.sections.filter((_, j) => j !== i) })}
              >
                Remove section
              </button>
            </div>
          ))}
          <button
            className="linkish"
            onClick={() =>
              db.updateLesson(editing.id, {
                sections: [...editing.sections, { heading: 'New section', body: '' }],
              })
            }
          >
            + Add section
          </button>
          <div className="form-row">
            <label>Standards</label>
            <input
              value={editing.standards.join(', ')}
              onChange={(e) =>
                db.updateLesson(editing.id, {
                  standards: e.target.value
                    .split(',')
                    .map((x) => x.trim())
                    .filter(Boolean),
                })
              }
            />
          </div>
          <label>
            <input
              type="checkbox"
              checked={!!editing.shareWithStudents}
              onChange={(e) => db.updateLesson(editing.id, { shareWithStudents: e.target.checked })}
            />{' '}
            Share with students
          </label>
          <div className="toolbar">
            <button className="btn green" onClick={() => db.updateLesson(editing.id, { submitted: true })}>
              Submit
            </button>
            <button className="btn" onClick={() => setPrintId(editing.id)}>
              Print
            </button>
            <button className="btn ghost" onClick={() => setEditId(null)}>
              Done
            </button>
            <button
              className="btn danger"
              onClick={() => {
                db.deleteLesson(editing.id)
                setEditId(null)
              }}
            >
              Delete
            </button>
          </div>
        </div>
      )}
      <table className="data">
        <thead>
          <tr>
            <th>Lesson</th>
            <th>Date</th>
            <th>Length</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((lp) => (
            <tr key={lp.id}>
              <td>
                <a
                  href="#lp"
                  onClick={(e) => {
                    e.preventDefault()
                    setEditId(lp.id)
                  }}
                >
                  {lp.title}
                </a>
              </td>
              <td>{lp.date || '—'}</td>
              <td>{lp.duration || '—'}</td>
              <td>{lp.submitted ? 'Submitted' : 'Draft'}</td>
              <td>
                <button className="gear" onClick={() => setEditId(lp.id)}>
                  ⚙
                </button>
              </td>
            </tr>
          ))}
          {!items.length && (
            <tr>
              <td colSpan={5}>No lesson plans yet. Create one to get started.</td>
            </tr>
          )}
        </tbody>
      </table>
      {printId && (
        <PrintOverlay title="Lesson plan" onClose={() => setPrintId(null)}>
          <LessonPrintSheet lessonId={printId} />
        </PrintOverlay>
      )}
    </>
  )
}

function GroupWizard({ klass, onCancel }: { klass: Klass; onCancel: () => void }) {
  const roster = db.studentsInClass(klass.id)
  const [step, setStep] = useState(1)
  const [method, setMethod] = useState<'manual' | 'count' | 'size'>('manual')
  const [name, setName] = useState('')
  const [prefix, setPrefix] = useState('Group')
  const [count, setCount] = useState(2)
  const [size, setSize] = useState(4)
  const [visible, setVisible] = useState(true)
  const [picked, setPicked] = useState<string[]>([])
  const [seed, setSeed] = useState(0)

  const rosterKey = roster.map((st) => st.id).join(',')
  const buckets = useMemo(() => {
    const ids = rosterKey ? rosterKey.split(',') : []
    if (method === 'manual') return [picked]
    return splitRoster(ids, method, method === 'size' ? size : count)
  }, [method, picked, rosterKey, count, size, seed])

  const names = buckets.map((_, i) => (method === 'manual' ? name.trim() || 'New Group' : `${prefix.trim() || 'Group'} ${i + 1}`))

  const toggle = (id: string) => {
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))
  }

  const create = () => {
    if (method === 'manual' && !name.trim()) {
      setStep(1)
      return
    }
    db.addGroups(
      klass.id,
      buckets.map((studentIds, i) => ({
        name: names[i],
        studentIds,
        visibleToStudents: visible,
      })),
    )
    onCancel()
  }

  return (
    <div className="create-wrap">
      <div className="kicker">
        CLASSES / {klass.name.toUpperCase()} / STUDENT GROUPS / CREATE
      </div>
      <h1>
        {step === 1 ? 'Create Student Groups' : step === 2 ? 'Grouping Options' : 'Assign Students'}
      </h1>
      <WizardSteps step={step} labels={['Info', 'Options', 'Students']} onStep={setStep} />
      {step === 1 && (
        <div className="create-test">
          <div className="ct-row">
            <label>How to Form Groups</label>
            <div className="create-checks">
              <label>
                <input type="radio" checked={method === 'manual'} onChange={() => setMethod('manual')} /> One named
                group (pick students)
              </label>
              <label>
                <input type="radio" checked={method === 'count'} onChange={() => setMethod('count')} /> Split the
                class into a number of groups
              </label>
              <label>
                <input type="radio" checked={method === 'size'} onChange={() => setMethod('size')} /> Groups of a set
                size
              </label>
            </div>
          </div>
          {method === 'manual' ? (
            <div className="ct-row">
              <label>Group Name</label>
              <div>
                <input value={name} onChange={(e) => setName(e.target.value)} />
                <div className="hint-inline">Ex: Lab Group A</div>
              </div>
            </div>
          ) : (
            <div className="ct-row">
              <label>Name Prefix</label>
              <div>
                <input value={prefix} onChange={(e) => setPrefix(e.target.value)} />
                <div className="hint-inline">Groups will be named {prefix || 'Group'} 1, {prefix || 'Group'} 2, …</div>
              </div>
            </div>
          )}
          <div className="create-actions">
            <button
              className="btn green"
              disabled={method === 'manual' && !name.trim()}
              onClick={() => setStep(2)}
            >
              Next &gt;
            </button>
            <button className="btn gray" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {step === 2 && (
        <div className="create-test">
          {method === 'count' && (
            <div className="ct-row">
              <label>Number of Groups</label>
              <div>
                <input
                  className="narrow"
                  type="number"
                  min={1}
                  max={Math.max(1, roster.length)}
                  value={count}
                  onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))}
                />
                <div className="hint-inline">Students are split as evenly as possible.</div>
              </div>
            </div>
          )}
          {method === 'size' && (
            <div className="ct-row">
              <label>Students per Group</label>
              <div>
                <input
                  className="narrow"
                  type="number"
                  min={1}
                  max={Math.max(1, roster.length)}
                  value={size}
                  onChange={(e) => setSize(Math.max(1, Number(e.target.value) || 1))}
                />
                <div className="hint-inline">The last group may be smaller if the roster does not divide evenly.</div>
              </div>
            </div>
          )}
          {method === 'manual' && (
            <p className="muted">Pick members on the next step. You can change the roster later.</p>
          )}
          <div className="ct-row">
            <label>Visibility</label>
            <div className="create-checks">
              <label>
                <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} /> Students
                can see their group
              </label>
            </div>
          </div>
          <div className="create-actions">
            <button className="btn" onClick={() => setStep(1)}>
              &lt; Back
            </button>
            <button className="btn green" onClick={() => setStep(3)}>
              Next &gt;
            </button>
            <button className="btn gray" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {step === 3 && (
        <div className="create-test">
          {method === 'manual' ? (
            <div className="ct-row">
              <label>Members</label>
              <div className="create-checks">
                {roster.map((st) => (
                  <label key={st.id}>
                    <input type="checkbox" checked={picked.includes(st.id)} onChange={() => toggle(st.id)} /> {st.name}
                  </label>
                ))}
                {!roster.length && <span className="muted">No students enrolled yet.</span>}
              </div>
            </div>
          ) : (
            <>
              <p className="muted">
                Preview of {buckets.length} group{buckets.length === 1 ? '' : 's'} from {roster.length} students.
              </p>
              <div className="toolbar">
                <button className="btn ghost" onClick={() => setSeed((n) => n + 1)}>
                  Shuffle again
                </button>
              </div>
              <table className="data">
                <thead>
                  <tr>
                    <th>Group</th>
                    <th>Students</th>
                  </tr>
                </thead>
                <tbody>
                  {buckets.map((ids, i) => (
                    <tr key={names[i]}>
                      <td>{names[i]}</td>
                      <td>{ids.map((id) => roster.find((st) => st.id === id)?.name).filter(Boolean).join(', ') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <div className="create-actions">
            <button className="btn" onClick={() => setStep(2)}>
              &lt; Back
            </button>
            <button className="btn green" onClick={create}>
              Create Student Groups
            </button>
            <button className="btn gray" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function GroupsPage({ klass }: { klass: Klass }) {
  const s = useStore()
  const groups = s.groups.filter((g) => g.classId === klass.id)
  const roster = db.studentsInClass(klass.id)
  const [creating, setCreating] = useState(false)

  if (creating) return <GroupWizard klass={klass} onCancel={() => setCreating(false)} />

  return (
    <>
      <div className="kicker">
        {s.schools.find((x) => x.id === klass.schoolId)?.name.toUpperCase()} / CLASSES / {klass.name.toUpperCase()} /
        STUDENT GROUPS
      </div>
      <div className="page-head">
        <h1>Student Groups</h1>
        <div className="toolbar">
          <button className="btn" onClick={() => setCreating(true)}>
            Create Student Groups
          </button>
        </div>
      </div>
      {groups.map((g) => (
        <div className="panel" key={g.id}>
          <input value={g.name} onChange={(e) => db.updateGroup(g.id, { name: e.target.value })} />
          <label style={{ display: 'block', marginTop: 8 }}>
            <input
              type="checkbox"
              checked={!!g.visibleToStudents}
              onChange={(e) => db.updateGroup(g.id, { visibleToStudents: e.target.checked })}
            />{' '}
            Students can see this group
          </label>
          <div className="toolbar" style={{ marginTop: 8 }}>
            {roster.map((st) => (
              <label key={st.id} style={{ marginRight: 12 }}>
                <input
                  type="checkbox"
                  checked={g.studentIds.includes(st.id)}
                  onChange={() => db.toggleGroupStudent(g.id, st.id)}
                />{' '}
                {st.name}
              </label>
            ))}
          </div>
          <button className="btn danger" style={{ marginTop: 8 }} onClick={() => db.deleteGroup(g.id)}>
            Delete group
          </button>
        </div>
      ))}
      {!groups.length && <p className="muted">No groups yet. Create one, or split the class into several.</p>}
    </>
  )
}

function isImageFile(f: TurnInFile) {
  return (f.mime || '').startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/i.test(f.name)
}

function TurnInFiles({ files }: { files?: TurnInFile[] }) {
  if (!files?.length) return <span className="muted">—</span>
  return (
    <div className="ti-files">
      {files.map((f, i) =>
        isImageFile(f) ? (
          <a key={`${f.name}-${i}`} href={f.dataUrl} download={f.name} title={f.name}>
            <img src={f.dataUrl} alt={f.name} className="ti-thumb" />
          </a>
        ) : (
          <a key={`${f.name}-${i}`} className="ti-file" href={f.dataUrl} download={f.name}>
            {f.name}
          </a>
        ),
      )}
    </div>
  )
}

export function TurnInsPage({ klass, userId, role }: { klass: Klass; userId: string; role: Role }) {
  const s = useStore()
  const rows = s.turnIns.filter((t) => t.classId === klass.id)
  const asg = s.assignments.filter((a) => a.classId === klass.id)
  const roster = db.studentsInClass(klass.id)
  const [aid, setAid] = useState(asg[0]?.id || '')
  const [sid, setSid] = useState(role === 'student' ? userId : roster[0]?.id || '')
  const [note, setNote] = useState('')
  const [files, setFiles] = useState<TurnInFile[]>([])
  const [err, setErr] = useState('')

  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return
    setErr('')
    try {
      const next: TurnInFile[] = []
      for (const file of Array.from(list)) {
        next.push(await attachmentFromFile(file))
      }
      setFiles((cur) => [...cur, ...next].slice(0, 8))
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not attach that file.')
    }
  }

  const shown = role === 'student' ? rows.filter((r) => r.studentId === userId) : rows

  return (
    <>
      <div className="kicker">
        {s.schools.find((x) => x.id === klass.schoolId)?.name.toUpperCase()} / CLASSES / {klass.name.toUpperCase()} /
        TURN-INS
      </div>
      <div className="page-head">
        <h1>Turn-Ins</h1>
      </div>
      {(role === 'student' || role === 'teacher' || role === 'admin') && (
        <div className="panel">
          <div className="form-row">
            <label>Assignment</label>
            <select value={aid} onChange={(e) => setAid(e.target.value)}>
              {asg.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          {role !== 'student' && (
            <div className="form-row">
              <label>Student</label>
              <select value={sid} onChange={(e) => setSid(e.target.value)}>
                {roster.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="form-row">
            <label>Note</label>
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="form-row">
            <label>Files / images</label>
            <div>
              <input
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx,.txt,.csv,.ppt,.pptx,.xls,.xlsx"
                onChange={(e) => {
                  void addFiles(e.target.files)
                  e.target.value = ''
                }}
              />
              <div className="hint-inline">Photos, PDFs, or other files (about 1.5 MB each). Up to 8 attachments.</div>
              {err && <div className="login-err" style={{ marginTop: 8 }}>{err}</div>}
              {!!files.length && (
                <div className="ti-files" style={{ marginTop: 8 }}>
                  {files.map((f, i) => (
                    <span key={`${f.name}-${i}`} className="ti-chip">
                      {isImageFile(f) ? <img src={f.dataUrl} alt="" className="ti-thumb" /> : f.name}
                      <button
                        type="button"
                        className="linkish"
                        onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))}
                      >
                        Remove
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <button
            className="btn"
            disabled={!aid}
            onClick={() => {
              db.createTurnIn(klass.id, aid, role === 'student' ? userId : sid, note, files)
              setNote('')
              setFiles([])
              setErr('')
            }}
          >
            Submit Turn-In
          </button>
        </div>
      )}
      <table className="data">
        <thead>
          <tr>
            <th>Student</th>
            <th>Assignment</th>
            <th>Submitted</th>
            <th>Note</th>
            <th>Files</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.id}>
              <td>{s.students.find((st) => st.id === r.studentId)?.name}</td>
              <td>{asg.find((a) => a.id === r.assignmentId)?.name}</td>
              <td>{r.submittedAt.replace('T', ' ').slice(0, 16)}</td>
              <td>{r.note}</td>
              <td>
                <TurnInFiles files={r.files} />
              </td>
              <td>
                {(role === 'teacher' || role === 'admin' || r.studentId === userId) && (
                  <button className="btn danger" onClick={() => db.deleteTurnIn(r.id)}>
                    Delete
                  </button>
                )}
              </td>
            </tr>
          ))}
          {!shown.length && (
            <tr>
              <td colSpan={6}>No turn-ins yet.</td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  )
}
