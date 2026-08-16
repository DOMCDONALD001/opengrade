import { Fragment, useEffect, useRef, useState } from 'react'
import type { Klass, Question, QuestionType, Test } from './types'
import * as db from './store'
import { getState, subscribe } from './store'
import { PrintOverlay, TestPrintSheet } from './print'
import { choiceCaption, choiceSrc, fileToDataUrl, shuffleOrder } from './q-media'
import { StandardPills, StandardTagger } from './standards'
import { EquationEditor, EquationView } from './equation'
import { countFillBlanks, dropdownTokens, fillBlankTokens, Highlightable, rewriteDropdown, RichText, stripHtml } from './rich-text'
import { defaultGraphSpec, defaultNumberLine, GraphAuthor, GraphPlay, NumberLineAuthor, NumberLinePlay } from './graph'
import { PassageWizard } from './passage-wizard'

const TIME_LIMITS = ['None', '5 minutes', '10 minutes', '15 minutes', '30 minutes', '45 minutes', '60 minutes', '90 minutes']

function formatRemain(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

function TestTimer({ remainMs, label }: { remainMs: number; label?: string }) {
  const warn = remainMs <= 60_000
  return (
    <span className={`test-timer ${warn ? 'warn' : ''}`} title={label || 'Time remaining'}>
      {formatRemain(remainMs)}
    </span>
  )
}

const TYPES: { type: QuestionType; label: string }[] = [
  { type: 'multiple_choice', label: 'Multiple Choice' },
  { type: 'multiple_select', label: 'Multiple Choice, Multi-Select' },
  { type: 'true_false', label: 'True/False' },
  { type: 'instructions', label: 'Instructions Only' },
  { type: 'matching', label: 'Matching' },
  { type: 'short_answer', label: 'Short Answer' },
  { type: 'essay', label: 'Essay' },
  { type: 'fill_blank', label: 'Fill-In-The-Blank' },
  { type: 'cloze', label: 'Cloze' },
  { type: 'file_upload', label: 'File Upload' },
  { type: 'image_labels', label: 'Image Labels' },
  { type: 'bucketing', label: 'Bucketing' },
  { type: 'ordering', label: 'Ordering' },
  { type: 'grid_in', label: 'Grid-In' },
  { type: 'equation', label: 'Equation Editor' },
  { type: 'graph', label: 'Interactive Graph' },
  { type: 'dropdown', label: 'Inline Dropdown' },
  { type: 'number_line', label: 'Number Line' },
]

const PLACEHOLDERS: Record<QuestionType, string> = {
  multiple_choice: 'Type the question. Add answer choices below and mark the correct one.',
  multiple_select: 'Type the question. Students may select more than one correct choice.',
  true_false: 'Type a statement that is true or false.',
  instructions: 'Type directions that appear before students answer. This item is not scored.',
  matching: 'Type a short prompt, then add pairs to match.',
  short_answer: 'Type a question that students answer in a short written response.',
  essay: 'Type the writing prompt for this essay.',
  fill_blank: 'Jack and _ went up the _. Each underscore becomes a blank.',
  cloze: 'The [cat] sat on the [mat]. Put each missing word in [brackets].',
  file_upload: 'Tell students what file to upload (lab photo, essay draft, etc.).',
  image_labels: 'Ask students to label the image. Add an image URL and labels below.',
  bucketing: 'Tell students how to sort the items into buckets.',
  ordering: 'Ask students to put the steps or items in the correct order.',
  grid_in: 'Type the question. Students enter a number as the answer.',
  equation: 'Type the question. Students build the answer with the equation editor.',
  graph: 'Type the question. Students plot points on the coordinate plane.',
  dropdown: 'The graph is shifted [up|down] from f(x). Put choices in [brackets] with | between them.',
  number_line: 'Graph the solutions on the number line. Click to plot each point.',
}

function typeLabel(type: QuestionType) {
  return TYPES.find((t) => t.type === type)?.label || type
}

function ImageField({
  value,
  onChange,
  compact,
}: {
  value: string
  onChange: (url: string) => void
  compact?: boolean
}) {
  return (
    <div className={`img-field ${compact ? 'compact' : ''}`}>
      {value ? <img src={value} alt="" /> : <span className="img-empty">No image</span>}
      <label className="btn outline img-upload">
        Upload
        <input
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            try {
              onChange(await fileToDataUrl(file))
            } catch {
              /* ignore unreadable files */
            }
          }}
        />
      </label>
      <input
        value={isUrlPreview(value) ? value : ''}
        placeholder="or paste image URL"
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button type="button" className="linkish" onClick={() => onChange('')}>
          Remove
        </button>
      )}
    </div>
  )
}

function isUrlPreview(value: string) {
  return value.startsWith('http') || (value.startsWith('/') && !value.startsWith('/9j'))
}

function OptionMedia({ q, i, opt }: { q: Question; i: number; opt: string }) {
  const src = choiceSrc(q, i, opt)
  const caption = choiceCaption(q, i, opt)
  return (
    <span className="choice-body">
      {src ? <img className="choice-img" src={src} alt="" /> : null}
      {caption ? <span>{caption}</span> : null}
    </span>
  )
}

export function playerHash(testId: string, reviewStudentId?: string) {
  const p = new URLSearchParams()
  p.set('player', testId)
  if (reviewStudentId) p.set('review', reviewStudentId)
  return `#${p.toString()}`
}

export function readPlayerHash(hash = window.location.hash) {
  const raw = hash.replace(/^#/, '')
  if (!raw.includes('player=')) return null
  const p = new URLSearchParams(raw)
  const testId = p.get('player')
  if (!testId) return null
  return { testId, review: p.get('review') || undefined }
}

export function launchPlayer(testId: string, opts?: { review?: string; newTab?: boolean }) {
  const hash = playerHash(testId, opts?.review)
  if (opts?.newTab) {
    window.open(`${window.location.pathname}${window.location.search}${hash}`, '_blank')
    return
  }
  window.location.hash = hash
}

export function exitPlayer() {
  if (window.opener) {
    window.close()
    return
  }
  const url = `${window.location.pathname}${window.location.search}`
  window.history.pushState('', document.title, url)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

function useStore() {
  const [s, setS] = useState(getState())
  useEffect(() => subscribe(() => setS(getState())), [])
  return s
}

export function TestsPage({
  klass,
  testId,
  onOpen,
  onBack,
}: {
  klass: Klass
  testId?: string
  onOpen: (id: string) => void
  onBack: () => void
}) {
  const s = useStore()
  const user = s.users.find((u) => u.id === s.sessionUserId)
  const [creating, setCreating] = useState(false)
  const [fromBank, setFromBank] = useState(false)
  const [qId, setQId] = useState('')
  const [saved, setSaved] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [optsOpen, setOptsOpen] = useState(false)
  const [editingTest, setEditingTest] = useState(false)
  const [printing, setPrinting] = useState(false)
  const [tagQId, setTagQId] = useState('')
  const [pickStd, setPickStd] = useState(false)
  const [pickStdIds, setPickStdIds] = useState<string[]>([])
  const [pickBank, setPickBank] = useState(false)
  const [pickPassage, setPickPassage] = useState(false)
  const [passWiz, setPassWiz] = useState(false)
  const test = s.tests.find((t) => t.id === testId)
  const q = test?.questions.find((x) => x.id === qId)
  const studentView = user?.role === 'student' || user?.role === 'parent'

  if (studentView) {
    return <TestsTable klass={klass} onOpen={onOpen} onCreate={() => {}} />
  }

  if (!testId && creating) {
    return (
      <CreateTestForm
        klass={klass}
        onCancel={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false)
          onOpen(id)
        }}
      />
    )
  }

  if (!testId && fromBank) {
    return (
      <AssignFromBank
        klass={klass}
        onCancel={() => setFromBank(false)}
        onAssigned={(id) => {
          setFromBank(false)
          onOpen(id)
        }}
      />
    )
  }

  if (!testId) {
    return (
      <TestsTable
        klass={klass}
        onOpen={onOpen}
        onCreate={() => setCreating(true)}
        onFromBank={() => setFromBank(true)}
      />
    )
  }

  if (!test) return <p>Test not found.</p>

  if (editingTest) {
    return (
      <CreateTestForm
        klass={klass}
        existing={test}
        onCancel={() => setEditingTest(false)}
        onCreated={() => setEditingTest(false)}
        onSaved={() => setEditingTest(false)}
      />
    )
  }

  if (passWiz) {
    return (
      <PassageWizard
        testId={test.id}
        sectionId={test.sections?.[test.sections.length - 1]?.id}
        onClose={() => setPassWiz(false)}
        onDone={(_pid, qids) => {
          setPassWiz(false)
          setSaved(true)
          if (qids[0]) setQId(qids[0])
        }}
      />
    )
  }

  if (q) {
    return (
      <QuestionEditor
        testId={test.id}
        question={q}
        testName={test.name}
        onPreview={() => launchPlayer(test.id, { newTab: true })}
        onCancel={() => setQId('')}
        onSaved={() => {
          setSaved(true)
          setQId('')
        }}
        onCreateNew={() => {
          const id = db.addQuestion(test.id, 'multiple_choice', '', q.sectionId)
          setQId(id)
        }}
      />
    )
  }

  const school = s.schools.find((x) => x.id === klass.schoolId)
  const totalPts = test.questions.reduce((n, item) => n + item.points, 0)
  const gbAsg = s.assignments.find((a) => a.testId === test.id)
  const patchSettings = (p: Partial<import('./types').TestSettings>) =>
    db.updateTest(test.id, { settings: { ...db.defaultTestSettings(), ...test.settings, ...p } })

  return (
    <>
      <div className="kicker">
        {school?.name} &gt; Classes &gt; {klass.name} &gt; Tests &gt; Test Library &gt; {test.name}
      </div>
      {saved && <div className="success-bar">SUCCESS! You have edited a question.</div>}
      <h1>{test.name}</h1>
      <div className="toolbar test-tools">
        <button className="btn gray" onClick={onBack}>
          ← Back to Test Library
        </button>
        <div style={{ position: 'relative' }}>
          <button className="btn outline" onClick={() => setAddOpen((v) => !v)}>
            + Add New...
          </button>
          {addOpen && (
            <div className="menu">
              <button
                onClick={() => {
                  setAddOpen(false)
                  setQId(db.addQuestion(test.id, 'multiple_choice', ''))
                }}
              >
                + Question
              </button>
              <button
                onClick={() => {
                  setAddOpen(false)
                  setPickBank(true)
                }}
              >
                Question from Question Bank
              </button>
              <button
                onClick={() => {
                  setAddOpen(false)
                  setPickStd(true)
                }}
              >
                Select Questions by Standards
              </button>
              <button
                onClick={() => {
                  setAddOpen(false)
                  setPickPassage(true)
                }}
              >
                Question from Passage Bank
              </button>
              <button
                onClick={() => {
                  setAddOpen(false)
                  setPassWiz(true)
                }}
              >
                Passage + items
              </button>
              <button
                onClick={() => {
                  setAddOpen(false)
                  db.addTestSection(test.id)
                }}
              >
                + Section
              </button>
            </div>
          )}
        </div>
        <button className="btn outline" onClick={() => launchPlayer(test.id, { newTab: true })}>
          Preview
        </button>
        <button
          className="btn"
          onClick={() => {
            if (test.bank && !test.classId) {
              const copyId = db.assignBankTest(test.id, klass.id)
              if (copyId) onOpen(copyId)
              return
            }
            db.updateTest(test.id, { assignedTo: 'class' })
          }}
        >
          {test.bank && !test.classId ? `Assign to ${klass.name}` : test.assignedTo === 'class' ? 'Assigned to Class' : 'Assign to Class'}
        </button>
        <button className="btn outline" onClick={() => setEditingTest(true)}>
          Edit Test
        </button>
        <button className="btn outline" onClick={() => setOptsOpen((v) => !v)}>
          Options
        </button>
        <span style={{ flex: 1 }} />
        <button className="btn outline" onClick={() => setPrinting(true)}>
          Print
        </button>
      </div>
      {pickStd && test && (
        <div className="panel">
          <strong>Add questions tagged with standards</strong>
          <p className="muted">Pick standards, then add matching questions from other tests in the bank.</p>
          <StandardTagger ids={pickStdIds} onChange={setPickStdIds} />
          <table className="data" style={{ marginTop: 12 }}>
            <thead>
              <tr>
                <th>Question</th>
                <th>From</th>
                <th>Standards</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pickStdIds.length === 0 ? (
                <tr>
                  <td colSpan={4}>Tag one or more standards to find questions.</td>
                </tr>
              ) : (
                <>
                  {s.tests
                    .filter((t) => t.id !== test.id)
                    .flatMap((t) =>
                      t.questions
                        .filter((item) => (item.standardIds || []).some((id) => pickStdIds.includes(id)))
                        .map((item) => (
                          <tr key={`${t.id}-${item.id}`}>
                            <td>{item.prompt || '(untitled question)'}</td>
                            <td>{t.name}</td>
                            <td>
                              <StandardPills ids={item.standardIds} />
                            </td>
                            <td>
                              <button
                                className="btn"
                                onClick={() =>
                                  db.copyQuestionToTest(
                                    t.id,
                                    item.id,
                                    test.id,
                                    test.sections?.[test.sections.length - 1]?.id,
                                  )
                                }
                              >
                                Add
                              </button>
                            </td>
                          </tr>
                        )),
                    )}
                  {(s.questionBank || [])
                    .filter((item) => (item.standardIds || []).some((id) => pickStdIds.includes(id)))
                    .map((item) => (
                      <tr key={item.id}>
                        <td>{item.prompt || '(untitled question)'}</td>
                        <td>{item.sourceSet || item.itemBank || 'Question Bank'}</td>
                        <td>
                          <StandardPills ids={item.standardIds} />
                        </td>
                        <td>
                          <button
                            className="btn"
                            onClick={() =>
                              db.copyBankQuestionToTest(
                                item.id,
                                test.id,
                                test.sections?.[test.sections.length - 1]?.id,
                              )
                            }
                          >
                            Add
                          </button>
                        </td>
                      </tr>
                    ))}
                </>
              )}
            </tbody>
          </table>
          <button className="btn ghost" style={{ marginTop: 8 }} onClick={() => setPickStd(false)}>
            Done
          </button>
        </div>
      )}
      {pickBank && test && (
        <QuestionBankPicker
          testId={test.id}
          sectionId={test.sections?.[test.sections.length - 1]?.id}
          onClose={() => setPickBank(false)}
        />
      )}
      {pickPassage && test && (
        <PassageBankPicker
          testId={test.id}
          sectionId={test.sections?.[test.sections.length - 1]?.id}
          onClose={() => setPickPassage(false)}
          onOpenQuestion={(id) => setQId(id)}
          onCreatePassage={() => {
            setPickPassage(false)
            setPassWiz(true)
          }}
        />
      )}
      {optsOpen && (
        <div className="panel">
          <div className="form-row">
            <label>Test name</label>
            <input value={test.name} onChange={(e) => db.updateTest(test.id, { name: e.target.value })} />
          </div>
          <div className="form-row">
            <label>Assigned to</label>
            <select
              value={test.assignedTo}
              onChange={(e) => db.updateTest(test.id, { assignedTo: e.target.value as 'class' | 'groups' })}
            >
              <option value="class">Whole class</option>
              <option value="groups">Groups</option>
            </select>
          </div>
          <div className="form-row">
            <label>Gradebook</label>
            <div>
              <label>
                <input
                  type="checkbox"
                  checked={test.settings?.postToGradebook !== false}
                  onChange={(e) => patchSettings({ postToGradebook: e.target.checked })}
                />{' '}
                When a student submits, post the score to the gradebook
              </label>
              {gbAsg ? (
                <div className="hint-inline">
                  In the gradebook as “{gbAsg.name}” ({gbAsg.points} pts). Delete that assignment if you want to add this
                  test again.
                </div>
              ) : (
                <>
                  <div className="hint-inline">
                    {test.classId
                      ? 'This test is not in the gradebook. Add it now, or wait until a student submits.'
                      : 'Assign this test to a class before adding it to a gradebook.'}
                  </div>
                  <button
                    className="btn"
                    style={{ marginTop: 8 }}
                    disabled={!test.classId}
                    onClick={() => db.addTestToGradebook(test.id)}
                  >
                    Add to Gradebook
                  </button>
                </>
              )}
            </div>
          </div>
          <label>
            <input
              type="checkbox"
              checked={!!test.settings?.highlighter}
              onChange={(e) => patchSettings({ highlighter: e.target.checked })}
            />{' '}
            Highlighter tool
          </label>
          <br />
          <label>
            <input
              type="checkbox"
              checked={!!test.settings?.notepad}
              onChange={(e) => patchSettings({ notepad: e.target.checked })}
            />{' '}
            Notepad tool
          </label>
          <br />
          <label>
            <input
              type="checkbox"
              checked={!!test.settings?.calculator}
              onChange={(e) => patchSettings({ calculator: e.target.checked })}
            />{' '}
            Calculator tool
          </label>
          <br />
          <label>
            <input
              type="checkbox"
              checked={!!test.settings?.magnifier}
              onChange={(e) => patchSettings({ magnifier: e.target.checked })}
            />{' '}
            Magnifier tool
          </label>
          <div className="form-row" style={{ marginTop: 8 }}>
            <label>Time limit</label>
            <div>
              <select
                value={test.settings?.timeLimit || 'None'}
                onChange={(e) => patchSettings({ timeLimit: e.target.value })}
              >
                {TIME_LIMITS.map((opt) => (
                  <option key={opt}>{opt}</option>
                ))}
              </select>
              <div className="hint-inline">When time hits zero the test submits and the teacher is messaged.</div>
            </div>
          </div>
          <div className="form-row" style={{ marginTop: 8 }}>
            <label>Availability</label>
            <div>
              <button
                className="btn green"
                onClick={() => db.updateTest(test.id, { available: true })}
              >
                Open now
              </button>{' '}
              <button className="btn gray" onClick={() => db.updateTest(test.id, { available: false })}>
                Close now
              </button>
              <div className="muted" style={{ marginTop: 8 }}>
                Status: {db.testAccessLabel(test)}
              </div>
            </div>
          </div>
          <div className="form-row">
            <label>Opens</label>
            <input
              type="datetime-local"
              value={test.openAt || ''}
              onChange={(e) => db.updateTest(test.id, { openAt: e.target.value })}
            />
          </div>
          <div className="form-row">
            <label>Closes</label>
            <input
              type="datetime-local"
              value={test.closeAt || ''}
              onChange={(e) => db.updateTest(test.id, { closeAt: e.target.value })}
            />
          </div>
          <div className="form-row" style={{ marginTop: 8 }}>
            <label>Answer viewing</label>
            <select
              value={test.settings?.answerViewing || 'Students may view answers after completing test'}
              onChange={(e) => patchSettings({ answerViewing: e.target.value })}
            >
              <option>Students may view answers after completing test</option>
              <option>Students may not view answers</option>
              <option>Show answers after teacher review</option>
            </select>
          </div>
          <div className="form-row">
            <label>Passages</label>
            <select
              value={test.settings?.passageLayout || 'above'}
              onChange={(e) => patchSettings({ passageLayout: e.target.value as 'above' | 'side' })}
            >
              <option value="above">Above the question</option>
              <option value="side">Beside the question</option>
            </select>
          </div>
          <button className="btn danger" onClick={() => { db.deleteTest(test.id); onBack() }}>
            Delete test
          </button>
        </div>
      )}
      {(test.sections?.length
        ? test.sections.map((sec) => ({
            key: sec.id,
            section: sec,
            questions: db.questionsForSection(test, sec.id),
          }))
        : [{ key: 'all', section: null, questions: test.questions }]
      ).map((block, bi) => (
        <div className="test-section" key={block.key}>
          {block.section && (
            <div className="section-head">
              <div className="section-title">
                <span className="muted">Section {bi + 1}</span>
                <input
                  value={block.section.name}
                  onChange={(e) => db.updateTestSection(test.id, block.section!.id, { name: e.target.value })}
                  placeholder="Section name"
                />
              </div>
              <RichText
                minHeight={56}
                placeholder="Introduction students see before this section starts"
                value={block.section.intro || ''}
                onChange={(intro) => db.updateTestSection(test.id, block.section!.id, { intro })}
              />
              <div className="toolbar">
                <button
                  className="btn outline"
                  onClick={() => setQId(db.addQuestion(test.id, 'multiple_choice', '', block.section!.id))}
                >
                  + Question
                </button>
                <button
                  className="btn danger"
                  onClick={() => db.deleteTestSection(test.id, block.section!.id)}
                >
                  Delete section
                </button>
              </div>
            </div>
          )}
          <table className="data q-table">
            <thead>
              <tr>
                <th className="th-g">#</th>
                <th className="th-sky">Question</th>
                <th className="th-sky">Type</th>
                <th className="th-sky">Points</th>
                <th className="th-sky">Standards</th>
                <th className="th-sky" />
              </tr>
            </thead>
            <tbody>
              {block.questions.map((item, i) => {
                const gi = test.questions.findIndex((q) => q.id === item.id)
                return (
                  <tr
                    key={item.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      const from = Number(e.dataTransfer.getData('text/plain'))
                      if (!Number.isNaN(from) && gi >= 0) db.moveQuestion(test.id, from, gi)
                    }}
                  >
                    <td>
                      <span
                        className="drag"
                        title="Drag to reorder"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', String(gi))
                          e.dataTransfer.effectAllowed = 'move'
                        }}
                      >
                        ⋮⋮
                      </span>{' '}
                      {i + 1}
                    </td>
                    <td>
                      <a
                        href="#q"
                        onClick={(e) => {
                          e.preventDefault()
                          setQId(item.id)
                        }}
                      >
                        {item.prompt || '(untitled question)'}
                      </a>
                    </td>
                    <td>{typeLabel(item.type)}</td>
                    <td>{item.points}</td>
                    <td>
                      <StandardPills ids={item.standardIds} />
                      <div>
                        <button
                          className="btn outline"
                          onClick={() => setTagQId(tagQId === item.id ? '' : item.id)}
                        >
                          Tag
                        </button>
                      </div>
                      {tagQId === item.id && (
                        <StandardTagger
                          ids={item.standardIds}
                          onChange={(ids) => db.updateQuestion(test.id, item.id, { standardIds: ids })}
                        />
                      )}
                    </td>
                    <td>
                      <button className="gear" onClick={() => setQId(item.id)}>
                        ⚙
                      </button>
                      <button className="linkish" onClick={() => db.deleteQuestion(test.id, item.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                )
              })}
              {!block.questions.length && (
                <tr>
                  <td colSpan={6}>
                    No questions in this section yet.{' '}
                    {block.section ? 'Use + Question above.' : 'Use + Add New… to create one.'}
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td />
                <td>{block.section ? `${block.section.name} total` : 'Total'}</td>
                <td />
                <td>{block.questions.reduce((n, q) => n + q.points, 0)}</td>
                <td>0 tagged</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      ))}
      {test.sections && test.sections.length > 0 && (
        <p className="muted">
          Test total: {totalPts} points across {test.sections.length} sections
        </p>
      )}
      <AttemptResults testId={test.id} />
      {printing && (
        <PrintOverlay title="Print test" onClose={() => setPrinting(false)}>
          <TestPrintSheet test={test} klass={klass} />
        </PrintOverlay>
      )}
    </>
  )
}

function TestsTable({
  klass,
  onOpen,
  onCreate,
  onFromBank,
}: {
  klass: Klass
  onOpen: (id: string) => void
  onCreate: () => void
  onFromBank?: () => void
}) {
  const s = useStore()
  const user = s.users.find((u) => u.id === s.sessionUserId)
  const canEdit = user?.role === 'admin' || user?.role === 'teacher'
  const [createOpen, setCreateOpen] = useState(false)
  const tests = db.testsForClass(klass.id, user?.role)
  const classTests = tests.filter((t) => !(t.bank && !t.classId))
  const bankGroups = new Map<string, Test[]>()
  for (const t of tests) {
    if (!(t.bank && !t.classId)) continue
    const name = t.itemBank || 'Item Bank'
    const list = bankGroups.get(name) || []
    list.push(t)
    bankGroups.set(name, list)
  }
  const colSpan = canEdit ? 5 : 4
  const renderRow = (t: Test) => {
    const access = db.testAccess(t)
    const inBank = access === 'bank'
    const att = user?.role === 'student' ? s.attempts.find((a) => a.testId === t.id && a.studentId === user.id) : undefined
    return (
      <tr key={t.id}>
        <td>
          {canEdit ? (
            <a
              href="#t"
              onClick={(e) => {
                e.preventDefault()
                onOpen(t.id)
              }}
            >
              {t.name}
            </a>
          ) : (
            t.name
          )}
        </td>
        <td>
          <span className={`status-pill ${access}`}>{db.testAccessLabel(t)}</span>
        </td>
        {canEdit && (
          <td className="muted">
            {t.openAt ? `Opens ${t.openAt.replace('T', ' ')}` : '—'}
            <br />
            {t.closeAt ? `Closes ${t.closeAt.replace('T', ' ')}` : '—'}
          </td>
        )}
        <td>{t.questions.length}</td>
        <td>
          {canEdit ? (
            <div className="toolbar">
              {inBank ? (
                <button
                  className="btn"
                  onClick={() => {
                    const copyId = db.assignBankTest(t.id, klass.id)
                    if (copyId) onOpen(copyId)
                  }}
                >
                  Assign to Class
                </button>
              ) : (
                <button
                  className={access === 'open' ? 'btn gray' : 'btn green'}
                  onClick={() => db.updateTest(t.id, { available: access === 'open' ? false : true })}
                >
                  {access === 'open' ? 'Close' : 'Open'}
                </button>
              )}
              <button className="btn outline" onClick={() => launchPlayer(t.id, { newTab: true })}>
                Preview
              </button>
              <button className="gear" onClick={() => onOpen(t.id)}>
                ⚙
              </button>
            </div>
          ) : att?.submitted ? (
            <button
              className="btn"
              onClick={() => {
                const cfg = { ...db.defaultTestSettings(), ...t.settings }
                if (cfg.answerViewing === 'Students may not view answers') return
                launchPlayer(t.id, { review: user!.id })
              }}
            >
              {att.earned ?? 0} / {att.possible ?? 0}
            </button>
          ) : access !== 'open' ? (
            <button className="btn gray" disabled>
              {access === 'scheduled' ? 'Not open yet' : 'Closed'}
            </button>
          ) : (
            <button className="btn green" onClick={() => launchPlayer(t.id)}>
              {att ? 'Continue' : 'Take'}
            </button>
          )}
        </td>
      </tr>
    )
  }
  return (
    <>
      <div className="kicker">
        {s.schools.find((x) => x.id === klass.schoolId)?.name} &gt; Classes &gt; {klass.name} &gt; Tests &amp; Quizzes
      </div>
      <div className="page-head">
        <h1>{klass.name} Tests & Quizzes</h1>
        {canEdit && (
          <div style={{ position: 'relative' }}>
            <button className="btn outline" onClick={() => setCreateOpen((v) => !v)}>
              + Create a Test or Quiz
            </button>
            {createOpen && (
              <div className="menu">
                <button
                  onClick={() => {
                    setCreateOpen(false)
                    onCreate()
                  }}
                >
                  Blank test or quiz
                </button>
                <button
                  onClick={() => {
                    setCreateOpen(false)
                    onFromBank?.()
                  }}
                >
                  Use or assign from Test Bank
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {canEdit && (
        <p className="muted">
          Tests in the bank stay with you until you assign them. Use Create a Test or Quiz → Use or assign from Test Bank, or add PARCC items one at a time with Question from Question Bank.
        </p>
      )}
      <table className="data">
        <thead>
          <tr>
            <th>Test</th>
            <th>Status</th>
            {canEdit && <th>Schedule</th>}
            <th>Questions</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {classTests.map(renderRow)}
          {[...bankGroups.entries()].map(([name, items]) => (
            <Fragment key={name}>
              <tr className="bank-group">
                <td colSpan={colSpan}>{name}</td>
              </tr>
              {items.map(renderRow)}
            </Fragment>
          ))}
        </tbody>
      </table>
    </>
  )
}

function AssignFromBank({
  klass,
  onCancel,
  onAssigned,
}: {
  klass: Klass
  onCancel: () => void
  onAssigned: (id: string) => void
}) {
  const s = useStore()
  const school = s.schools.find((x) => x.id === klass.schoolId)
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const tests = db.bankTests().filter((t) => {
    if (!query) return true
    return (
      t.name.toLowerCase().includes(query) ||
      (t.itemBank || '').toLowerCase().includes(query) ||
      (t.settings?.subject || '').toLowerCase().includes(query)
    )
  })
  const groups = new Map<string, typeof tests>()
  for (const t of tests) {
    const name = t.itemBank || 'Test Bank'
    const list = groups.get(name) || []
    list.push(t)
    groups.set(name, list)
  }
  return (
    <>
      <div className="kicker">
        {school?.name} &gt; Classes &gt; {klass.name} &gt; Tests &amp; Quizzes
      </div>
      <div className="page-head">
        <h1>Assign from Test Bank</h1>
        <button className="btn gray" onClick={onCancel}>
          Cancel
        </button>
      </div>
      <p className="muted">
        Choose a released test to copy into {klass.name}. Students see it after you assign. You can still add individual items later from the question bank.
      </p>
      <div className="bank-filters">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the test bank…" />
      </div>
      {tests.length === 0 ? (
        <p className="muted">No tests in the bank match that search.</p>
      ) : (
        [...groups.entries()].map(([name, items]) => (
          <div key={name}>
            <h2 className="bank-set-h">{name}</h2>
            <table className="data">
              <thead>
                <tr>
                  <th>Test</th>
                  <th>Subject</th>
                  <th>Grade</th>
                  <th>Questions</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id}>
                    <td>{t.name}</td>
                    <td>{t.settings?.subject || '—'}</td>
                    <td>
                      {t.settings?.gradeMin || '—'}
                      {t.settings?.gradeMax && t.settings.gradeMax !== t.settings.gradeMin
                        ? `–${t.settings.gradeMax}`
                        : ''}
                    </td>
                    <td>{t.questions.length}</td>
                    <td>
                      <div className="toolbar">
                        <button
                          className="btn"
                          onClick={() => {
                            const copyId = db.assignBankTest(t.id, klass.id)
                            if (copyId) onAssigned(copyId)
                          }}
                        >
                          Assign to Class
                        </button>
                        <button className="btn outline" onClick={() => launchPlayer(t.id, { newTab: true })}>
                          Preview
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
    </>
  )
}

function QuestionBankPicker({
  testId,
  sectionId,
  onClose,
}: {
  testId: string
  sectionId?: string
  onClose: () => void
}) {
  const s = useStore()
  const [q, setQ] = useState('')
  const [setName, setSetName] = useState('All sets')
  const [added, setAdded] = useState<Record<string, boolean>>({})
  const items = s.questionBank || []
  const sets = [...new Set(items.map((item) => item.sourceSet).filter(Boolean))] as string[]
  const query = q.trim().toLowerCase()
  const filtered = items.filter((item) => {
    if (setName !== 'All sets' && item.sourceSet !== setName) return false
    if (!query) return true
    return (
      (item.prompt || '').toLowerCase().includes(query) ||
      (item.sourceSet || '').toLowerCase().includes(query) ||
      (item.itemBank || '').toLowerCase().includes(query) ||
      (item.rationale || '').toLowerCase().includes(query)
    )
  })
  return (
    <div className="panel">
      <strong>Question Bank</strong>
      <p className="muted">Add released items to this test. PARCC Item Bank questions include the official item figure.</p>
      <div className="bank-filters">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions…" />
        <select value={setName} onChange={(e) => setSetName(e.target.value)}>
          <option>All sets</option>
          {sets.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <table className="data" style={{ marginTop: 12 }}>
        <thead>
          <tr>
            <th>Item</th>
            <th>Set</th>
            <th>Type</th>
            <th>Standards</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <tr>
              <td colSpan={5}>No questions match.</td>
            </tr>
          ) : (
            filtered.map((item) => (
              <tr key={item.id}>
                <td>
                  <div className="bank-item">
                    {item.imageUrl && <img className="bank-thumb" src={item.imageUrl} alt="" />}
                    <span>{item.prompt || '(untitled question)'}</span>
                  </div>
                </td>
                <td>{item.sourceSet || item.itemBank || '—'}</td>
                <td>{TYPES.find((t) => t.type === item.type)?.label || item.type}</td>
                <td>
                  <StandardPills ids={item.standardIds} />
                </td>
                <td>
                  <button
                    className="btn"
                    disabled={added[item.id]}
                    onClick={() => {
                      const id = db.copyBankQuestionToTest(item.id, testId, sectionId)
                      if (id) setAdded((prev) => ({ ...prev, [item.id]: true }))
                    }}
                  >
                    {added[item.id] ? 'Added' : 'Add'}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <button className="btn ghost" style={{ marginTop: 8 }} onClick={onClose}>
        Done
      </button>
    </div>
  )
}

function PassageBankPicker({
  testId,
  sectionId,
  onClose,
  onOpenQuestion,
  onCreatePassage,
}: {
  testId: string
  sectionId?: string
  onClose: () => void
  onOpenQuestion: (id: string) => void
  onCreatePassage?: () => void
}) {
  const s = useStore()
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const passages = s.passages.filter(
    (p) =>
      !query ||
      p.title.toLowerCase().includes(query) ||
      p.subject.toLowerCase().includes(query) ||
      p.paragraphs.some((para) => para.toLowerCase().includes(query)),
  )
  return (
    <div className="panel">
      <strong>Passage Bank</strong>
      <p className="muted">Add a question attached to a reading passage from the bank, or create a new passage set.</p>
      <div className="toolbar" style={{ marginBottom: 10 }}>
        <button
          className="btn"
          onClick={() => {
            onClose()
            onCreatePassage?.()
          }}
        >
          Create passage + items
        </button>
      </div>
      <div className="bank-filters">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search passages…" />
      </div>
      <table className="data" style={{ marginTop: 12 }}>
        <thead>
          <tr>
            <th>Passage</th>
            <th>Grade</th>
            <th>Subject</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {passages.length === 0 ? (
            <tr>
              <td colSpan={4}>No passages match.</td>
            </tr>
          ) : (
            passages.map((p) => (
              <tr key={p.id}>
                <td>{p.title}</td>
                <td>{p.grade}</td>
                <td>{p.subject}</td>
                <td>
                  <button
                    className="btn"
                    onClick={() => {
                      const qid = db.addQuestion(testId, 'multiple_choice', `Questions about “${p.title}”`, sectionId)
                      if (qid) {
                        db.linkPassage(testId, qid, p.id)
                        onOpenQuestion(qid)
                      }
                    }}
                  >
                    Add question
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <button className="btn ghost" style={{ marginTop: 8 }} onClick={onClose}>
        Done
      </button>
    </div>
  )
}

function CreateTestForm({
  klass,
  existing,
  onCancel,
  onCreated,
  onSaved,
}: {
  klass: Klass
  existing?: Test
  onCancel: () => void
  onCreated: (id: string) => void
  onSaved?: () => void
}) {
  const s = useStore()
  const cfg = { ...db.defaultTestSettings(), ...existing?.settings }
  const [title, setTitle] = useState(existing?.name || '')
  const [subject, setSubject] = useState(cfg.subject || klass.subject || 'All Subjects')
  const [gradeMin, setGradeMin] = useState(cfg.gradeMin || '7th Grade')
  const [gradeMax, setGradeMax] = useState(cfg.gradeMax || '7th Grade')
  const [timeLimit, setTimeLimit] = useState(cfg.timeLimit || 'None')
  const [crossOut, setCrossOut] = useState(!!cfg.crossOut)
  const [hideNav, setHideNav] = useState(!!cfg.hideNav)
  const [hideLetters, setHideLetters] = useState(!!cfg.hideLetters)
  const [randomize, setRandomize] = useState(!!cfg.randomize)
  const [showInstructions, setShowInstructions] = useState(!!cfg.showInstructions)
  const [highlighter, setHighlighter] = useState(!!cfg.highlighter)
  const [notepad, setNotepad] = useState(!!cfg.notepad)
  const [magnifier, setMagnifier] = useState(!!cfg.magnifier)
  const [calculator, setCalculator] = useState(!!cfg.calculator)
  const [protractor, setProtractor] = useState(!!cfg.protractor)
  const [answerViewing, setAnswerViewing] = useState(cfg.answerViewing)
  const [postGb, setPostGb] = useState(cfg.postToGradebook !== false)
  const school = s.schools.find((x) => x.id === klass.schoolId)

  return (
    <>
      <div className="kicker">
        {school?.name} &gt; Classes &gt; {klass.name} &gt; Tests &amp; Quizzes
      </div>
      <h1>
        {klass.name} - {existing ? 'Edit Test or Quiz' : 'Create a Test or Quiz'}
      </h1>
      <div className="create-test">
        <div className="ct-row">
          <label>Title</label>
          <div>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
            <div className="hint-inline">The name of your test, e.g. Mid-Century Painters.</div>
          </div>
        </div>
        <div className="ct-row">
          <label>Subject</label>
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option>All Subjects</option>
            <option>English</option>
            <option>Math</option>
            <option>Science</option>
            <option>Social Studies</option>
            <option>PE</option>
          </select>
        </div>
        <div className="ct-row">
          <label>Minimum/Maximum Grade Level</label>
          <div className="ct-inline">
            <select value={gradeMin} onChange={(e) => setGradeMin(e.target.value)}>
              {['3rd Grade', '4th Grade', '5th Grade', '6th Grade', '7th Grade', '8th Grade'].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
            <select value={gradeMax} onChange={(e) => setGradeMax(e.target.value)}>
              {['3rd Grade', '4th Grade', '5th Grade', '6th Grade', '7th Grade', '8th Grade'].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="ct-row">
          <label>Time Limit</label>
          <select value={timeLimit} onChange={(e) => setTimeLimit(e.target.value)}>
            {TIME_LIMITS.map((opt) => (
              <option key={opt}>{opt}</option>
            ))}
          </select>
        </div>
        <div className="ct-row">
          <label>Default Display Options</label>
          <div>
            <label><input type="checkbox" checked={crossOut} onChange={(e) => setCrossOut(e.target.checked)} /> Allow students to cross out answers</label>
            <label><input type="checkbox" checked={hideNav} onChange={(e) => setHideNav(e.target.checked)} /> Hide question navigation bar</label>
            <label><input type="checkbox" checked={hideLetters} onChange={(e) => setHideLetters(e.target.checked)} /> Hide answer choice letters</label>
            <label><input type="checkbox" checked={randomize} onChange={(e) => setRandomize(e.target.checked)} /> Randomize question order</label>
            <label><input type="checkbox" checked={showInstructions} onChange={(e) => setShowInstructions(e.target.checked)} /> Show question type instructions</label>
          </div>
        </div>
        <div className="ct-row">
          <label>Tools</label>
          <div>
            <label><input type="checkbox" checked={highlighter} onChange={(e) => setHighlighter(e.target.checked)} /> Highlighter</label>
            <label><input type="checkbox" checked={notepad} onChange={(e) => setNotepad(e.target.checked)} /> Notepad</label>
            <label><input type="checkbox" checked={magnifier} onChange={(e) => setMagnifier(e.target.checked)} /> Magnifier</label>
            <label><input type="checkbox" checked={calculator} onChange={(e) => setCalculator(e.target.checked)} /> Calculator</label>
            <label><input type="checkbox" checked={protractor} onChange={(e) => setProtractor(e.target.checked)} /> Protractor</label>
          </div>
        </div>
        <div className="ct-row">
          <label>Answer Viewing</label>
          <select value={answerViewing} onChange={(e) => setAnswerViewing(e.target.value)}>
            <option>Students may view answers after completing test</option>
            <option>Students may not view answers</option>
            <option>Show answers after teacher review</option>
          </select>
        </div>
        <div className="ct-row">
          <label>Gradebook</label>
          <div>
            <label>
              <input type="checkbox" checked={postGb} onChange={(e) => setPostGb(e.target.checked)} /> When a student
              submits, add the auto-score to the class gradebook as an assignment
            </label>
          </div>
        </div>
        <a href="#more" className="linkish">More options and tags...</a>
        <div className="toolbar" style={{ marginTop: 18 }}>
          <button
            className="btn green"
            onClick={() => {
              if (!title.trim()) return
              const settings = {
                subject,
                gradeMin,
                gradeMax,
                timeLimit,
                crossOut,
                hideNav,
                hideLetters,
                randomize,
                showInstructions,
                highlighter,
                notepad,
                magnifier,
                calculator,
                protractor,
                answerViewing,
                postToGradebook: postGb,
              }
              if (existing) {
                db.updateTest(existing.id, {
                  name: title.trim(),
                  settings: { ...db.defaultTestSettings(), ...existing.settings, ...settings },
                })
                onSaved?.()
                return
              }
              onCreated(db.addTest(klass.id, title, settings))
            }}
          >
            {existing ? 'Save Test' : 'Submit'}
          </button>
          <button className="btn gray" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </>
  )
}

function QuestionEditor({
  testId,
  question,
  testName,
  onPreview,
  onCancel,
  onSaved,
  onCreateNew,
}: {
  testId: string
  question: Question
  testName: string
  onPreview: () => void
  onCancel: () => void
  onSaved: () => void
  onCreateNew: () => void
}) {
  const s = useStore()
  const [modal, setModal] = useState(false)
  const [passWiz, setPassWiz] = useState(false)
  const [showPassage, setShowPassage] = useState(true)
  const patch = (p: Partial<Question>) => db.updateQuestion(testId, question.id, p)
  const blanks = countFillBlanks(question.prompt)

  if (passWiz) {
    return (
      <PassageWizard
        testId={testId}
        linkQuestionId={question.id}
        onClose={() => setPassWiz(false)}
        onDone={() => setPassWiz(false)}
      />
    )
  }

  return (
    <div className="q-card">
      <h1 className="q-title">Add Question to {testName}</h1>
      <div className="q-row">
        <label>Question type</label>
        <select
          value={question.type}
          onChange={(e) => {
            const type = e.target.value as QuestionType
            const extra: Partial<Question> = { type }
            if (type === 'matching' && !question.pairs?.length) extra.pairs = [{ left: '', right: '' }]
            if (type === 'ordering' && question.options.length < 2) extra.options = ['First', 'Second', 'Third']
            if ((type === 'grid_in' || type === 'equation') && !question.options.length) extra.options = ['']
            if (type === 'bucketing') {
              extra.options = question.options.length ? question.options : ['Bucket A', 'Bucket B']
              extra.pairs = question.pairs?.length ? question.pairs : [{ left: 'Item 1', right: 'Bucket A' }]
            }
            if (type === 'image_labels' && !question.pairs?.length) {
              extra.options = ['Label A', 'Label B']
              extra.pairs = [
                { left: '1', right: 'Label A' },
                { left: '2', right: 'Label B' },
              ]
            }
            if (type === 'multiple_choice' || type === 'multiple_select') {
              extra.options = question.options.length >= 4 ? question.options : ['', '', '', '']
            }
            if (type === 'graph' && !question.graph) extra.graph = defaultGraphSpec()
            if (type === 'number_line' && !question.numberLine) extra.numberLine = defaultNumberLine()
            if (type === 'dropdown' && !question.prompt.includes('|')) {
              extra.prompt = question.prompt || 'The graph of g(x) is shifted [*up|down] from the graph of f(x).'
            }
            if (type === 'instructions') extra.points = 0
            if (type === 'cloze' || type === 'fill_blank' || type === 'matching' || type === 'ordering' || type === 'grid_in' || type === 'equation' || type === 'graph' || type === 'dropdown' || type === 'number_line') {
              extra.autoScore = true
            }
            patch(extra)
          }}
        >
          {TYPES.map((t) => (
            <option key={t.type} value={t.type}>
              {t.label}
            </option>
          ))}
        </select>
        <a href="#help" style={{ marginLeft: 12 }}>
          Need help with creating questions?
        </a>
      </div>
      <div className="q-row">
        <label>
          Question text
          <div>
            <a href="#tools">show tools</a>
          </div>
        </label>
        <div className="q-field">
          {question.type === 'fill_blank' && (
            <p className="hint-inline">
              Type an underscore (_) for each blank. Jack and _ went up the _ creates two answers.
            </p>
          )}
          {question.type === 'cloze' && (
            <p className="hint-inline">
              Put the missing word in [brackets]. The [cat] sat on the [mat] creates two blanks.
            </p>
          )}
          {question.type === 'grid_in' && (
            <p className="hint-inline">Students enter a number. Set the correct value below.</p>
          )}
          {question.type === 'equation' && (
            <p className="hint-inline">Students answer with the equation editor. Set the correct expression below.</p>
          )}
          {question.type === 'graph' && (
            <p className="hint-inline">Students plot points on the graph you set up below. Display-only graphs can sit above dropdowns.</p>
          )}
          {question.type === 'number_line' && (
            <p className="hint-inline">Students click the number line to plot solution points.</p>
          )}
          {question.type === 'dropdown' && (
            <p className="hint-inline">
              Put choices in [brackets] with | between them. Mark the correct choice with a star: The graph is shifted [*up|down].
            </p>
          )}
          {question.type === 'instructions' && (
            <p className="hint-inline">Instructions have no answer. They appear as an “i” in the test navigator.</p>
          )}
          {question.type === 'fill_blank' || question.type === 'cloze' || question.type === 'dropdown' ? (
            <textarea
              rows={5}
              value={stripHtml(question.prompt) === question.prompt ? question.prompt : stripHtml(question.prompt)}
              placeholder={PLACEHOLDERS[question.type]}
              onChange={(e) => {
                const prompt = e.target.value
                if (question.type === 'dropdown') {
                  const keys = dropdownTokens(prompt)
                    .filter((p): p is Extract<typeof p, { kind: 'drop' }> => p.kind === 'drop')
                    .map((p) => p.correct)
                  patch({ prompt, options: keys })
                  return
                }
                if (question.type !== 'fill_blank') {
                  patch({ prompt })
                  return
                }
                const n = countFillBlanks(prompt)
                const opts = question.options.slice(0, n)
                while (opts.length < n) opts.push('')
                patch({ prompt, options: opts })
              }}
            />
          ) : (
            <RichText
              value={question.prompt}
              placeholder={PLACEHOLDERS[question.type]}
              onChange={(prompt) => patch({ prompt })}
            />
          )}
          {question.type === 'fill_blank' && (
            <div className="fill-preview-box">
              <span className="hint-inline">Student preview</span>
              <FillBlankPlay prompt={question.prompt} values={[]} onChange={() => {}} />
            </div>
          )}
          {question.type === 'cloze' && (
            <div className="fill-preview-box">
              <span className="hint-inline">Student preview</span>
              <ClozePlay prompt={question.prompt} values={[]} onChange={() => {}} />
            </div>
          )}
          {question.type === 'dropdown' && (
            <div className="fill-preview-box">
              <span className="hint-inline">Student preview</span>
              <DropdownPlay prompt={question.prompt} values={[]} onChange={() => {}} />
            </div>
          )}
        </div>
      </div>
      {question.type !== 'image_labels' && (
        <div className="q-row">
          <label>Figure</label>
          <div>
            <p className="hint-inline">Optional graph, table, or diagram shown with the question.</p>
            <ImageField value={question.imageUrl || ''} onChange={(imageUrl) => patch({ imageUrl })} />
          </div>
        </div>
      )}
      {(question.type === 'multiple_choice' || question.type === 'multiple_select') && (
        <>
          <div className="q-row">
            <label>Answer Options</label>
            <div>
              <label>
                <input
                  type="checkbox"
                  checked={!!question.useImages}
                  onChange={(e) => patch({ useImages: e.target.checked })}
                />{' '}
                Use images
              </label>{' '}
              <label>
                <input
                  type="checkbox"
                  checked={!!question.randomizeChoices}
                  onChange={(e) => patch({ randomizeChoices: e.target.checked })}
                />{' '}
                Randomize
              </label>
            </div>
          </div>
          <div className="q-row">
            <label>Answer Choices</label>
            <div>
              {(question.options.length ? question.options : ['', '', '', '']).map((opt, i) => {
                const on = (question.correct || []).includes(i)
                const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
                return (
                  <div className="choice-block" key={i}>
                    <div className="choice-row">
                      <b className="choice-let">{letters[i] || i + 1}.</b>
                      <input
                        value={choiceCaption(question, i, opt)}
                        placeholder="Answer text (optional if you add an image)"
                        onChange={(e) => {
                          const opts = [...question.options]
                          while (opts.length <= i) opts.push('')
                          opts[i] = e.target.value
                          patch({ options: opts })
                        }}
                      />
                      <button
                        className={on ? 'mark-ok' : 'mark-no'}
                        title="Mark correct"
                        onClick={() => {
                          const cur = question.correct || []
                          const next =
                            question.type === 'multiple_choice'
                              ? [i]
                              : on
                                ? cur.filter((x) => x !== i)
                                : [...cur, i]
                          patch({ correct: next })
                        }}
                      >
                        {on ? '✓' : '×'}
                      </button>
                      <button
                        className="linkish"
                        onClick={() => {
                          const options = question.options.filter((_, j) => j !== i)
                          const choiceImages = (question.choiceImages || []).filter((_, j) => j !== i)
                          const correct = (question.correct || [])
                            .filter((x) => x !== i)
                            .map((x) => (x > i ? x - 1 : x))
                          patch({ options, choiceImages, correct })
                        }}
                      >
                        ×
                      </button>
                    </div>
                    <ImageField
                      compact
                      value={choiceSrc(question, i, opt)}
                      onChange={(url) => {
                        const options = [...question.options]
                        while (options.length <= i) options.push('')
                        if (!options[i] && url) options[i] = `__img_${i}`
                        if (options[i].startsWith('__img_') && !url) options[i] = ''
                        const choiceImages = [...(question.choiceImages || [])]
                        while (choiceImages.length < options.length) choiceImages.push('')
                        choiceImages[i] = url
                        patch({ options, choiceImages, useImages: choiceImages.some(Boolean) || question.useImages })
                      }}
                    />
                  </div>
                )
              })}
              <button
                className="linkish"
                onClick={() => patch({ options: [...question.options, ''] })}
              >
                + add more choices
              </button>
            </div>
          </div>
        </>
      )}
      {question.type === 'true_false' && (
        <div className="q-row">
          <label>Answer</label>
          <select
            value={question.tfAnswer || 'True'}
            onChange={(e) => patch({ tfAnswer: e.target.value as 'True' | 'False' })}
          >
            <option>True</option>
            <option>False</option>
          </select>
        </div>
      )}
      {question.type === 'fill_blank' && (
        <>
          <div className="q-row">
            <label>Scoring option</label>
            <div>
              <label>
                <input type="radio" checked={question.autoScore !== false} onChange={() => patch({ autoScore: true })} />{' '}
                Auto-Score
              </label>{' '}
              <label>
                <input type="radio" checked={question.autoScore === false} onChange={() => patch({ autoScore: false })} />{' '}
                Manually Review
              </label>
            </div>
          </div>
          <div className="q-row">
            <label>Input option</label>
            <label>
              <input
                type="checkbox"
                checked={!!question.numericOnly}
                onChange={(e) => patch({ numericOnly: e.target.checked })}
              />{' '}
              Numeric Only
            </label>
          </div>
          <div className="q-row">
            <label>Answers</label>
            <div>
              {blanks === 0
                ? 'Type _ or ___ or [] in the question for each blank. Every placeholder adds another answer.'
                : Array.from({ length: blanks }, (_, i) => (
                    <div className="choice-row" key={i}>
                      <span style={{ width: 70, color: '#666' }}>Blank {i + 1}</span>
                      <input
                        value={question.options[i] || ''}
                        onChange={(e) => {
                          const opts = [...question.options]
                          while (opts.length < blanks) opts.push('')
                          opts[i] = e.target.value
                          patch({ options: opts })
                        }}
                      />
                    </div>
                  ))}
            </div>
          </div>
          <div className="q-row">
            <label>Case-sensitive?</label>
            <input
              type="checkbox"
              checked={!!question.caseSensitive}
              onChange={(e) => patch({ caseSensitive: e.target.checked })}
            />
          </div>
        </>
      )}
      {(question.type === 'short_answer' || question.type === 'essay') && (
        <div className="q-row">
          <label>Text limit</label>
          <div>
            <label>
              <input
                type="radio"
                checked={question.textLimitUnit !== 'characters'}
                onChange={() => patch({ textLimitUnit: 'words' })}
              />{' '}
              Words
            </label>{' '}
            <label>
              <input
                type="radio"
                checked={question.textLimitUnit === 'characters'}
                onChange={() => patch({ textLimitUnit: 'characters' })}
              />{' '}
              Characters
            </label>{' '}
            <input
              style={{ width: 70 }}
              type="number"
              value={question.textLimit ?? 500}
              onChange={(e) => patch({ textLimit: Number(e.target.value) })}
            />
          </div>
        </div>
      )}
      {question.type === 'matching' && (
        <div className="q-row">
          <label>Matching items</label>
          <div>
            <MatchingEditor question={question} patch={patch} />
          </div>
        </div>
      )}
      {question.type === 'cloze' && (
        <>
          <div className="q-row">
            <label>Scoring option</label>
            <div>
              <label>
                <input type="radio" checked={question.autoScore !== false} onChange={() => patch({ autoScore: true })} />{' '}
                Auto-Score
              </label>{' '}
              <label>
                <input type="radio" checked={question.autoScore === false} onChange={() => patch({ autoScore: false })} />{' '}
                Manually Review
              </label>
            </div>
          </div>
          <div className="q-row">
            <label>Answers</label>
            <div>
              <p className="hint-inline">Blanks are taken from [brackets] in the question text.</p>
              {(question.prompt.match(/\[([^\]]*)\]/g) || []).length === 0
                ? 'Type [answer] in the question for each blank.'
                : (question.prompt.match(/\[([^\]]*)\]/g) || []).map((m, i) => (
                    <div key={i} className="choice-row">
                      <span style={{ width: 70, color: '#666' }}>Blank {i + 1}</span>
                      <span>{m.slice(1, -1) || '(empty)'}</span>
                    </div>
                  ))}
              <label>
                <input
                  type="checkbox"
                  checked={!!question.caseSensitive}
                  onChange={(e) => patch({ caseSensitive: e.target.checked })}
                />{' '}
                Case-sensitive
              </label>
            </div>
          </div>
        </>
      )}
      {question.type === 'file_upload' && (
        <div className="q-row">
          <label>Allowed files</label>
          <div>
            <input
              value={question.options[0] || ''}
              placeholder="pdf, doc, png"
              onChange={(e) => patch({ options: [e.target.value] })}
            />
            <p className="hint-inline">Comma-separated extensions. Students upload a file; the name is saved with the attempt.</p>
          </div>
        </div>
      )}
      {question.type === 'ordering' && (
        <div className="q-row">
          <label>Items in correct order</label>
          <div>
            <p className="hint-inline">List items top to bottom in the correct order. Students see them shuffled.</p>
            <StringList
              items={question.options}
              onChange={(options) => patch({ options })}
              addLabel="+ add item"
            />
          </div>
        </div>
      )}
      {question.type === 'grid_in' && (
        <div className="q-row">
          <label>Correct number</label>
          <div>
            <input
              value={question.options[0] || ''}
              onChange={(e) => patch({ options: [e.target.value] })}
              placeholder="e.g. 42 or 3.14"
            />
            <p className="hint-inline">Students use the PARCC-style equation editor. Plain numbers still work.</p>
            <EquationEditor value={question.options[0] || ''} onChange={(v) => patch({ options: [v] })} numericPad />
          </div>
        </div>
      )}
      {question.type === 'equation' && (
        <div className="q-row">
          <label>Correct equation</label>
          <div>
            <p className="hint-inline">
              Build the keyed answer with fractions, roots, exponents, and symbols. Equivalent values still score.
            </p>
            <EquationEditor value={question.options[0] || ''} onChange={(v) => patch({ options: [v] })} />
          </div>
        </div>
      )}
      {question.type === 'graph' && (
        <div className="q-row">
          <label>Graph</label>
          <GraphAuthor spec={question.graph || defaultGraphSpec()} onChange={(graph) => patch({ graph })} />
        </div>
      )}
      {question.type === 'number_line' && (
        <div className="q-row">
          <label>Number line</label>
          <NumberLineAuthor spec={question.numberLine || defaultNumberLine()} onChange={(numberLine) => patch({ numberLine })} />
        </div>
      )}
      {question.type === 'dropdown' && (
        <div className="q-row">
          <label>Graph figure</label>
          <div>
            <p className="hint-inline">Optional labeled graph shown above the dropdowns (display only).</p>
            {question.graph ? (
              <GraphAuthor spec={{ ...question.graph, mode: 'view' }} onChange={(graph) => patch({ graph: { ...graph, mode: 'view' } })} />
            ) : (
              <button type="button" className="btn outline" onClick={() => patch({ graph: { ...defaultGraphSpec(), mode: 'view' } })}>
                + Add coordinate graph
              </button>
            )}
          </div>
        </div>
      )}
      {question.type === 'dropdown' && (
        <>
          <div className="q-row">
            <label>Scoring option</label>
            <div>
              <label>
                <input type="radio" checked={question.autoScore !== false} onChange={() => patch({ autoScore: true })} />{' '}
                Auto-Score
              </label>{' '}
              <label>
                <input type="radio" checked={question.autoScore === false} onChange={() => patch({ autoScore: false })} />{' '}
                Manually Review
              </label>
            </div>
          </div>
          <div className="q-row">
            <label>Dropdowns</label>
            <div>
              <p className="hint-inline">Each [choice|choice] in the question becomes a dropdown. Star the correct option.</p>
              {dropdownTokens(question.prompt).filter((p) => p.kind === 'drop').length === 0
                ? 'Type [up|down] in the question. Add more choices with | and mark the answer with * like [*up|down].'
                : dropdownTokens(question.prompt)
                    .filter((p): p is Extract<typeof p, { kind: 'drop' }> => p.kind === 'drop')
                    .map((drop, i) => (
                      <div className="drop-edit" key={i}>
                        <div className="drop-edit-h">Dropdown {i + 1}</div>
                        {drop.options.map((opt, oi) => (
                          <div className="choice-row" key={oi}>
                            <label className="drop-correct">
                              <input
                                type="radio"
                                name={`drop-${question.id}-${i}`}
                                checked={drop.correct === opt}
                                onChange={() => {
                                  const prompt = rewriteDropdown(question.prompt, i, drop.options, opt)
                                  const keys = dropdownTokens(prompt)
                                    .filter((p): p is Extract<typeof p, { kind: 'drop' }> => p.kind === 'drop')
                                    .map((p) => p.correct)
                                  patch({ prompt, options: keys })
                                }}
                              />{' '}
                              Correct
                            </label>
                            <input
                              value={opt}
                              onChange={(e) => {
                                const options = drop.options.map((o, n) => (n === oi ? e.target.value : o))
                                const correct = drop.correct === opt ? e.target.value : drop.correct
                                const prompt = rewriteDropdown(question.prompt, i, options, correct)
                                const keys = dropdownTokens(prompt)
                                  .filter((p): p is Extract<typeof p, { kind: 'drop' }> => p.kind === 'drop')
                                  .map((p) => p.correct)
                                patch({ prompt, options: keys })
                              }}
                            />
                            <button
                              type="button"
                              className="linkish"
                              onClick={() => {
                                const options = drop.options.filter((_, n) => n !== oi)
                                if (options.length < 2) return
                                const correct = options.includes(drop.correct) ? drop.correct : options[0]
                                const prompt = rewriteDropdown(question.prompt, i, options, correct)
                                patch({ prompt })
                              }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="linkish"
                          onClick={() => {
                            const options = [...drop.options, 'choice']
                            const prompt = rewriteDropdown(question.prompt, i, options, drop.correct)
                            patch({ prompt })
                          }}
                        >
                          + add choice
                        </button>
                      </div>
                    ))}
            </div>
          </div>
        </>
      )}
      {question.type === 'bucketing' && (
        <>
          <div className="q-row">
            <label>Buckets</label>
            <StringList
              items={question.options}
              onChange={(options) => patch({ options })}
              addLabel="+ add bucket"
            />
          </div>
          <div className="q-row">
            <label>Items</label>
            <div>
              {(question.pairs || []).map((row, i) => (
                <div className="choice-row" key={i}>
                  <input
                    value={row.left}
                    placeholder="Item"
                    onChange={(e) => {
                      const pairs = (question.pairs || []).map((p, j) =>
                        j === i ? { ...p, left: e.target.value } : p,
                      )
                      patch({ pairs })
                    }}
                  />
                  <select
                    value={row.right}
                    onChange={(e) => {
                      const pairs = (question.pairs || []).map((p, j) =>
                        j === i ? { ...p, right: e.target.value } : p,
                      )
                      patch({ pairs })
                    }}
                  >
                    {question.options.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                  <button
                    className="linkish"
                    onClick={() => patch({ pairs: (question.pairs || []).filter((_, j) => j !== i) })}
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                className="linkish"
                onClick={() =>
                  patch({
                    pairs: [...(question.pairs || []), { left: '', right: question.options[0] || '' }],
                  })
                }
              >
                + add item
              </button>
            </div>
          </div>
        </>
      )}
      {question.type === 'image_labels' && (
        <>
          <div className="q-row">
            <label>Image</label>
            <ImageField value={question.imageUrl || ''} onChange={(imageUrl) => patch({ imageUrl })} />
          </div>
          <div className="q-row">
            <label>Labels</label>
            <div>
              <p className="hint-inline">Students drag each label onto numbered spots on the image.</p>
              {(question.pairs || []).map((row, i) => (
                <div className="choice-row" key={i}>
                  <span style={{ width: 28 }}>{i + 1}.</span>
                  <input
                    value={row.right}
                    onChange={(e) => {
                      const pairs = (question.pairs || []).map((p, j) =>
                        j === i ? { ...p, left: String(j + 1), right: e.target.value } : p,
                      )
                      patch({ pairs, options: pairs.map((p) => p.right) })
                    }}
                  />
                  <button
                    className="linkish"
                    onClick={() => {
                      const pairs = (question.pairs || [])
                        .filter((_, j) => j !== i)
                        .map((p, j) => ({ ...p, left: String(j + 1) }))
                      patch({ pairs, options: pairs.map((p) => p.right) })
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                className="linkish"
                onClick={() => {
                  const pairs = [...(question.pairs || []), { left: String((question.pairs || []).length + 1), right: '' }]
                  patch({ pairs, options: pairs.map((p) => p.right) })
                }}
              >
                + add label
              </button>
            </div>
          </div>
        </>
      )}
      <div className="q-row">
        <label>Passages</label>
        <div>
          {question.passageIds.map((pid) => {
            const p = s.passages.find((x) => x.id === pid)
            return (
              <div key={pid}>
                {p?.title}{' '}
                <button className="linkish" onClick={() => setShowPassage((v) => !v)}>
                  [{showPassage ? 'hide' : 'show'}]
                </button>
                <button className="linkish" onClick={() => db.unlinkPassage(testId, question.id, pid)}>
                  ×
                </button>
                {showPassage && p && (
                  <div className="read-body" style={{ marginTop: 8 }}>
                    {p.paragraphs.map((para, n) => (
                      <p key={n}>
                        {n + 1} {para}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
          <button className="linkish" onClick={() => setModal(true)}>
            + add passage
          </button>
          {' · '}
          <button className="linkish" onClick={() => setPassWiz(true)}>
            + create passage
          </button>
        </div>
      </div>
      {question.type !== 'instructions' && (
      <div className="q-row">
        <label>Scoring type</label>
        <select
          value={question.scoringType || 'perfect'}
          onChange={(e) => patch({ scoringType: e.target.value as 'perfect' | 'additive' })}
        >
          <option value="perfect">Perfect Response</option>
          <option value="additive">Additive</option>
        </select>
      </div>
      )}
      <div className="q-row">
        <label>Points</label>
        <input
          style={{ width: 70 }}
          type="number"
          value={question.points}
          onChange={(e) => patch({ points: Number(e.target.value) })}
        />
      </div>
      <div className="q-row">
        <label>Tools</label>
        <label>
          <input
            type="checkbox"
            checked={!!question.fullTools}
            onChange={(e) => patch({ fullTools: e.target.checked })}
          />{' '}
          Allow full tools on this item even if the test turned tools off
        </label>
      </div>
      <div className="q-row">
        <label>Rationale</label>
        <div>
          <RichText
            value={question.rationale || ''}
            placeholder="Scoring note or explanation (teachers see this when reviewing)"
            minHeight={64}
            onChange={(rationale) => patch({ rationale })}
          />
          <p className="hint-inline">Not shown to students while they take the test.</p>
        </div>
      </div>
      <div className="q-row">
        <label>Standards</label>
        <div>
          <p className="hint-inline">Tag this question from the school standards bank.</p>
          <StandardTagger
            ids={question.standardIds}
            onChange={(standardIds) => patch({ standardIds })}
          />
        </div>
      </div>
      <div className="q-actions">
        <button className="btn green" onClick={onSaved}>
          Save Question
        </button>
        <button
          className="btn green"
          onClick={() => {
            onCreateNew()
          }}
        >
          Save & Create New
        </button>
        <button className="btn gray" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn gray" style={{ marginLeft: 'auto' }} onClick={onPreview}>
          Preview Question
        </button>
      </div>
      {modal && (
        <PassageModal
          testId={testId}
          questionId={question.id}
          onClose={() => setModal(false)}
          onCreate={() => {
            setModal(false)
            setPassWiz(true)
          }}
        />
      )}
    </div>
  )
}

function StringList({
  items,
  onChange,
  addLabel,
  placeholder,
}: {
  items: string[]
  onChange: (items: string[]) => void
  addLabel: string
  placeholder?: string
}) {
  return (
    <div>
      {items.map((item, i) => (
        <div className="choice-row" key={i}>
          <input
            value={item}
            placeholder={placeholder}
            onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
          />
          <button className="linkish" onClick={() => onChange(items.filter((_, j) => j !== i))}>
            ×
          </button>
        </div>
      ))}
      <button className="linkish" onClick={() => onChange([...items, ''])}>
        {addLabel}
      </button>
    </div>
  )
}

function MatchingEditor({
  question,
  patch,
}: {
  question: Question
  patch: (p: Partial<Question>) => void
}) {
  const pairs = question.pairs || []
  const useImages = !!question.useMatchImages
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={useImages}
          onChange={(e) => patch({ useMatchImages: e.target.checked })}
        />{' '}
        Use images in matching
      </label>
      <label>Matching items</label>
      <div>
        <div className="match-head">
          <span>Item to match</span>
          <span />
          <span>Matches to</span>
        </div>
        {pairs.map((row, i) => (
          <div className="match-row" key={i}>
            <div>
              <input
                value={row.left}
                onChange={(e) => {
                  const next = pairs.map((p, j) => (j === i ? { ...p, left: e.target.value } : p))
                  patch({ pairs: next })
                }}
              />
              {useImages && (
                <ImageField
                  value={row.leftImage || ''}
                  onChange={(leftImage) => {
                    const next = pairs.map((p, j) => (j === i ? { ...p, leftImage } : p))
                    patch({ pairs: next })
                  }}
                />
              )}
            </div>
            <span className="arrows">↔</span>
            <div>
              <input
                value={row.right}
                onChange={(e) => {
                  const next = pairs.map((p, j) => (j === i ? { ...p, right: e.target.value } : p))
                  patch({ pairs: next })
                }}
              />
              {useImages && (
                <ImageField
                  value={row.rightImage || ''}
                  onChange={(rightImage) => {
                    const next = pairs.map((p, j) => (j === i ? { ...p, rightImage } : p))
                    patch({ pairs: next })
                  }}
                />
              )}
            </div>
            <button
              className="linkish"
              onClick={() => patch({ pairs: pairs.filter((_, j) => j !== i) })}
            >
              ×
            </button>
          </div>
        ))}
        <button className="linkish" onClick={() => patch({ pairs: [...pairs, { left: '', right: '' }] })}>
          + add another item
        </button>
        <div className="hint-inline">Order will be randomized. Drag uses the left/right labels as keys.</div>
      </div>
      <label>Distractors</label>
      <input
        value={(question.distractors || []).join(', ')}
        onChange={(e) => patch({ distractors: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })}
      />
    </>
  )
}

function PassageModal({
  testId,
  questionId,
  onClose,
  onCreate,
}: {
  testId: string
  questionId: string
  onClose: () => void
  onCreate?: () => void
}) {
  const s = useStore()
  const [grade, setGrade] = useState('3rd Grade')
  const [subject, setSubject] = useState('English / Language Arts')
  const [picked, setPicked] = useState<string[]>([])
  const filtered = s.passages.filter((p) => p.grade === grade)
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-h">
          <b>Select passage(s) to link</b>
          <button className="linkish" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="toolbar">
          <select value={grade} onChange={(e) => setGrade(e.target.value)}>
            <option>3rd Grade</option>
            <option>7th Grade</option>
          </select>
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option>English / Language Arts</option>
            <option>Science</option>
          </select>
          <button className="btn gray">update filters</button>
          <button
            className="linkish"
            onClick={() => {
              onClose()
              onCreate?.()
            }}
          >
            or create a new passage
          </button>
        </div>
        {filtered.map((p) => (
          <label key={p.id} className="passage-pick">
            <input
              type="checkbox"
              checked={picked.includes(p.id)}
              onChange={(e) => setPicked(e.target.checked ? [...picked, p.id] : picked.filter((id) => id !== p.id))}
            />{' '}
            <b>{p.grade}</b>
            <div>
              <i>{p.title}</i>
              {p.paragraphs.map((para, i) => (
                <p key={i}>
                  {i + 1}. {para}
                </p>
              ))}
            </div>
          </label>
        ))}
        <button
          className="btn green"
          onClick={() => {
            picked.forEach((id) => db.linkPassage(testId, questionId, id))
            onClose()
          }}
        >
          Add Passage(s)
        </button>
      </div>
    </div>
  )
}

function AttemptResults({ testId }: { testId: string }) {
  const s = useStore()
  const test = s.tests.find((t) => t.id === testId)
  if (!test) return null
  const students = db.studentsInClass(test.classId)
  const attempts = s.attempts.filter((a) => a.testId === testId)
  return (
    <>
      <h2 style={{ marginTop: 28 }}>Student answers</h2>
      <p className="muted">
        Open a student scoresheet to award or change points on each question. Auto-scored items can still be overridden.
        Totals post to the gradebook when that test setting is on.
      </p>
      <table className="data">
        <thead>
          <tr>
            <th>Student</th>
            <th>Status</th>
            <th>Score</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {students.map((st) => {
            const att = attempts.find((a) => a.studentId === st.id)
            const totals = att ? db.scoreAttempt(testId, att) : null
            return (
              <tr key={st.id}>
                <td>{st.name}</td>
                <td>
                  {att?.submitted
                    ? att.timedOut
                      ? 'Time expired'
                      : totals && totals.pending > 0
                        ? 'Needs scoring'
                        : 'Submitted'
                    : att
                      ? 'In progress'
                      : 'Not started'}
                </td>
                <td>
                  {att?.submitted ? (
                    <span>
                      <input
                        className="cell"
                        style={{ width: 52 }}
                        value={att.earned ?? ''}
                        onChange={(e) => db.setAttemptScore(testId, st.id, Number(e.target.value) || 0)}
                      />{' '}
                      / {att.possible ?? totals?.possible ?? 0}
                      {totals && totals.pending > 0 && (
                        <span className="pill" style={{ marginLeft: 8 }}>
                          {totals.pending} unscored
                        </span>
                      )}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  {att && (
                    <button className="btn outline" onClick={() => launchPlayer(testId, { review: st.id, newTab: true })}>
                      {att.submitted ? 'Score answers' : 'View answers'}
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

function FillBlankPlay({
  prompt,
  values,
  onChange,
}: {
  prompt: string
  values: string[]
  onChange: (i: number, v: string) => void
}) {
  const parts = fillBlankTokens(prompt)
  let bi = 0
  return (
    <p className="fitb-play fill-stem">
      {parts.map((part, i) => {
        if (part.kind === 'text') return <span key={i}>{part.text}</span>
        const idx = bi++
        return (
          <input
            key={i}
            className="blank-in"
            value={values[idx] || ''}
            placeholder=" "
            aria-label={`Blank ${idx + 1}`}
            onChange={(e) => onChange(idx, e.target.value)}
          />
        )
      })}
    </p>
  )
}

function ClozePlay({
  prompt,
  values,
  onChange,
}: {
  prompt: string
  values: string[]
  onChange: (i: number, v: string) => void
}) {
  const parts = prompt.split(/\[([^\]]*)\]/)
  return (
    <p className="fitb-play">
      {parts.map((part, i) =>
        i % 2 === 0 ? (
          <span key={i}>{part}</span>
        ) : (
          <input
            key={i}
            className="blank-in"
            value={values[(i - 1) / 2] || ''}
            onChange={(e) => onChange((i - 1) / 2, e.target.value)}
            aria-label={`Blank ${(i + 1) / 2}`}
          />
        ),
      )}
    </p>
  )
}

function DropdownPlay({
  prompt,
  values,
  onChange,
}: {
  prompt: string
  values: string[]
  onChange: (i: number, v: string) => void
}) {
  const parts = dropdownTokens(prompt)
  let di = 0
  return (
    <p className="fitb-play drop-play">
      {parts.map((part, i) => {
        if (part.kind === 'text') return <span key={i}>{part.text}</span>
        const idx = di++
        return (
          <select
            key={i}
            className="drop-in"
            value={values[idx] || ''}
            aria-label={`Dropdown ${idx + 1}`}
            onChange={(e) => onChange(idx, e.target.value)}
          >
            <option value="">Choose...</option>
            {part.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        )
      })}
    </p>
  )
}

export function StudentPlayer({
  testId,
  onExit = exitPlayer,
  reviewStudentId,
}: {
  testId: string
  onExit?: () => void
  reviewStudentId?: string
}) {
  const s = useStore()
  const test = s.tests.find((t) => t.id === testId)
  const user = s.users.find((u) => u.id === s.sessionUserId)
  const cfg = { ...db.defaultTestSettings(), ...test?.settings }
  const takerId = reviewStudentId || (user?.role === 'student' ? user.id : undefined)
  const saved = takerId ? s.attempts.find((a) => a.testId === testId && a.studentId === takerId) : undefined
  const reviewMode = !!reviewStudentId
  const staff = user?.role === 'admin' || user?.role === 'teacher'
  const canScore = reviewMode && staff && !!takerId
  const access = test ? db.testAccess(test) : 'closed'
  const [i, setI] = useState(0)
  const [secI, setSecI] = useState(0)
  const [showIntro, setShowIntro] = useState(true)
  const [review, setReview] = useState<Record<string, boolean>>(saved?.review || {})
  const [answers, setAnswers] = useState<Record<string, string>>(saved?.answers || {})
  const [drops, setDrops] = useState<Record<string, string>>(saved?.drops || {})
  const [done, setDone] = useState(!!saved?.submitted && !reviewMode)
  const [tool, setTool] = useState<'highlighter' | 'notepad' | 'calculator' | 'magnifier' | 'protractor' | 'equation' | null>(null)
  const [notes, setNotes] = useState('')
  const [calc, setCalc] = useState('')
  const [angle, setAngle] = useState(35)
  const [hlWords, setHlWords] = useState<Record<string, boolean>>({})
  const [openPass, setOpenPass] = useState<string | null>(null)
  const [crossed, setCrossed] = useState<Record<string, boolean>>({})
  const [orderLists, setOrderLists] = useState<Record<string, string[]>>({})
  const [now, setNow] = useState(() => Date.now())
  const [clockStart] = useState(() => Date.now())
  const liveRef = useRef({ answers, drops, review, orderLists })
  const timedOutRef = useRef(false)
  const limitMin = db.parseTimeLimitMinutes(cfg.timeLimit)
  const studentTaking = user?.role === 'student' && !reviewMode && !saved?.submitted

  liveRef.current = { answers, drops, review, orderLists }

  useEffect(() => {
    const t = s.tests.find((x) => x.id === testId)
    if (!t) return
    setOrderLists((prev) => {
      const next = { ...prev }
      for (const item of t.questions) {
        if (item.type !== 'ordering' || next[item.id]) continue
        next[item.id] = [...item.options].sort(() => Math.random() - 0.5)
      }
      return next
    })
  }, [testId, s.tests])

  useEffect(() => {
    if (!studentTaking || !takerId || !limitMin) return
    if (saved?.startedAt) return
    const live = liveRef.current
    db.saveAttempt(testId, takerId, { answers: live.answers, drops: live.drops, review: live.review })
  }, [studentTaking, takerId, limitMin, testId, saved?.startedAt])

  useEffect(() => {
    if (!limitMin || reviewMode || done) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [limitMin, reviewMode, done])

  useEffect(() => {
    if (!studentTaking || !takerId || !limitMin || !saved?.startedAt) return
    const end = Date.parse(saved.startedAt) + limitMin * 60 * 1000
    if (now < end) return
    if (timedOutRef.current) return
    timedOutRef.current = true
    const live = liveRef.current
    let ans = { ...live.answers }
    for (const [qid, list] of Object.entries(live.orderLists)) {
      if (!ans[qid] && list?.length) ans[qid] = list.join('|')
    }
    db.saveAttempt(testId, takerId, {
      answers: ans,
      drops: live.drops,
      review: live.review,
      submitted: true,
      timedOut: true,
    })
    setDone(true)
  }, [now, studentTaking, takerId, limitMin, saved?.startedAt, testId])

  useEffect(() => {
    const t = s.tests.find((x) => x.id === testId)
    if (!t) {
      setOpenPass(null)
      return
    }
    const sections = t.sections || []
    const using = sections.length > 0
    const section = using ? sections[Math.min(secI, sections.length - 1)] : undefined
    const qs = using ? db.questionsForSection(t, section?.id) : t.questions
    const qq = qs[i]
    const first = qq ? s.passages.find((p) => qq.passageIds.includes(p.id)) : undefined
    setOpenPass(first?.id || null)
  }, [testId, i, secI, s.tests, s.passages])

  const startMs = saved?.startedAt ? Date.parse(saved.startedAt) : clockStart
  const remainMs = limitMin && !reviewMode && !done ? startMs + limitMin * 60 * 1000 - now : null
  const timerNode = remainMs != null ? <TestTimer remainMs={remainMs} /> : null

  if (!test) {
    return (
      <div className="player-stage">
        <div className="player-card">
          <p>This test is not available.</p>
          <button className="btn ghost" onClick={onExit}>
            Exit
          </button>
        </div>
      </div>
    )
  }
  if (!reviewMode && !staff && access !== 'open' && !saved?.submitted) {
    return (
      <div className="player-stage">
        <div className="player-card">
          <h1>{test.name}</h1>
          <p>{db.testAccessLabel(test)}. You cannot take this test right now.</p>
          <button className="btn" onClick={onExit}>
            Exit
          </button>
        </div>
      </div>
    )
  }
  const sections = test.sections || []
  const usingSections = sections.length > 0
  const section = usingSections ? sections[Math.min(secI, sections.length - 1)] : undefined
  const sectionQs = usingSections ? db.questionsForSection(test, section?.id) : test.questions
  const q = sectionQs[i]
  const choiceOrder =
    q && (q.type === 'multiple_choice' || q.type === 'multiple_select')
      ? q.randomizeChoices && !reviewMode
        ? shuffleOrder(q.options.length, `${testId}:${q.id}`)
        : q.options.map((_, n) => n)
      : []
  const passages = s.passages.filter((p) => q?.passageIds.includes(p.id))
  const pool = [...(q?.pairs || []).map((p) => p.right), ...(q?.distractors || [])]
  const used = new Set((q?.pairs || []).map((p) => drops[p.left]).filter(Boolean))
  const remaining = (q?.textLimit || 500) - (answers[q?.id] || '').split(/\s+/).filter(Boolean).length
  const itemDone = (item: Question) => {
    if (item.type === 'instructions') return true
    if (item.type === 'matching' || item.type === 'bucketing' || item.type === 'image_labels') {
      return (item.pairs || []).every((p) => drops[p.left])
    }
    if (item.type === 'ordering') {
      const given = (answers[item.id] || '').split('|').filter(Boolean)
      return given.length === item.options.length
    }
    return !!(answers[item.id] || '').replace(/\|/g, '').length
  }
  const complete = test.questions.filter((item) => itemDone(item)).length
  const persist = (next?: { submitted?: boolean }) => {
    if (!takerId || reviewMode || user?.role !== 'student') return
    let ans = answers
    if (q?.type === 'ordering' && !answers[q.id] && orderLists[q.id]?.length) {
      ans = { ...answers, [q.id]: orderLists[q.id].join('|') }
      setAnswers(ans)
    }
    db.saveAttempt(testId, takerId, { answers: ans, drops, review, submitted: next?.submitted })
  }
  const setAns = (v: string) => {
    if (reviewMode) return
    setAnswers({ ...answers, [q.id]: v })
  }
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const totals = saved ? db.scoreAttempt(testId, saved) : null
  const autoPts = q ? db.scoreQuestion(q, saved?.answers || answers, saved?.drops || drops) : null
  const awarded = q && saved ? db.questionAwarded(q, saved) : autoPts

  if (done) {
    const att = s.attempts.find((a) => a.testId === testId && a.studentId === takerId)
    const canSee =
      cfg.answerViewing !== 'Students may not view answers' &&
      cfg.answerViewing !== 'Show answers after teacher review'
    return (
      <div className="player-stage">
        <div className="player-card">
          <h1>{test.name} submitted</h1>
          {att?.timedOut ? (
            <p>Time ran out. Your test was submitted with the answers you had entered. Your teacher was notified.</p>
          ) : (
            <p>Your answers are saved.</p>
          )}
          {att && cfg.postToGradebook !== false && (
            <p>
              Score posted to gradebook: <b>{att.earned ?? 0}</b> / {att.possible ?? 0}
            </p>
          )}
          {att && !canSee && <p>Your teacher will review this test.</p>}
          <button className="btn" onClick={onExit}>
            Back to tests
          </button>
        </div>
      </div>
    )
  }

  if (usingSections && showIntro && !reviewMode && section) {
    return (
      <div className="player-stage">
        <div className="player-card section-intro">
          <div className="player-top">
            <p className="muted" style={{ margin: 0 }}>
              {test.name} · Section {secI + 1} of {sections.length}
            </p>
            {timerNode}
          </div>
          <h1>{section.name}</h1>
          <p className="intro-body">
            {section.intro?.trim() || 'You are about to begin this section. Read each item carefully, then continue.'}
          </p>
          <button
            className="btn nav-next"
            onClick={() => {
              if (!sectionQs.length && secI < sections.length - 1) {
                setSecI(secI + 1)
                setI(0)
                setShowIntro(true)
                return
              }
              setShowIntro(false)
            }}
          >
            Begin section »
          </button>
        </div>
      </div>
    )
  }

  if (!q) {
    return (
      <div className="player-stage">
        <div className="player-card">
          <p>This test has no questions yet.</p>
          <button className="btn ghost" onClick={onExit}>
            Back
          </button>
        </div>
      </div>
    )
  }

  const tools = (
    [
      { id: 'highlighter' as const, show: !!q.fullTools || !!cfg.highlighter, label: '✎' },
      { id: 'notepad' as const, show: !!q.fullTools || !!cfg.notepad, label: '☰' },
      { id: 'calculator' as const, show: !!q.fullTools || !!cfg.calculator, label: '▦' },
      { id: 'equation' as const, show: true, label: 'ƒx' },
      { id: 'protractor' as const, show: !!q.fullTools || !!cfg.protractor, label: '∠' },
      { id: 'magnifier' as const, show: !!q.fullTools || !!cfg.magnifier, label: '🔍' },
    ] as const
  ).filter((t) => t.show)

  const promptNode = (
    <Highlightable
      as="h2"
      className={`q-prompt ${cfg.magnifier && tool === 'magnifier' ? 'mag' : ''}`}
      html={q.prompt || (q.type === 'fill_blank' ? 'Fill in the blanks' : 'Question')}
      prefix={q.id}
      enabled={tool === 'highlighter'}
      hl={hlWords}
      onToggle={(k) => setHlWords({ ...hlWords, [k]: !hlWords[k] })}
    />
  )

  return (
    <div className="player-stage">
      {reviewMode && (
        <div className="review-banner">
          {canScore ? 'Scoring' : 'Viewing'} {s.students.find((st) => st.id === reviewStudentId)?.name || 'student'}
          {totals && (
            <b style={{ marginLeft: 10 }}>
              {totals.earned} / {totals.possible}
            </b>
          )}
          {canScore && totals && totals.pending > 0 && (
            <span className="pill" style={{ marginLeft: 8 }}>
              {totals.pending} need points
            </span>
          )}
          <button className="btn ghost" style={{ marginLeft: 12 }} onClick={onExit}>
            Back to results
          </button>
        </div>
      )}
      <div className="player-card">
        <div className="player-top">
          {!cfg.hideNav && (
            <div className="qnums">
              {sectionQs.map((item, n) => (
                <button
                  key={item.id}
                  className={`${n === i ? 'on' : ''} ${review[item.id] ? 'rev' : ''} ${itemDone(item) ? 'done' : ''} ${
                    canScore && item.type !== 'instructions' && saved && db.questionAwarded(item, saved) === null
                      ? 'need'
                      : ''
                  }`}
                  onClick={() => {
                    persist()
                    setI(n)
                  }}
                  title={item.type === 'instructions' ? 'Instructions' : `Question ${n + 1}`}
                >
                  {item.type === 'instructions' ? 'i' : n + 1}
                </button>
              ))}
            </div>
          )}
          <span className="q-complete">
            {usingSections && (
              <>
                {section?.name} · {secI + 1}/{sections.length}
                {' · '}
              </>
            )}
            {complete} of {test.questions.length} complete
          </span>
          {!reviewMode && (
          <button
            className={`btn review-btn ${review[q.id] ? 'on' : ''}`}
            onClick={() => {
              setReview({ ...review, [q.id]: !review[q.id] })
            }}
          >
            {review[q.id] ? 'Marked for Review' : 'Mark for Review'}
          </button>
          )}
          {reviewMode && q.type !== 'instructions' && (
            <span className="q-complete">
              {awarded === null ? 'Unscored' : `${awarded} / ${q.points} pts`}
            </span>
          )}
          {timerNode}
        </div>
        <div className={`q-layout ${cfg.passageLayout === 'side' && passages.length ? 'side' : 'above'}`}>
        {passages.length > 0 && (
        <div className="passage-col">
        {passages.map((p) => (
          <div key={p.id} className={`read-box pass-acc ${openPass === p.id ? 'open' : ''}`}>
            <button
              type="button"
              className="pass-acc-h"
              onClick={() => setOpenPass(openPass === p.id ? null : p.id)}
            >
              {p.title} <span className="muted">{p.grade}</span>
            </button>
            {openPass === p.id && (
            <div className="read-body">
              {(p.author || p.source || p.genre) && (
                <p className="muted">
                  {[p.genre, p.author && `by ${p.author}`, p.source].filter(Boolean).join(' · ')}
                </p>
              )}
              {p.imageUrl && (
                <figure className="stem-fig">
                  <img src={p.imageUrl} alt="" />
                </figure>
              )}
              {p.paragraphs.map((para, n) => (
                <Highlightable
                  key={n}
                  as="p"
                  text={`${n + 1} ${para}`}
                  prefix={`${q.id}-p-${p.id}-${n}`}
                  enabled={tool === 'highlighter'}
                  hl={hlWords}
                  onToggle={(k) => setHlWords({ ...hlWords, [k]: !hlWords[k] })}
                />
              ))}
            </div>
            )}
          </div>
        ))}
        </div>
        )}
        <div className="q-col">
        {q.type === 'instructions' ? (
          <div className="instruct-box">
            <div className="instruct-h">Instructions</div>
            {promptNode}
          </div>
        ) : q.type === 'fill_blank' || q.type === 'cloze' || q.type === 'dropdown' ? null : (
          promptNode
        )}
        {q.imageUrl && q.type !== 'image_labels' && (
          <figure className="stem-fig">
            <img src={q.imageUrl} alt="" />
          </figure>
        )}
        {q.type === 'matching' && (
          <div className="match-env">
            <p className="match-help">
              <b>Drag each answer to the correct option.</b>
            </p>
            {(q.pairs || []).map((row) => {
              const filled = drops[row.left]
              const ok = reviewMode ? filled === row.right : undefined
              return (
                <div className="match-play" key={row.left}>
                  <span className="match-left">
                    {row.leftImage ? <img src={row.leftImage} alt="" className="match-thumb" /> : null}
                    {row.left}
                  </span>
                  <span className="arrows">↔</span>
                  <div
                    className={`drop ${filled ? 'filled' : ''} ${ok === true ? 'ok' : ''} ${ok === false && filled ? 'bad' : ''}`}
                    onDragOver={(e) => {
                      if (reviewMode) return
                      e.preventDefault()
                    }}
                    onDrop={(e) => {
                      if (reviewMode) return
                      e.preventDefault()
                      const v = e.dataTransfer.getData('text')
                      if (!v) return
                      setDrops({ ...drops, [row.left]: v })
                    }}
                    onClick={() => {
                      if (reviewMode || !filled) return
                      const next = { ...drops }
                      delete next[row.left]
                      setDrops(next)
                    }}
                  >
                    {filled ? (
                      <>
                        {(q.pairs || []).find((p) => p.right === filled)?.rightImage ? (
                          <img
                            src={(q.pairs || []).find((p) => p.right === filled)!.rightImage}
                            alt=""
                            className="match-thumb"
                          />
                        ) : null}
                        {filled}
                      </>
                    ) : (
                      ''
                    )}
                  </div>
                </div>
              )
            })}
            <div className="chips">
              {pool
                .filter((c) => !used.has(c))
                .map((c) => (
                  <span
                    key={c}
                    className="chip"
                    draggable={!reviewMode}
                    onDragStart={(e) => e.dataTransfer.setData('text', c)}
                  >
                    {(q.pairs || []).find((p) => p.right === c)?.rightImage ? (
                      <img src={(q.pairs || []).find((p) => p.right === c)!.rightImage} alt="" className="match-thumb" />
                    ) : null}
                    {c}
                  </span>
                ))}
            </div>
          </div>
        )}
        {(q.type === 'multiple_choice' || q.type === 'true_false') && (
          <div className="choice-play">
            {(q.type === 'true_false' ? ['True', 'False'] : choiceOrder.map((oi) => q.options[oi])).map((opt, n) => {
              const oi = q.type === 'true_false' ? n : choiceOrder[n]
              const key = `${q.id}-${opt}-${oi}`
              const correct =
                reviewMode &&
                (q.type === 'true_false'
                  ? opt === (q.tfAnswer || 'True')
                  : (q.correct || []).includes(oi))
              return (
                <label
                  key={key}
                  className={`choice-opt ${crossed[key] ? 'xout' : ''} ${correct ? 'ok' : ''}`}
                >
                  <input
                    type="radio"
                    name={q.id}
                    disabled={reviewMode}
                    checked={answers[q.id] === opt}
                    onChange={() => setAns(opt)}
                  />
                  {!cfg.hideLetters && <b className="choice-let">{letters[n]}.</b>}{' '}
                  {q.type === 'true_false' ? opt : <OptionMedia q={q} i={oi} opt={opt} />}
                  {cfg.crossOut && !reviewMode && (
                    <button
                      type="button"
                      className="linkish"
                      onClick={(e) => {
                        e.preventDefault()
                        setCrossed({ ...crossed, [key]: !crossed[key] })
                      }}
                    >
                      cross out
                    </button>
                  )}
                </label>
              )
            })}
          </div>
        )}
        {q.type === 'multiple_select' && (
          <div className="choice-play">
            {choiceOrder.map((oi, n) => {
              const opt = q.options[oi]
              const picked = (answers[q.id] || '').split('|').filter(Boolean)
              return (
                <label key={`${opt}-${oi}`} className="choice-opt">
                  <input
                    type="checkbox"
                    disabled={reviewMode}
                    checked={picked.includes(opt)}
                    onChange={() => {
                      const next = picked.includes(opt) ? picked.filter((x) => x !== opt) : [...picked, opt]
                      setAns(next.join('|'))
                    }}
                  />
                  {!cfg.hideLetters && <b className="choice-let">{letters[n]}.</b>}{' '}
                  <OptionMedia q={q} i={oi} opt={opt} />
                </label>
              )
            })}
          </div>
        )}
        {q.type === 'fill_blank' && (
          <FillBlankPlay
            prompt={q.prompt}
            values={(answers[q.id] || '').split('|')}
            onChange={(idx, v) => {
              if (reviewMode) return
              const next = (answers[q.id] || '').split('|')
              next[idx] = v
              setAns(next.join('|'))
            }}
          />
        )}
        {q.type === 'cloze' && (
          <ClozePlay
            prompt={q.prompt}
            values={(answers[q.id] || '').split('|')}
            onChange={(idx, v) => {
              if (reviewMode) return
              const next = (answers[q.id] || '').split('|')
              next[idx] = v
              setAns(next.join('|'))
            }}
          />
        )}
        {q.type === 'dropdown' && q.graph && (
          <GraphPlay spec={{ ...q.graph, mode: 'view' }} value="" onChange={() => {}} readOnly />
        )}
        {q.type === 'dropdown' && (
          <DropdownPlay
            prompt={q.prompt}
            values={(answers[q.id] || '').split('|')}
            onChange={(idx, v) => {
              if (reviewMode) return
              const next = (answers[q.id] || '').split('|')
              next[idx] = v
              setAns(next.join('|'))
            }}
          />
        )}
        {q.type === 'graph' && (
          <GraphPlay
            spec={q.graph || defaultGraphSpec()}
            value={answers[q.id] || ''}
            onChange={setAns}
            readOnly={reviewMode}
          />
        )}
        {q.type === 'number_line' && (
          <NumberLinePlay
            spec={q.numberLine || defaultNumberLine()}
            value={answers[q.id] || ''}
            onChange={setAns}
            readOnly={reviewMode}
          />
        )}
        {(q.type === 'short_answer' || q.type === 'essay') && (
          <>
            <div className="remain">
              {remaining} {q.textLimitUnit || 'words'} remaining
            </div>
            {cfg.subject === 'Math' || tool === 'equation' ? (
              <EquationEditor
                value={answers[q.id] || ''}
                onChange={setAns}
                readOnly={reviewMode}
              />
            ) : q.type === 'essay' ? (
              <RichText
                value={answers[q.id] || ''}
                onChange={setAns}
                readOnly={reviewMode}
                minHeight={160}
              />
            ) : (
              <textarea
                rows={5}
                value={answers[q.id] || ''}
                readOnly={reviewMode}
                onChange={(e) => setAns(e.target.value)}
              />
            )}
            {reviewMode && answers[q.id] && (
              <div className="eq-preview">
                <EquationView value={answers[q.id]} />
              </div>
            )}
          </>
        )}
        {q.type === 'file_upload' && (
          <label className={`file-drop ${answers[q.id] ? 'has-file' : ''}`}
            onDragOver={(e) => {
              if (reviewMode) return
              e.preventDefault()
            }}
            onDrop={(e) => {
              if (reviewMode) return
              e.preventDefault()
              const f = e.dataTransfer.files?.[0]
              if (f) setAns(f.name)
            }}
          >
            <input
              type="file"
              disabled={reviewMode}
              accept={
                q.options[0]
                  ? q.options[0]
                      .split(',')
                      .map((t) => `.${t.trim().replace(/^\./, '')}`)
                      .join(',')
                  : undefined
              }
              onChange={(e) => setAns(e.target.files?.[0]?.name || '')}
            />
            <span className="file-drop-icon">⬆</span>
            <strong>{answers[q.id] || 'Drop a file here or click to upload'}</strong>
            {q.options[0] && <span className="hint-inline">Allowed: {q.options[0]}</span>}
          </label>
        )}
        {q.type === 'bucketing' && (
          <div className="bucket-board">
            <p className="match-help">
              <b>Drag each item into the correct bucket.</b>
            </p>
            <div className="bucket-cols">
              {q.options.filter(Boolean).map((bucket) => {
                const items = (q.pairs || []).filter((p) => drops[p.left] === bucket)
                return (
                  <div
                    key={bucket}
                    className="bucket-col"
                    onDragOver={(e) => {
                      if (reviewMode) return
                      e.preventDefault()
                    }}
                    onDrop={(e) => {
                      if (reviewMode) return
                      e.preventDefault()
                      const v = e.dataTransfer.getData('text')
                      if (!v) return
                      setDrops({ ...drops, [v]: bucket })
                    }}
                  >
                    <div className="bucket-h">{bucket}</div>
                    <div className="bucket-body">
                      {items.map((p) => {
                        const ok = reviewMode ? p.right === bucket : undefined
                        return (
                          <span
                            key={p.left}
                            className={`chip ${ok === true ? 'ok' : ''} ${ok === false ? 'bad' : ''}`}
                            onClick={() => {
                              if (reviewMode) return
                              const next = { ...drops }
                              delete next[p.left]
                              setDrops(next)
                            }}
                          >
                            {p.left}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="chips">
              {(q.pairs || [])
                .filter((p) => p.left && !drops[p.left])
                .map((p) => (
                  <span
                    key={p.left}
                    className="chip"
                    draggable={!reviewMode}
                    onDragStart={(e) => e.dataTransfer.setData('text', p.left)}
                  >
                    {p.left}
                  </span>
                ))}
            </div>
          </div>
        )}
        {q.type === 'image_labels' && (
          <div className="label-board">
            <p className="match-help">
              <b>Drag each label onto the numbered spot.</b>
            </p>
            <div className="label-stage">
              {q.imageUrl ? (
                <img src={q.imageUrl} alt="" className="label-img" />
              ) : (
                <div className="label-img placeholder">Image</div>
              )}
              <div className="label-slots">
                {(q.pairs || []).map((row) => {
                  const filled = drops[row.left]
                  const ok = reviewMode ? filled === row.right : undefined
                  return (
                    <div
                      key={row.left}
                      className={`label-slot ${filled ? 'filled' : ''} ${ok === true ? 'ok' : ''} ${ok === false && filled ? 'bad' : ''}`}
                      onDragOver={(e) => {
                        if (reviewMode) return
                        e.preventDefault()
                      }}
                      onDrop={(e) => {
                        if (reviewMode) return
                        e.preventDefault()
                        const v = e.dataTransfer.getData('text')
                        if (!v) return
                        setDrops({ ...drops, [row.left]: v })
                      }}
                      onClick={() => {
                        if (reviewMode || !filled) return
                        const next = { ...drops }
                        delete next[row.left]
                        setDrops(next)
                      }}
                    >
                      <b>{row.left}</b>
                      <span>{filled || 'drop label'}</span>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="chips">
              {(q.pairs || [])
                .map((p) => p.right)
                .filter((c) => c && !used.has(c))
                .map((c) => (
                  <span
                    key={c}
                    className="chip"
                    draggable={!reviewMode}
                    onDragStart={(e) => e.dataTransfer.setData('text', c)}
                  >
                    {c}
                  </span>
                ))}
            </div>
          </div>
        )}
        {q.type === 'ordering' && (
          <div className="order-play">
            <p className="match-help">
              <b>Drag to put the items in the correct order.</b>
            </p>
            <ol className="order-list">
              {(answers[q.id]
                ? answers[q.id].split('|')
                : reviewMode
                  ? q.options
                  : orderLists[q.id] || q.options
              ).map((c, n, list) => (
                <li
                  key={`${c}-${n}`}
                  className="order-item"
                  draggable={!reviewMode}
                  onDragStart={(e) => e.dataTransfer.setData('text', String(n))}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    if (reviewMode) return
                    const from = Number(e.dataTransfer.getData('text'))
                    if (Number.isNaN(from) || from === n) return
                    const next = [...list]
                    const [moved] = next.splice(from, 1)
                    next.splice(n, 0, moved)
                    setAns(next.join('|'))
                  }}
                >
                  <span className="order-n">{n + 1}</span>
                  {c}
                </li>
              ))}
            </ol>
          </div>
        )}
        {q.type === 'grid_in' && (
          <div className="grid-in-play">
            <p className="match-help">
              <b>Enter your answer with the equation editor.</b> Fractions, roots, and exponents are allowed.
            </p>
            <EquationEditor
              value={answers[q.id] || ''}
              onChange={setAns}
              readOnly={reviewMode}
              numericPad
            />
          </div>
        )}
        {q.type === 'equation' && (
          <div className="grid-in-play">
            <p className="match-help">
              <b>Enter your answer with the equation editor.</b> Use the buttons for fractions, roots, exponents, and symbols.
            </p>
            <EquationEditor
              value={answers[q.id] || ''}
              onChange={setAns}
              readOnly={reviewMode}
            />
          </div>
        )}
        {reviewMode && q.type !== 'instructions' && (
          <div className="score-sheet">
            <span className="score-sheet-label">Question points</span>
            {canScore && takerId ? (
              <>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={awarded ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value
                    if (raw === '') return
                    db.setQuestionScore(testId, takerId, q.id, Number(raw) || 0)
                  }}
                />
                <span>/ {q.points}</span>
                <button className="btn ghost" type="button" onClick={() => db.setQuestionScore(testId, takerId, q.id, q.points)}>
                  Full credit
                </button>
                <button className="btn ghost" type="button" onClick={() => db.setQuestionScore(testId, takerId, q.id, 0)}>
                  0
                </button>
                {autoPts !== null && (
                  <button className="btn ghost" type="button" onClick={() => db.setQuestionScore(testId, takerId, q.id, autoPts)}>
                    Auto ({autoPts})
                  </button>
                )}
                {autoPts === null && awarded === null && <span className="pill">Needs scoring</span>}
              </>
            ) : (
              <strong>
                {awarded === null ? 'Waiting for teacher' : `${awarded} / ${q.points}`}
              </strong>
            )}
          </div>
        )}
        {reviewMode && canScore && q.rationale && (
          <p className="rationale-note">
            <b>Rationale: </b>
            {q.rationale}
          </p>
        )}
        </div>
        </div>
        <div className="player-nav">
          <button
            className="btn nav-prev"
            disabled={i === 0 && (!usingSections || secI === 0)}
            onClick={() => {
              persist()
              if (i > 0) setI(i - 1)
              else if (usingSections && secI > 0) {
                const prevQs = db.questionsForSection(test, sections[secI - 1].id)
                setSecI(secI - 1)
                setI(Math.max(0, prevQs.length - 1))
                setShowIntro(false)
              }
            }}
          >
            « Previous
          </button>
          <button
            className="btn nav-next"
            onClick={() => {
              persist()
              if (i < sectionQs.length - 1) setI(i + 1)
              else if (usingSections && secI < sections.length - 1) {
                setSecI(secI + 1)
                setI(0)
                setShowIntro(!reviewMode)
              } else if (reviewMode) onExit()
              else {
                persist({ submitted: true })
                if (user?.role === 'student') setDone(true)
                else onExit()
              }
            }}
          >
            {i < sectionQs.length - 1
              ? 'Save & Continue »'
              : usingSections && secI < sections.length - 1
                ? 'Continue to next section »'
                : reviewMode
                  ? 'Done'
                  : 'Submit test'}
          </button>
        </div>
        {tools.length > 0 && (
          <div className="tool-rail">
            {tools.map((t) => (
              <button
                key={t.id}
                className={tool === t.id ? 'on' : ''}
                title={t.id}
                onClick={() => setTool(tool === t.id ? null : t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
        {tool === 'notepad' && (
          <div className="tool-pop">
            <strong>Notepad</strong>
            <textarea rows={8} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        )}
        {tool === 'calculator' && (
          <div className="tool-pop calc-pop">
            <strong>Calculator</strong>
            <input value={calc} onChange={(e) => setCalc(e.target.value)} />
            <div className="calc-keys">
              {['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', '=', '+'].map((k) => (
                <button
                  key={k}
                  onClick={() => {
                    if (k === '=') {
                      if (!/^[\d.+\-*/ ()]+$/.test(calc)) setCalc('Error')
                      else {
                        try {
                          const n = Number.parseFloat(
                            String(
                              calc
                                .replace(/[^0-9.+\-*/ ()]/g, '')
                                .split(/([+\-*/])/)
                                .reduce((acc: { v: number; op: string }, tok) => {
                                  const t = tok.trim()
                                  if (!t) return acc
                                  if ('+-*/'.includes(t)) return { v: acc.v, op: t }
                                  const n = Number(t)
                                  if (acc.op === '+') return { v: acc.v + n, op: '+' }
                                  if (acc.op === '-') return { v: acc.v - n, op: '+' }
                                  if (acc.op === '*') return { v: acc.v * n, op: '+' }
                                  if (acc.op === '/') return { v: acc.v / n, op: '+' }
                                  return { v: n, op: '+' }
                                }, { v: 0, op: '+' }).v,
                            ),
                          )
                          setCalc(Number.isFinite(n) ? String(n) : 'Error')
                        } catch {
                          setCalc('Error')
                        }
                      }
                    } else setCalc(calc === 'Error' ? k : calc + k)
                  }}
                >
                  {k}
                </button>
              ))}
              <button onClick={() => setCalc('')}>C</button>
            </div>
          </div>
        )}
        {tool === 'equation' && (
          <div className="tool-pop eq-pop">
            <strong>Equation editor</strong>
            <p className="hint-inline">Inserts into this question’s answer box, like the PARCC math editor.</p>
            <EquationEditor value={answers[q.id] || ''} onChange={setAns} readOnly={reviewMode} />
          </div>
        )}
        {tool === 'protractor' && (
          <div className="tool-pop protractor-pop">
            <strong>Protractor</strong>
            <svg viewBox="0 0 220 130" className="protractor-svg">
              <path d="M10 110 A100 100 0 0 1 210 110" fill="none" stroke="#1f5f8b" strokeWidth="2" />
              <line x1="10" y1="110" x2="210" y2="110" stroke="#1f5f8b" />
              {Array.from({ length: 19 }, (_, n) => {
                const deg = n * 10
                const rad = ((180 - deg) * Math.PI) / 180
                const x1 = 110 + 100 * Math.cos(rad)
                const y1 = 110 - 100 * Math.sin(rad)
                const x2 = 110 + 88 * Math.cos(rad)
                const y2 = 110 - 88 * Math.sin(rad)
                return (
                  <g key={deg}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1f5f8b" />
                    <text x={110 + 76 * Math.cos(rad)} y={110 - 76 * Math.sin(rad)} fontSize="7" textAnchor="middle">
                      {deg}
                    </text>
                  </g>
                )
              })}
              <line
                x1="110"
                y1="110"
                x2={110 + 96 * Math.cos(((180 - angle) * Math.PI) / 180)}
                y2={110 - 96 * Math.sin(((180 - angle) * Math.PI) / 180)}
                stroke="#c0392b"
                strokeWidth="2"
              />
            </svg>
            <input type="range" min={0} max={180} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
            <div>{angle}°</div>
          </div>
        )}
      </div>
    </div>
  )
}
