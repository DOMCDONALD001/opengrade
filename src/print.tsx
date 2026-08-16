import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Klass, Question, Test } from './types'
import * as db from './store'
import { getState } from './store'
import { choiceCaption, choiceSrc } from './q-media'

export function PrintOverlay({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  useEffect(() => {
    document.body.classList.add('has-print')
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.classList.remove('has-print')
      document.body.style.overflow = prev
    }
  }, [])

  return createPortal(
    <div className="print-overlay">
      <div className="print-toolbar no-print">
        <strong>{title}</strong>
        <button className="btn" onClick={() => window.print()}>
          Print
        </button>
        <button className="btn ghost" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="print-paper">{children}</div>
    </div>,
    document.body,
  )
}

function schoolLine(classId?: string) {
  const s = getState()
  const klass = s.classes.find((c) => c.id === classId)
  const school = s.schools.find((x) => x.id === (klass?.schoolId || s.activeSchoolId))
  const period = s.periods.find((p) => p.id === s.activePeriodId)
  return { school, klass, period }
}

export function ReportCardSheets({ studentIds }: { studentIds: string[] }) {
  const s = getState()
  const school = s.schools.find((x) => x.id === s.activeSchoolId)
  const period = s.periods.find((p) => p.id === s.activePeriodId)
  const students = s.students.filter((st) => studentIds.includes(st.id))
  return (
    <>
      {students.map((st) => {
        const classes = s.classes.filter(
          (c) => !c.trash && s.enrollments.some((e) => e.classId === c.id && e.studentId === st.id),
        )
        const teacher = (cid: string) => s.users.find((u) => u.id === s.classes.find((c) => c.id === cid)?.teacherId)
        return (
          <article className="rcard" key={st.id}>
            <header className="rcard-head">
              <div className="rcard-brand">
                <div className="rcard-mark">O</div>
                <div>
                  <div className="rcard-school">{school?.name}</div>
                  <div className="rcard-sub">Opengrade Pro · Report Card</div>
                </div>
              </div>
              <div className="rcard-meta">
                {period?.name || 'Marking Period'}
                <br />
                {new Date().toLocaleDateString()}
              </div>
            </header>
            <h1>Report Card</h1>
            <div className="rcard-id">
              <div>
                <b>Student</b>
                <div>{st.name}</div>
              </div>
              <div>
                <b>Student ID</b>
                <div>{st.studentCode}</div>
              </div>
              <div>
                <b>Grade</b>
                <div>{classes[0]?.gradeLevel || '—'}</div>
              </div>
            </div>
            <table className="rcard-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Period</th>
                  <th>Teacher</th>
                  <th>Avg</th>
                  <th>Letter</th>
                  <th>Abs</th>
                  <th>Tar</th>
                  <th>Comments</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((c) => {
                  const avg = db.studentAverage(c.id, st.id)
                  const att = db.attendanceCounts(c.id, st.id)
                  const comment = s.comments.find((x) => x.classId === c.id && x.studentId === st.id)?.text || ''
                  return (
                    <tr key={c.id}>
                      <td>{c.name}</td>
                      <td>{c.period}</td>
                      <td>{teacher(c.id)?.name || '—'}</td>
                      <td>{avg == null ? '—' : `${avg}%`}</td>
                      <td>{avg == null ? '—' : db.letterFor(avg, c)}</td>
                      <td>{att.A}</td>
                      <td>{att.T}</td>
                      <td className="rcard-comment">{comment}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div className="rcard-signs">
              <div>
                Teacher / Principal ______________________
              </div>
              <div>Parent / Guardian ______________________</div>
            </div>
          </article>
        )
      })}
    </>
  )
}

export function ProgressReportSheets({
  studentIds,
  classId,
  detailed,
}: {
  studentIds: string[]
  classId?: string
  detailed?: boolean
}) {
  const s = getState()
  const school = s.schools.find((x) => x.id === s.activeSchoolId)
  const period = s.periods.find((p) => p.id === s.activePeriodId)
  const students = s.students.filter((st) => studentIds.includes(st.id))
  return (
    <>
      {students.map((st) => {
        const classes = s.classes.filter(
          (c) =>
            !c.trash &&
            s.enrollments.some((e) => e.classId === c.id && e.studentId === st.id) &&
            (!classId || c.id === classId),
        )
        return (
          <article className="rcard" key={st.id}>
            <header className="rcard-head">
              <div className="rcard-brand">
                <div className="rcard-mark">O</div>
                <div>
                  <div className="rcard-school">{school?.name}</div>
                  <div className="rcard-sub">
                    Opengrade Pro · {detailed ? 'Progress Report (Detail)' : 'Progress Report'}
                  </div>
                </div>
              </div>
              <div className="rcard-meta">
                {period?.name || 'Current period'}
                <br />
                {new Date().toLocaleDateString()}
              </div>
            </header>
            <h1>Progress Report</h1>
            <div className="rcard-id">
              <div>
                <b>Student</b>
                <div>{st.name}</div>
              </div>
              <div>
                <b>Student ID</b>
                <div>{st.studentCode}</div>
              </div>
            </div>
            {classes.map((c) => {
              const avg = db.studentAverage(c.id, st.id)
              const missing = db.missingAssignments(c.id, st.id)
              const asg = s.assignments.filter((a) => a.classId === c.id)
              return (
                <section key={c.id} className="prog-class">
                  <h2>
                    {c.name} <span>{avg == null ? '—' : `${db.letterFor(avg, c)} (${avg}%)`}</span>
                  </h2>
                  {detailed && (
                    <table className="rcard-table">
                      <thead>
                        <tr>
                          <th>Assignment</th>
                          <th>Category</th>
                          <th>Due</th>
                          <th>Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {asg.map((a) => {
                          const sc = s.scores.find((x) => x.assignmentId === a.id && x.studentId === st.id)
                          return (
                            <tr key={a.id}>
                              <td>{a.name}</td>
                              <td>{a.category}</td>
                              <td>{a.date}</td>
                              <td>
                                {sc?.mark || (sc?.points ?? '—')} / {a.points}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  )}
                  {!detailed && (
                    <p>
                      Missing assignments: {missing.length ? missing.map((a) => a.name).join(', ') : 'None'}
                    </p>
                  )}
                  {detailed && missing.length > 0 && (
                    <p>
                      <b>Missing:</b> {missing.map((a) => a.name).join(', ')}
                    </p>
                  )}
                </section>
              )
            })}
            <div className="rcard-signs">
              <div>Teacher ______________________</div>
              <div>Parent / Guardian ______________________</div>
            </div>
          </article>
        )
      })}
    </>
  )
}

function printAnswer(q: Question) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const figure = q.imageUrl && q.type !== 'image_labels' ? <img className="print-fig" src={q.imageUrl} alt="" /> : null
  if (q.type === 'multiple_choice' || q.type === 'multiple_select' || q.type === 'true_false') {
    const opts = q.type === 'true_false' ? ['True', 'False'] : q.options
    return (
      <>
        {figure}
        <ul className="print-choices">
          {opts.map((opt, i) => {
            const src = choiceSrc(q, i, opt)
            const caption = choiceCaption(q, i, opt)
            return (
              <li key={i}>
                <span className="bubble" /> {letters[i]}.{' '}
                {src ? <img className="print-choice-img" src={src} alt="" /> : null}
                {caption ? ` ${caption}` : null}
              </li>
            )
          })}
        </ul>
      </>
    )
  }
  if (q.type === 'matching') {
    return (
      <table className="print-match">
        <tbody>
          {(q.pairs || []).map((p, i) => (
            <tr key={i}>
              <td>{p.left}</td>
              <td className="print-line" />
              <td>{p.right}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )
  }
  if (q.type === 'fill_blank') {
    return <p className="print-prompt">{q.prompt.replace(/_/g, '________')}</p>
  }
  if (q.type === 'cloze') {
    return <p className="print-prompt">{q.prompt.replace(/\[[^\]]*\]/g, '________')}</p>
  }
  if (q.type === 'dropdown') {
    return <p className="print-prompt">{q.prompt.replace(/\[[^\]]*\]/g, '[ Choose... ]')}</p>
  }
  if (q.type === 'graph') {
    return (
      <>
        {figure}
        <p className="muted">Coordinate plane — plot the required points.</p>
      </>
    )
  }
  if (q.type === 'number_line') {
    return (
      <>
        {figure}
        <p className="muted">Number line — plot the solutions.</p>
      </>
    )
  }
  if (q.type === 'ordering') {
    return (
      <ol>
        {q.options.map((o, i) => (
          <li key={i}>{o}</li>
        ))}
      </ol>
    )
  }
  if (q.type === 'file_upload') {
    return <p className="muted">Attach file: ________________________</p>
  }
  if (q.type === 'instructions') return figure
  const lines = q.type === 'essay' ? 8 : 3
  return (
    <>
      {figure}
      {q.type === 'grid_in' || q.type === 'equation' ? (
        <div className="print-grid">{q.type === 'equation' ? 'Equation editor' : '[ \u00a0\u00a0\u00a0\u00a0 ]'}</div>
      ) : (
        <div className="print-lines">
          {Array.from({ length: lines }, (_, i) => (
            <div key={i} className="print-line" />
          ))}
        </div>
      )}
    </>
  )
}

export function TestPrintSheet({
  test,
  klass,
}: {
  test: Test
  klass?: Klass
}) {
  const info = schoolLine(klass?.id || test.classId)
  return (
    <article className="rcard test-print">
      <header className="rcard-head">
        <div>
          <div className="rcard-school">{info.school?.name}</div>
          <div className="rcard-sub">
            {info.klass?.name} · Period {info.klass?.period}
          </div>
        </div>
      </header>
      <h1>{test.name}</h1>
      <div className="test-name-line">
        <span>
          Name <span className="blank-long" />
        </span>
        <span>
          Period <span className="blank-short" />
        </span>
        <span>
          Date <span className="blank-mid" />
        </span>
      </div>
      {test.sections?.length
        ? test.sections.map((sec) => (
            <div key={sec.id}>
              <h2>{sec.name}</h2>
              {sec.intro ? <p className="intro-body">{sec.intro}</p> : null}
              {db.questionsForSection(test, sec.id).map((q, i) => (
                <section className="print-q" key={q.id}>
                  <h3>
                    {q.type === 'instructions' ? 'Instructions' : `${i + 1}.`}{' '}
                    {q.type !== 'fill_blank' && q.type !== 'cloze' && q.type !== 'dropdown' ? q.prompt : ''}
                    {q.type !== 'instructions' && <small> ({q.points} pt)</small>}
                  </h3>
                  {printAnswer(q)}
                </section>
              ))}
            </div>
          ))
        : test.questions.map((q, i) => (
            <section className="print-q" key={q.id}>
              <h3>
                {q.type === 'instructions' ? 'Instructions' : `${i + 1}.`}{' '}
                {q.type !== 'fill_blank' && q.type !== 'cloze' && q.type !== 'dropdown' ? q.prompt : ''}
                {q.type !== 'instructions' && <small> ({q.points} pt)</small>}
              </h3>
              {printAnswer(q)}
            </section>
          ))}
    </article>
  )
}

export function LessonPrintSheet({ lessonId }: { lessonId: string }) {
  const s = getState()
  const lp = s.lessons.find((l) => l.id === lessonId)
  if (!lp) return null
  const klass = s.classes.find((c) => c.id === lp.classId)
  return (
    <article className="rcard">
      <header className="rcard-head">
        <div className="rcard-school">{klass?.name} Lesson Plan</div>
        <div>{lp.date}</div>
      </header>
      <h1>{lp.title}</h1>
      {(lp.period || lp.duration) && (
        <p className="muted">
          {lp.period ? `Period ${lp.period}` : ''}
          {lp.period && lp.duration ? ' · ' : ''}
          {lp.duration || ''}
        </p>
      )}
      {lp.sections.map((sec) => (
        <section key={sec.heading}>
          <h2>{sec.heading}</h2>
          <p>{sec.body || '—'}</p>
        </section>
      ))}
      {lp.standards.length > 0 && (
        <p>
          <b>Standards:</b> {lp.standards.join(', ')}
        </p>
      )}
    </article>
  )
}

export function CommentPrintSheet({ classId }: { classId: string }) {
  const s = getState()
  const klass = s.classes.find((c) => c.id === classId)
  const students = db.studentsInClass(classId)
  return (
    <article className="rcard">
      <h1>{klass?.name} Comments</h1>
      <table className="rcard-table">
        <thead>
          <tr>
            <th>Student</th>
            <th>Comment</th>
          </tr>
        </thead>
        <tbody>
          {students.map((st) => (
            <tr key={st.id}>
              <td>{st.name}</td>
              <td>{s.comments.find((c) => c.classId === classId && c.studentId === st.id)?.text || ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  )
}
