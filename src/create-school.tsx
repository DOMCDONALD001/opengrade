import { useEffect, useState } from 'react'
import * as db from './store'
import { getState, subscribe } from './store'

function useStore() {
  const [s, setS] = useState(getState())
  useEffect(() => subscribe(() => setS(getState())), [])
  return s
}

export function CreateSchoolWizard({
  step,
  onStep,
  onCancel,
  onSaved,
  schoolId,
}: {
  step: 1 | 2 | 3
  onStep: (n: 1 | 2 | 3) => void
  onCancel: () => void
  onSaved: (id: string) => void
  schoolId?: string
}) {
  const s = useStore()
  const existing = schoolId ? s.schools.find((x) => x.id === schoolId) : undefined
  const [name, setName] = useState(existing?.name || '')
  const [city, setCity] = useState(existing?.city || '')
  const [level, setLevel] = useState(existing?.level || 'K-8')
  const [year, setYear] = useState(existing?.yearLabel || '2025-2026')
  const [periods, setPeriods] = useState<'defaults' | 'q1'>('defaults')
  const [assignMe, setAssignMe] = useState(true)

  useEffect(() => {
    if (!existing) return
    setName(existing.name)
    setCity(existing.city || '')
    setLevel(existing.level || 'K-8')
    setYear(existing.yearLabel || '2025-2026')
  }, [existing?.id])

  const save = () => {
    if (!name.trim()) {
      onStep(1)
      return
    }
    if (existing) {
      db.updateSchool(existing.id, {
        name: name.trim(),
        city: city.trim(),
        level,
        yearLabel: year,
      })
      onSaved(existing.id)
      return
    }
    const id = db.createSchool(name.trim(), {
      city: city.trim(),
      level,
      yearLabel: year,
      periodSet: periods,
      assignSelf: assignMe,
    })
    if (id) onSaved(id)
  }

  return (
    <div className="create-wrap">
      <div className="kicker">{existing ? 'SCHOOLS / EDIT SCHOOL' : 'SCHOOLS / CREATE A SCHOOL'}</div>
      <h1>{existing ? (step === 1 ? 'Edit School' : step === 2 ? 'Marking Periods' : 'Confirm') : step === 1 ? 'Create a School' : step === 2 ? 'Marking Periods' : 'Confirm'}</h1>
      {step === 1 && (
        <>
          <div className="create-grid">
            <label>School Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Oak Valley Middle School" />
            <span className="help">Shown on the Schools list and in the header.</span>

            <label>City</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="optional" />
            <span className="help">Optional. Helps tell campuses apart.</span>

            <label>Level</label>
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              <option>K-8</option>
              <option>high school</option>
            </select>
            <span />

            <label>School Year</label>
            <select value={year} onChange={(e) => setYear(e.target.value)}>
              <option>2024-2025</option>
              <option>2025-2026</option>
              <option>2026-2027</option>
            </select>
            <span />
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
            {existing
              ? 'Marking periods for this campus are managed under Marking Periods after you open the school. Save to keep the current terms.'
              : 'Choose a starting set of marking periods. You can add more later.'}
          </p>
          {!existing && (
            <div className="create-checks">
              <label>
                <input
                  type="radio"
                  checked={periods === 'defaults'}
                  onChange={() => setPeriods('defaults')}
                />{' '}
                Create defaults (Quarter 1 and Semester 1 Average)
              </label>
              <label>
                <input type="radio" checked={periods === 'q1'} onChange={() => setPeriods('q1')} /> Only Quarter 1
              </label>
            </div>
          )}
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
          <p>
            <b>{name.trim() || 'Untitled school'}</b>
            {city.trim() ? ` · ${city.trim()}` : ''} · {level} · {year}
          </p>
          {!existing && (
            <label>
              <input type="checkbox" checked={assignMe} onChange={(e) => setAssignMe(e.target.checked)} /> Assign me as
              an administrator of this school
            </label>
          )}
          <div className="create-actions">
            <button className="btn gray" onClick={() => onStep(2)}>
              &lt; Back
            </button>
            <button className="btn green" onClick={save}>
              {existing ? 'Save School' : 'Create School'}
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

export function CreateSchoolSidebar({ step, onStep }: { step: 1 | 2 | 3; onStep: (n: 1 | 2 | 3) => void }) {
  return (
    <div className="create-side">
      <h3>School</h3>
      <button className={`step-ribbon ${step === 1 ? 'on' : ''}`} onClick={() => onStep(1)}>
        Step 1: School Info
      </button>
      <button className={`step-ribbon ${step === 2 ? 'on' : ''}`} onClick={() => onStep(2)}>
        Step 2: Marking Periods
      </button>
      <button className={`step-ribbon ${step === 3 ? 'on' : ''}`} onClick={() => onStep(3)}>
        Step 3: Confirm
      </button>
    </div>
  )
}
