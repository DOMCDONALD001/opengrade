import { useEffect, useRef, useState, type KeyboardEvent } from 'react'

/** Compact markup used in answers: «f:a|b» fraction, «s:x» sqrt, «p:n|x» nth root, «u:b|e» sup, «d:b|s» sub, «a:x» abs, «m:w|n|d» mixed. */

export function equationPlain(src: string) {
  return src
    .replace(/«f:([^|»]*)\|([^»]*)»/g, '($1)/($2)')
    .replace(/«s:([^»]*)»/g, 'sqrt($1)')
    .replace(/«p:([^|»]*)\|([^»]*)»/g, 'root[$1]($2)')
    .replace(/«u:([^|»]*)\|([^»]*)»/g, '$1^($2)')
    .replace(/«d:([^|»]*)\|([^»]*)»/g, '$1_$2')
    .replace(/«a:([^»]*)»/g, '|$1|')
    .replace(/«m:([^|»]*)\|([^|»]*)\|([^»]*)»/g, '$1 $2/$3')
}

export function equationNumeric(src: string): number | null {
  const plain = equationPlain(src)
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, String(Math.PI))
  if (!/^[\d.+\-*/() sqrtroot\[\],]+$/i.test(plain.replace(/sqrt|root/g, ''))) {
    const simple = plain.replace(/[^0-9.\-]/g, '')
    if (!simple) return null
    const n = Number(simple)
    return Number.isFinite(n) ? n : null
  }
  try {
    const expr = plain
      .replace(/sqrt\(([^)]+)\)/g, 'Math.sqrt($1)')
      .replace(/root\[([^\]]+)\]\(([^)]+)\)/g, 'Math.pow($2,1/$1)')
    if (!/^[\d.+\-*/() Mathsqrtpow,]+$/.test(expr.replace(/Math\.(sqrt|pow)/g, ''))) return null
    const n = Function(`"use strict"; return (${expr})`)() as number
    return Number.isFinite(n) ? n : null
  } catch {
    return null
  }
}

export function EquationView({ value, className }: { value: string; className?: string }) {
  if (!value) return null
  const parts: { t: string; a?: string; b?: string; c?: string }[] = []
  const re = /«f:([^|»]*)\|([^»]*)»|«s:([^»]*)»|«p:([^|»]*)\|([^»]*)»|«u:([^|»]*)\|([^»]*)»|«d:([^|»]*)\|([^»]*)»|«a:([^»]*)»|«m:([^|»]*)\|([^|»]*)\|([^»]*)»/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(value))) {
    if (m.index > last) parts.push({ t: 'text', a: value.slice(last, m.index) })
    if (m[1] != null) parts.push({ t: 'f', a: m[1], b: m[2] })
    else if (m[3] != null) parts.push({ t: 's', a: m[3] })
    else if (m[4] != null) parts.push({ t: 'p', a: m[4], b: m[5] })
    else if (m[6] != null) parts.push({ t: 'u', a: m[6], b: m[7] })
    else if (m[8] != null) parts.push({ t: 'd', a: m[8], b: m[9] })
    else if (m[10] != null) parts.push({ t: 'a', a: m[10] })
    else parts.push({ t: 'm', a: m[11], b: m[12], c: m[13] })
    last = m.index + m[0].length
  }
  if (last < value.length) parts.push({ t: 'text', a: value.slice(last) })
  return (
    <span className={`eq-view ${className || ''}`}>
      {parts.map((p, i) => {
        if (p.t === 'text') return <span key={i}>{p.a}</span>
        if (p.t === 'f')
          return (
            <span key={i} className="eq-frac">
              <span className="eq-num">{p.a}</span>
              <span className="eq-den">{p.b}</span>
            </span>
          )
        if (p.t === 's')
          return (
            <span key={i} className="eq-sqrt">
              <span className="eq-rad">√</span>
              <span className="eq-radic">{p.a}</span>
            </span>
          )
        if (p.t === 'p')
          return (
            <span key={i} className="eq-sqrt">
              <sup className="eq-index">{p.a}</sup>
              <span className="eq-rad">√</span>
              <span className="eq-radic">{p.b}</span>
            </span>
          )
    if (p.t === 'u')
      return (
        <span key={i} className="eq-pow">
          <span className="eq-base">{p.a}</span>
          <span className="eq-exp">{p.b}</span>
        </span>
      )
    if (p.t === 'd')
      return (
        <span key={i} className="eq-pow">
          <span className="eq-base">{p.a}</span>
          <span className="eq-sub">{p.b}</span>
        </span>
      )
        if (p.t === 'a')
          return (
            <span key={i} className="eq-abs">
              {p.a}
            </span>
          )
        return (
          <span key={i} className="eq-mixed">
            <span className="eq-whole">{p.a}</span>
            <span className="eq-frac">
              <span className="eq-num">{p.b}</span>
              <span className="eq-den">{p.c}</span>
            </span>
          </span>
        )
      })}
    </span>
  )
}

type Piece =
  | { t: 'text'; v: string }
  | { t: 'f'; a: string; b: string }
  | { t: 'm'; a: string; b: string; c: string }
  | { t: 's'; a: string }
  | { t: 'p'; a: string; b: string }
  | { t: 'u'; a: string; b: string }
  | { t: 'd'; a: string; b: string }
  | { t: 'a'; a: string }

type Field = 'v' | 'a' | 'b' | 'c'
type Slot = { i: number; field: Field }

type EqKey = { label: string; insert: string; title: string; wide?: boolean }

const BASIC_KEYS: EqKey[] = [
  { label: 'a/b', insert: '«f:|»', title: 'Fraction' },
  { label: 'xⁿ', insert: '«u:|»', title: 'Exponent' },
  { label: '√', insert: '«s:»', title: 'Square root' },
  { label: '+', insert: '+', title: 'Plus' },
  { label: '−', insert: '−', title: 'Minus' },
  { label: '×', insert: '×', title: 'Times' },
  { label: '÷', insert: '÷', title: 'Divide' },
  { label: '=', insert: '=', title: 'Equals' },
]

const MORE_KEYS: EqKey[] = [
  { label: 'n a/b', insert: '«m:||»', title: 'Mixed number', wide: true },
  { label: 'xₙ', insert: '«d:|»', title: 'Subscript' },
  { label: 'ⁿ√', insert: '«p:|»', title: 'Nth root' },
  { label: '|x|', insert: '«a:»', title: 'Absolute value' },
  { label: '( )', insert: '()', title: 'Parentheses' },
]

const SYMBOL_KEYS: EqKey[] = [
  { label: '<', insert: '<', title: 'Less than' },
  { label: '>', insert: '>', title: 'Greater than' },
  { label: '≤', insert: '≤', title: 'Less or equal' },
  { label: '≥', insert: '≥', title: 'Greater or equal' },
  { label: '≠', insert: '≠', title: 'Not equal' },
  { label: 'π', insert: 'π', title: 'Pi' },
  { label: '°', insert: '°', title: 'Degrees' },
]

const VAR_KEYS: EqKey[] = [
  { label: 'x', insert: 'x', title: 'x' },
  { label: 'y', insert: 'y', title: 'y' },
  { label: 'n', insert: 'n', title: 'n' },
]

const CONST_KEYS: EqKey[] = [
  { label: 'π', insert: 'π', title: 'Pi' },
  { label: 'e', insert: 'e', title: 'e' },
  { label: 'i', insert: 'i', title: 'Imaginary i' },
  { label: '∞', insert: '∞', title: 'Infinity' },
  { label: 'θ', insert: 'θ', title: 'Theta' },
  { label: '°', insert: '°', title: 'Degrees' },
  { label: '±', insert: '±', title: 'Plus minus' },
]

const TRIG_KEYS: EqKey[] = [
  { label: 'sin', insert: 'sin(', title: 'Sine' },
  { label: 'cos', insert: 'cos(', title: 'Cosine' },
  { label: 'tan', insert: 'tan(', title: 'Tangent' },
  { label: 'sin⁻¹', insert: 'sin⁻¹(', title: 'Arcsine' },
  { label: 'cos⁻¹', insert: 'cos⁻¹(', title: 'Arccosine' },
  { label: 'tan⁻¹', insert: 'tan⁻¹(', title: 'Arctangent' },
]

const LOG_KEYS: EqKey[] = [
  { label: 'log', insert: 'log(', title: 'Log' },
  { label: 'ln', insert: 'ln(', title: 'Natural log' },
  { label: '[ ]', insert: '[]', title: 'Brackets' },
  { label: '| |', insert: '«a:»', title: 'Absolute value' },
]

const NUM_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '.', '−']

function parseCore(src: string): Piece[] {
  const cooked = src.replace(/(^|[^«])(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)/g, '$1«f:$2|$3»')
  const pieces: Piece[] = []
  const re =
    /«f:([^|»]*)\|([^»]*)»|«s:([^»]*)»|«p:([^|»]*)\|([^»]*)»|«u:([^|»]*)\|([^»]*)»|«d:([^|»]*)\|([^»]*)»|«a:([^»]*)»|«m:([^|»]*)\|([^|»]*)\|([^»]*)»/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(cooked))) {
    if (m.index > last) pieces.push({ t: 'text', v: cooked.slice(last, m.index) })
    if (m[1] != null) pieces.push({ t: 'f', a: m[1], b: m[2] })
    else if (m[3] != null) pieces.push({ t: 's', a: m[3] })
    else if (m[4] != null) pieces.push({ t: 'p', a: m[4], b: m[5] })
    else if (m[6] != null) pieces.push({ t: 'u', a: m[6], b: m[7] })
    else if (m[8] != null) pieces.push({ t: 'd', a: m[8], b: m[9] })
    else if (m[10] != null) pieces.push({ t: 'a', a: m[10] })
    else pieces.push({ t: 'm', a: m[11], b: m[12], c: m[13] })
    last = m.index + m[0].length
  }
  if (last < cooked.length) pieces.push({ t: 'text', v: cooked.slice(last) })
  return pieces
}

function padPieces(pieces: Piece[]): Piece[] {
  const next = [...pieces]
  if (!next.length) return [{ t: 'text', v: '' }]
  if (next[0].t !== 'text') next.unshift({ t: 'text', v: '' })
  if (next[next.length - 1].t !== 'text') next.push({ t: 'text', v: '' })
  return next
}

function parsePieces(src: string): Piece[] {
  return padPieces(parseCore(src))
}

function serializePieces(pieces: Piece[]) {
  return pieces
    .map((p) => {
      if (p.t === 'text') return p.v
      if (p.t === 'f') return `«f:${p.a}|${p.b}»`
      if (p.t === 'm') return `«m:${p.a}|${p.b}|${p.c}»`
      if (p.t === 's') return `«s:${p.a}»`
      if (p.t === 'p') return `«p:${p.a}|${p.b}»`
      if (p.t === 'u') return `«u:${p.a}|${p.b}»`
      if (p.t === 'd') return `«d:${p.a}|${p.b}»`
      return `«a:${p.a}»`
    })
    .join('')
}

function fieldsOf(p: Piece): Field[] {
  if (p.t === 'text') return ['v']
  if (p.t === 's' || p.t === 'a') return ['a']
  if (p.t === 'm') return ['a', 'b', 'c']
  return ['a', 'b']
}

function getField(p: Piece, field: Field) {
  if (p.t === 'text') return field === 'v' ? p.v : ''
  if (field === 'a') return p.a
  if (field === 'b' && 'b' in p) return p.b
  if (field === 'c' && p.t === 'm') return p.c
  return ''
}

function setField(p: Piece, field: Field, v: string): Piece {
  if (p.t === 'text') return { ...p, v }
  if (p.t === 'f') return { ...p, [field === 'b' ? 'b' : 'a']: v }
  if (p.t === 'm') return { ...p, [field === 'c' ? 'c' : field === 'b' ? 'b' : 'a']: v }
  if (p.t === 's' || p.t === 'a') return { ...p, a: v }
  return { ...p, [field === 'b' ? 'b' : 'a']: v }
}

function allSlots(pieces: Piece[]): Slot[] {
  return pieces.flatMap((p, i) => fieldsOf(p).map((field) => ({ i, field })))
}

function parseInsert(token: string): Piece {
  const bits = parseCore(token)
  const bit = bits.find((p) => p.t !== 'text')
  if (bit) return bit
  const text = bits.find((p) => p.t === 'text' && p.v)
  return text || { t: 'text', v: token }
}

function takeToken(raw: string) {
  const m = raw.match(/([0-9]*\.?[0-9]+|[A-Za-zπθei]+)$/)
  return { token: m?.[1] ?? '', head: raw.slice(0, raw.length - (m?.[1].length ?? 0)) }
}

function Palette({
  keys,
  onInsert,
}: {
  keys: EqKey[]
  onInsert: (token: string) => void
}) {
  return (
    <div className="eq-palette" role="toolbar">
      {keys.map((k) => (
        <button
          key={k.title}
          type="button"
          title={k.title}
          className={k.wide ? 'wide' : ''}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onInsert(k.insert)}
        >
          {k.label}
        </button>
      ))}
    </div>
  )
}

function SlotInput({
  slot,
  value,
  readOnly,
  onChange,
  onKey,
  onFocusSlot,
}: {
  slot: string
  value: string
  readOnly?: boolean
  onChange: (v: string) => void
  onKey: (e: KeyboardEvent<HTMLInputElement>) => void
  onFocusSlot: (slot: string) => void
}) {
  return (
    <input
      data-slot={slot}
      className="eq-slot"
      value={value}
      readOnly={readOnly}
      size={Math.max(1, value.length || 1)}
      aria-label="Equation value"
      onFocus={() => onFocusSlot(slot)}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKey}
    />
  )
}

export function EquationEditor({
  value,
  onChange,
  readOnly,
  numericPad,
}: {
  value: string
  onChange: (next: string) => void
  readOnly?: boolean
  numericPad?: boolean
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [focus, setFocus] = useState('0:v')
  const pieces = parsePieces(value)

  useEffect(() => {
    const el = rootRef.current?.querySelector<HTMLInputElement>(`[data-slot="${focus}"]`)
    el?.focus()
  }, [focus])

  const commit = (next: Piece[], nextFocus?: string) => {
    onChange(serializePieces(next))
    if (nextFocus) setFocus(nextFocus)
  }

  const current = (): Slot => {
    const [i, field] = focus.split(':')
    const slot = { i: Number(i) || 0, field: (field || 'v') as Field }
    if (!pieces[slot.i] || !fieldsOf(pieces[slot.i]).includes(slot.field)) {
      const last = allSlots(pieces).at(-1)
      return last || { i: 0, field: 'v' }
    }
    return slot
  }

  const move = (dir: -1 | 1) => {
    const slots = allSlots(pieces)
    const here = current()
    const idx = slots.findIndex((s) => s.i === here.i && s.field === here.field)
    const next = slots[idx + dir]
    if (next) setFocus(`${next.i}:${next.field}`)
  }

  const updateSlot = (i: number, field: Field, v: string) => {
    commit(pieces.map((p, n) => (n === i ? setField(p, field, v) : p)))
  }

  const slashAt = (i: number, field: Field, caret: number) => {
    const p = pieces[i]
    const raw = getField(p, field)
    const left = raw.slice(0, caret)
    const right = raw.slice(caret)
    const m = left.match(/([0-9]*\.?[0-9]+|[A-Za-zπ]+)$/)
    const num = m?.[1] ?? ''
    const head = left.slice(0, left.length - num.length)
    if (p.t === 'text') {
      const next: Piece[] = []
      pieces.slice(0, i).forEach((x) => next.push(x))
      if (head) next.push({ t: 'text', v: head })
      next.push({ t: 'f', a: num, b: '' })
      if (right) next.push({ t: 'text', v: right })
      pieces.slice(i + 1).forEach((x) => next.push(x))
      const padded = padPieces(next)
      const fi = padded.findIndex((x) => x.t === 'f' && x.a === num && x.b === '')
      commit(padded, `${fi >= 0 ? fi : head ? i + 1 : i}:b`)
      return
    }
    const filled = setField(p, field, head)
    const frac: Piece = { t: 'f', a: num, b: right }
    const padded = padPieces([...pieces.slice(0, i), filled, frac, ...pieces.slice(i + 1)])
    const fi = padded.findIndex((x) => x === frac)
    commit(padded, `${fi >= 0 ? fi : i + 1}:b`)
  }

  const caretOf = (el: HTMLInputElement) => el.selectionStart ?? el.value.length

  const onSlotKey = (i: number, field: Field, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === '/' || e.key === '÷') {
      e.preventDefault()
      slashAt(i, field, caretOf(e.currentTarget))
      return
    }
    if (e.key === '^') {
      e.preventDefault()
      insert({ t: 'u', a: '', b: '' }, caretOf(e.currentTarget))
      return
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      move(e.shiftKey ? -1 : 1)
      return
    }
    if (e.key === 'ArrowRight' && caretOf(e.currentTarget) === e.currentTarget.value.length) {
      e.preventDefault()
      move(1)
    }
    if (e.key === 'ArrowLeft' && caretOf(e.currentTarget) === 0) {
      e.preventDefault()
      move(-1)
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      const last = allSlots(pieces).at(-1)
      if (last) setFocus(`${last.i}:${last.field}`)
    }
    if (e.key === 'Backspace' && !e.currentTarget.value) {
      e.preventDefault()
      removeEmpty(i, field)
    }
  }

  const removeEmpty = (i: number, field: Field) => {
    const p = pieces[i]
    if (p.t !== 'text' && field === fieldsOf(p)[0]) {
      const keep = p.t === 'f' || p.t === 'u' || p.t === 'd' ? p.a : ''
      const next = [...pieces]
      next.splice(i, 1, { t: 'text', v: keep })
      const cleaned = next.filter((x) => !(x.t === 'text' && !x.v))
      commit(cleaned.length ? cleaned : [{ t: 'text', v: '' }], `${Math.max(0, i)}:v`)
      return
    }
    move(-1)
  }

  const caretInFocus = () => {
    const el = rootRef.current?.querySelector<HTMLInputElement>(`[data-slot="${focus}"]`)
    if (el && document.activeElement === el) return el.selectionStart ?? el.value.length
    return undefined
  }

  const insert = (token: string | Piece, caret?: number) => {
    if (readOnly) return
    const here = current()
    const asText = typeof token === 'string' && !token.includes('«')
    const p = pieces[here.i] || { t: 'text' as const, v: '' }
    const raw = getField(p, here.field)
    const cut = caret ?? caretInFocus() ?? raw.length
    if (asText) {
      const nextVal = raw.slice(0, cut) + token + raw.slice(cut)
      updateSlot(here.i, here.field, nextVal)
      setFocus(`${here.i}:${here.field}`)
      return
    }
    const bit = typeof token === 'string' ? parseInsert(token) : token
    const left = raw.slice(0, cut)
    const right = raw.slice(cut)
    const wrap = bit.t === 'u' || bit.t === 'd' || bit.t === 'f' || bit.t === 's' || bit.t === 'a'
    const { token: grabbed, head } = wrap ? takeToken(left) : { token: '', head: left }
    let piece = bit
    let focusField: Field = fieldsOf(bit)[0]
    if (bit.t === 'u' || bit.t === 'd' || bit.t === 'f') {
      piece = { ...bit, a: grabbed || bit.a, b: bit.b || right }
      focusField = 'b'
    } else if (bit.t === 's' || bit.t === 'a') {
      piece = { ...bit, a: grabbed || bit.a || right }
      focusField = 'a'
    } else if (bit.t === 'p') {
      piece = { ...bit, a: bit.a, b: grabbed || bit.b || right }
      focusField = grabbed ? 'a' : 'b'
    } else if (bit.t === 'm') {
      piece = { ...bit, a: grabbed || bit.a }
      focusField = grabbed ? 'b' : 'a'
    }
    const next: Piece[] = []
    pieces.slice(0, here.i).forEach((x) => next.push(x))
    if (p.t === 'text') {
      if (head) next.push({ t: 'text', v: head })
      next.push(piece)
      if (right && bit.t !== 'u' && bit.t !== 'd' && bit.t !== 'f' && bit.t !== 's' && bit.t !== 'a' && bit.t !== 'p') {
        next.push({ t: 'text', v: right })
      }
    } else {
      next.push(setField(p, here.field, head))
      next.push(piece)
      if (right && !wrap && bit.t !== 'p' && bit.t !== 'm') next.push({ t: 'text', v: right })
    }
    pieces.slice(here.i + 1).forEach((x) => next.push(x))
    const padded = padPieces(next)
    const idx = padded.findIndex((x) => x === piece)
    commit(padded, `${idx >= 0 ? idx : here.i + (head ? 1 : 0)}:${focusField}`)
  }

  const backspace = () => {
    const here = current()
    const cur = getField(pieces[here.i], here.field)
    if (cur) {
      updateSlot(here.i, here.field, cur.slice(0, -1))
      return
    }
    removeEmpty(here.i, here.field)
  }

  const renderPiece = (p: Piece, i: number) => {
    const slot = (field: Field) => (
      <SlotInput
        slot={`${i}:${field}`}
        value={getField(p, field)}
        readOnly={readOnly}
        onChange={(v) => updateSlot(i, field, v)}
        onKey={(e) => onSlotKey(i, field, e)}
        onFocusSlot={setFocus}
      />
    )
    if (p.t === 'text') return <span key={i} className="eq-text">{slot('v')}</span>
    if (p.t === 'f')
      return (
        <span key={i} className="eq-frac">
          {slot('a')}
          {slot('b')}
        </span>
      )
    if (p.t === 's')
      return (
        <span key={i} className="eq-sqrt">
          <span className="eq-rad">√</span>
          <span className="eq-radic">{slot('a')}</span>
        </span>
      )
    if (p.t === 'p')
      return (
        <span key={i} className="eq-sqrt">
          <sup className="eq-index">{slot('a')}</sup>
          <span className="eq-rad">√</span>
          <span className="eq-radic">{slot('b')}</span>
        </span>
      )
    if (p.t === 'u')
      return (
        <span key={i} className="eq-pow">
          <span className="eq-base">{slot('a')}</span>
          <span className="eq-exp">{slot('b')}</span>
        </span>
      )
    if (p.t === 'd')
      return (
        <span key={i} className="eq-pow">
          <span className="eq-base">{slot('a')}</span>
          <span className="eq-sub">{slot('b')}</span>
        </span>
      )
    if (p.t === 'a')
      return (
        <span key={i} className="eq-abs">
          {slot('a')}
        </span>
      )
    return (
      <span key={i} className="eq-mixed">
        <span className="eq-whole">{slot('a')}</span>
        <span className="eq-frac">
          {slot('b')}
          {slot('c')}
        </span>
      </span>
    )
  }

  return (
    <div className={`eq-editor ${readOnly ? 'locked' : ''}`} aria-label="Equation editor">
      <div
        ref={rootRef}
        className="eq-canvas"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('input')) return
          const lastText = [...pieces].map((p, i) => ({ p, i })).reverse().find((x) => x.p.t === 'text')
          if (lastText) setFocus(`${lastText.i}:v`)
        }}
      >
        {pieces.map(renderPiece)}
        <span className="eq-tail" title="Click to type after" />
        {!value && <span className="eq-ph">Type a number, then / for a fraction. Click after a box to keep typing.</span>}
      </div>
      {!readOnly && (
        <>
          <div className="eq-palette eq-basic" role="toolbar" aria-label="Basic math">
            {BASIC_KEYS.map((k) => (
              <button
                key={k.title}
                type="button"
                title={k.title}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insert(k.insert)}
              >
                {k.label}
              </button>
            ))}
            <button type="button" title="Backspace" onMouseDown={(e) => e.preventDefault()} onClick={backspace}>
              ⌫
            </button>
            <button type="button" title="Clear" onMouseDown={(e) => e.preventDefault()} onClick={() => commit([{ t: 'text', v: '' }], '0:v')}>
              Clear
            </button>
          </div>
          {numericPad ? (
            <div className="eq-palette nums" role="toolbar" aria-label="Numbers">
              {NUM_KEYS.map((k) => (
                <button key={k} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(k === '−' ? '−' : k)}>
                  {k}
                </button>
              ))}
            </div>
          ) : (
            <details className="eq-acc">
              <summary>Numbers</summary>
              <div className="eq-palette nums">
                {NUM_KEYS.map((k) => (
                  <button key={k} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(k === '−' ? '−' : k)}>
                    {k}
                  </button>
                ))}
              </div>
            </details>
          )}
          <details className="eq-acc">
            <summary>More operations</summary>
            <Palette keys={MORE_KEYS} onInsert={insert} />
          </details>
          <details className="eq-acc">
            <summary>Symbols</summary>
            <Palette keys={SYMBOL_KEYS} onInsert={insert} />
          </details>
          <details className="eq-acc">
            <summary>Variables</summary>
            <Palette keys={VAR_KEYS} onInsert={insert} />
          </details>
          <details className="eq-acc">
            <summary>Constants</summary>
            <Palette keys={CONST_KEYS} onInsert={insert} />
          </details>
          <details className="eq-acc">
            <summary>Trig</summary>
            <Palette keys={TRIG_KEYS} onInsert={insert} />
          </details>
          <details className="eq-acc">
            <summary>Logs & grouping</summary>
            <Palette keys={LOG_KEYS} onInsert={insert} />
          </details>
        </>
      )}
    </div>
  )
}
