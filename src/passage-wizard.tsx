import { useState } from 'react'
import type { QuestionType } from './types'
import * as db from './store'
import { Alert } from './icons'
import { fileToDataUrl } from './q-media'

const GRADES = [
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

const SUBJECTS = ['English / Language Arts', 'Science', 'Social Studies', 'Math']
const GENRES = ['Literary', 'Informational', 'Drama', 'Poetry', 'Historical', 'Scientific', 'Paired texts']

const ITEM_TYPES: { type: QuestionType; label: string }[] = [
  { type: 'multiple_choice', label: 'Multiple choice' },
  { type: 'multiple_select', label: 'Multi-select' },
  { type: 'true_false', label: 'True / False' },
  { type: 'short_answer', label: 'Short answer' },
  { type: 'essay', label: 'Essay' },
  { type: 'dropdown', label: 'Inline dropdown' },
  { type: 'fill_blank', label: 'Fill-in' },
]

type DraftItem = {
  key: string
  type: QuestionType
  prompt: string
  options: string[]
  correct: number[]
  points: number
}

function blankItem(type: QuestionType): DraftItem {
  return {
    key: `d_${Math.random().toString(36).slice(2, 8)}`,
    type,
    prompt: '',
    options:
      type === 'true_false'
        ? ['True', 'False']
        : type === 'multiple_choice' || type === 'multiple_select'
          ? ['', '', '', '']
          : type === 'dropdown'
            ? []
            : [],
    correct: type === 'true_false' ? [0] : [],
    points: type === 'essay' ? 2 : 1,
  }
}

function words(paras: string[]) {
  return paras.join(' ').trim().split(/\s+/).filter(Boolean).length
}

export function PassageWizard({
  testId,
  sectionId,
  linkQuestionId,
  onClose,
  onDone,
}: {
  testId: string
  sectionId?: string
  linkQuestionId?: string
  onClose: () => void
  onDone: (passageId: string, questionIds: string[]) => void
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [title, setTitle] = useState('')
  const [grade, setGrade] = useState('7th Grade')
  const [subject, setSubject] = useState('English / Language Arts')
  const [genre, setGenre] = useState('Literary')
  const [author, setAuthor] = useState('')
  const [source, setSource] = useState('')
  const [paras, setParas] = useState([''])
  const [imageUrl, setImageUrl] = useState('')
  const [items, setItems] = useState<DraftItem[]>([])
  const [err, setErr] = useState('')

  const readyAbout = !!title.trim()
  const readyText = paras.some((p) => p.trim())

  const setPara = (i: number, v: string) => setParas(paras.map((p, n) => (n === i ? v : p)))
  const addPara = () => setParas([...paras, ''])
  const dropPara = (i: number) => setParas(paras.length === 1 ? [''] : paras.filter((_, n) => n !== i))
  const movePara = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 0 || j >= paras.length) return
    const next = [...paras]
    const tmp = next[i]
    next[i] = next[j]
    next[j] = tmp
    setParas(next)
  }

  const pasteSplit = (text: string) => {
    const bits = text.split(/\n\s*\n/).map((p) => p.replace(/\n+/g, ' ').trim()).filter(Boolean)
    if (bits.length > 1) setParas(bits)
  }

  const save = () => {
    if (!readyAbout || !readyText) {
      setErr('Add a title and at least one paragraph.')
      setStep(!readyAbout ? 1 : 2)
      return
    }
    const pid = db.addPassage({
      title,
      grade,
      subject,
      genre,
      author,
      source,
      paragraphs: paras,
      imageUrl,
    })
    const qids: string[] = []
    if (linkQuestionId) {
      db.linkPassage(testId, linkQuestionId, pid)
      qids.push(linkQuestionId)
    }
    for (const item of items) {
      if (!item.prompt.trim()) continue
      const qid = db.addQuestion(testId, item.type, item.prompt, sectionId)
      if (!qid) continue
      const extra: Parameters<typeof db.updateQuestion>[2] = {
        points: item.points,
        options: item.options,
        correct: item.correct,
        tfAnswer: item.type === 'true_false' ? ((item.options[item.correct[0]] || 'True') as 'True' | 'False') : undefined,
      }
      db.updateQuestion(testId, qid, extra)
      db.linkPassage(testId, qid, pid)
      qids.push(qid)
    }
    onDone(pid, qids)
  }

  return (
    <div className="create-wrap pass-wiz">
      <h1>Create a passage</h1>
      <div className="wiz-ribbons">
        {(
          [
            [1, '1. About'],
            [2, '2. Write'],
            [3, '3. Items'],
            [4, '4. Review'],
          ] as const
        ).map(([n, label]) => (
          <button key={n} type="button" className={`step-ribbon ${step === n ? 'on' : ''}`} onClick={() => setStep(n)}>
            {label}
          </button>
        ))}
      </div>

      {step === 1 && (
        <>
          <Alert>Students see this passage next to every item you attach in step 3.</Alert>
          <div className="create-grid">
            <label>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Frog and Coyote’s Race" />
            <span className="help">Shown above the reading in the player.</span>

            <label>Grade</label>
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

            <label>Genre</label>
            <select value={genre} onChange={(e) => setGenre(e.target.value)}>
              {GENRES.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
            <span className="help">Helps you find it later in the passage bank.</span>

            <label>Author</label>
            <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Optional" />
            <span />

            <label>Source</label>
            <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Book, site, or released item" />
            <span className="help">Credit the original text if you adapted it.</span>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <Alert>
            One box per paragraph. Paste a whole text and it will split on blank lines. {words(paras)} words.
          </Alert>
          <div className="pass-write">
            {paras.map((p, i) => (
              <div key={i} className="pass-para">
                <div className="pass-para-h">
                  <strong>¶ {i + 1}</strong>
                  <button type="button" className="linkish" onClick={() => movePara(i, -1)} disabled={i === 0}>
                    Up
                  </button>
                  <button type="button" className="linkish" onClick={() => movePara(i, 1)} disabled={i === paras.length - 1}>
                    Down
                  </button>
                  <button type="button" className="linkish" onClick={() => dropPara(i)}>
                    Remove
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={p}
                  placeholder="Type or paste this paragraph…"
                  onChange={(e) => setPara(i, e.target.value)}
                  onPaste={(e) => {
                    const text = e.clipboardData.getData('text')
                    if (paras.length === 1 && !p.trim() && /\n\s*\n/.test(text)) {
                      e.preventDefault()
                      pasteSplit(text)
                    }
                  }}
                />
              </div>
            ))}
            <button type="button" className="btn ghost" onClick={addPara}>
              + Paragraph
            </button>
            <div className="form-row" style={{ marginTop: 16 }}>
              <label>Figure</label>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    void fileToDataUrl(file).then(setImageUrl).catch(() => setErr('Could not read that image.'))
                    e.target.value = ''
                  }}
                />
                <div className="hint-inline">Optional diagram or photo shown with the passage.</div>
                {imageUrl && (
                  <div className="pass-fig">
                    <img src={imageUrl} alt="" />
                    <button type="button" className="linkish" onClick={() => setImageUrl('')}>
                      Remove figure
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <Alert>
            {linkQuestionId
              ? 'This passage will also attach to the item you were editing. Add more items if you want a set.'
              : 'Each item is linked to this passage. You can add more later from the test.'}
          </Alert>
          <div className="toolbar" style={{ marginBottom: 12 }}>
            {ITEM_TYPES.map((t) => (
              <button key={t.type} type="button" className="btn ghost" onClick={() => setItems([...items, blankItem(t.type)])}>
                + {t.label}
              </button>
            ))}
          </div>
          {items.map((item, i) => (
            <div className="panel pass-item" key={item.key}>
              <div className="pass-item-h">
                <strong>
                  Item {i + 1} · {ITEM_TYPES.find((t) => t.type === item.type)?.label}
                </strong>
                <button type="button" className="linkish" onClick={() => setItems(items.filter((x) => x.key !== item.key))}>
                  Remove
                </button>
              </div>
              <textarea
                rows={3}
                value={item.prompt}
                placeholder={item.type === 'dropdown' ? 'The narrator is [*proud|afraid] of Coyote.' : 'Question students answer after reading…'}
                onChange={(e) => setItems(items.map((x) => (x.key === item.key ? { ...x, prompt: e.target.value } : x)))}
              />
              {(item.type === 'multiple_choice' || item.type === 'multiple_select' || item.type === 'true_false') && (
                <div className="pass-choices">
                  {item.options.map((opt, n) => (
                    <label key={n}>
                      <input
                        type={item.type === 'multiple_select' ? 'checkbox' : 'radio'}
                        name={item.key}
                        checked={item.correct.includes(n)}
                        onChange={() => {
                          const next =
                            item.type === 'multiple_select'
                              ? item.correct.includes(n)
                                ? item.correct.filter((c) => c !== n)
                                : [...item.correct, n]
                              : [n]
                          setItems(items.map((x) => (x.key === item.key ? { ...x, correct: next } : x)))
                        }}
                      />
                      <input
                        value={opt}
                        placeholder={`Choice ${n + 1}`}
                        onChange={(e) => {
                          const options = item.options.map((o, j) => (j === n ? e.target.value : o))
                          setItems(items.map((x) => (x.key === item.key ? { ...x, options } : x)))
                        }}
                      />
                    </label>
                  ))}
                  {item.type !== 'true_false' && (
                    <button
                      type="button"
                      className="linkish"
                      onClick={() => setItems(items.map((x) => (x.key === item.key ? { ...x, options: [...x.options, ''] } : x)))}
                    >
                      + choice
                    </button>
                  )}
                </div>
              )}
              <label className="pass-pts">
                Points
                <input
                  type="number"
                  min={0}
                  value={item.points}
                  onChange={(e) =>
                    setItems(items.map((x) => (x.key === item.key ? { ...x, points: Number(e.target.value) || 0 } : x)))
                  }
                />
              </label>
            </div>
          ))}
          {!items.length && (
            <p className="hint-inline">No extra items yet. You can still save the passage and write questions after.</p>
          )}
        </>
      )}

      {step === 4 && (
        <>
          <Alert kind="ok">Check the student view, then add this set to the test.</Alert>
          <div className="read-box pass-acc open">
            <div className="pass-acc-h">
              {title.trim() || 'Untitled passage'} <span className="muted">{grade}</span>
            </div>
            <div className="read-body">
              {(author || source || genre) && (
                <p className="muted">
                  {[genre, author && `by ${author}`, source].filter(Boolean).join(' · ')}
                </p>
              )}
              {imageUrl && <img src={imageUrl} alt="" className="pass-preview-img" />}
              {paras.filter((p) => p.trim()).map((p, i) => (
                <p key={i}>
                  {i + 1} {p}
                </p>
              ))}
              {!readyText && <p className="muted">No paragraphs yet.</p>}
            </div>
          </div>
          <table className="data">
            <thead>
              <tr>
                <th>Item</th>
                <th>Type</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {linkQuestionId && (
                <tr>
                  <td>Current item (already on the test)</td>
                  <td>—</td>
                  <td>—</td>
                </tr>
              )}
              {items.filter((x) => x.prompt.trim()).map((item) => (
                <tr key={item.key}>
                  <td>{item.prompt}</td>
                  <td>{ITEM_TYPES.find((t) => t.type === item.type)?.label}</td>
                  <td>{item.points}</td>
                </tr>
              ))}
              {!items.some((x) => x.prompt.trim()) && !linkQuestionId && (
                <tr>
                  <td colSpan={3}>Passage only — add items from the test after you save.</td>
                </tr>
              )}
            </tbody>
          </table>
        </>
      )}

      {err && <Alert kind="err">{err}</Alert>}
      <div className="create-actions">
        {step > 1 && (
          <button type="button" className="btn ghost" onClick={() => setStep((step - 1) as 1 | 2 | 3)}>
            Back
          </button>
        )}
        {step < 4 && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (step === 1 && !readyAbout) {
                setErr('Give the passage a title.')
                return
              }
              if (step === 2 && !readyText) {
                setErr('Write at least one paragraph.')
                return
              }
              setErr('')
              setStep((step + 1) as 2 | 3 | 4)
            }}
          >
            Next
          </button>
        )}
        {step === 4 && (
          <button type="button" className="btn" onClick={save}>
            Add to test
          </button>
        )}
        <button type="button" className="btn gray" onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  )
}
