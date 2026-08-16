import { useEffect, useRef } from 'react'

export function stripHtml(src: string) {
  return (src || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/p>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

export function looksLikeHtml(src: string) {
  return /<\/?[a-z][\s\S]*>/i.test(src || '')
}

export function sanitizeHtml(html: string) {
  if (!html) return ''
  if (typeof document === 'undefined') return html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
  const d = document.createElement('div')
  d.innerHTML = html
  d.querySelectorAll('script,style,iframe,object,link,meta').forEach((n) => n.remove())
  d.querySelectorAll('*').forEach((el) => {
    ;[...el.attributes].forEach((a) => {
      if (/^on/i.test(a.name) || (a.name === 'href' && /^\s*javascript:/i.test(a.value))) {
        el.removeAttribute(a.name)
      }
    })
  })
  return d.innerHTML
}

export function fillBlankTokens(prompt: string) {
  const src = stripHtml(prompt)
  const re = /\[{1,2}[^\]]*\]{1,2}|_{2,}|_/g
  const parts: { kind: 'text' | 'blank'; text?: string }[] = []
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(src))) {
    if (m.index > last) parts.push({ kind: 'text', text: src.slice(last, m.index) })
    parts.push({ kind: 'blank' })
    last = m.index + m[0].length
  }
  if (last < src.length) parts.push({ kind: 'text', text: src.slice(last) })
  if (!parts.some((p) => p.kind === 'blank')) {
    if (src) parts.push({ kind: 'text', text: src })
    parts.push({ kind: 'blank' })
  }
  return parts
}

export function countFillBlanks(prompt: string) {
  return fillBlankTokens(prompt).filter((p) => p.kind === 'blank').length
}

export type DropPart = { kind: 'text'; text: string } | { kind: 'drop'; options: string[]; correct: string }

export function parseDropInner(inner: string) {
  const raw = inner.split('|').map((s) => s.trim()).filter(Boolean)
  let correct = ''
  const options = raw
    .map((o) => {
      const starred = /^\*/.test(o) || /\*$/.test(o)
      const clean = o.replace(/^\*+|\*+$/g, '').trim()
      if (starred && clean) correct = clean
      return clean
    })
    .filter(Boolean)
  if (!correct) correct = options[0] || ''
  return { options, correct }
}

export function dropdownTokens(prompt: string): DropPart[] {
  const src = stripHtml(prompt)
  const re = /\[([^\]\n]*\|[^\]\n]*)\]/g
  const parts: DropPart[] = []
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(src))) {
    if (m.index > last) parts.push({ kind: 'text', text: src.slice(last, m.index) })
    parts.push({ kind: 'drop', ...parseDropInner(m[1]) })
    last = m.index + m[0].length
  }
  if (last < src.length) parts.push({ kind: 'text', text: src.slice(last) })
  return parts
}

export function rewriteDropdown(prompt: string, index: number, options: string[], correct: string) {
  let n = 0
  const next = options.filter(Boolean)
  const marked = next.map((o) => (o === correct ? `*${o}` : o)).join('|')
  return prompt.replace(/\[([^\]\n]*\|[^\]\n]*)\]/g, (full) => (n++ === index ? `[${marked}]` : full))
}

export function Highlightable({
  text,
  html,
  prefix,
  enabled,
  hl,
  onToggle,
  className,
  as: Tag = 'div',
}: {
  text?: string
  html?: string
  prefix: string
  enabled: boolean
  hl: Record<string, boolean>
  onToggle: (key: string) => void
  className?: string
  as?: 'div' | 'h2' | 'p' | 'span'
}) {
  const raw = text || html || ''
  const plain = stripHtml(raw) || raw
  if (!enabled && html && looksLikeHtml(html)) {
    return <Tag className={className} dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />
  }
  const words = (plain || ' ').split(/(\s+)/)
  let wi = 0
  return (
    <Tag className={`${className || ''} ${enabled ? 'hl-on' : ''}`}>
      {words.map((w, n) => {
        if (/^\s+$/.test(w) || !w) return <span key={n}>{w}</span>
        const k = `${prefix}-${wi++}`
        return (
          <span
            key={n}
            className={hl[k] ? 'hl-word' : ''}
            onClick={() => {
              if (!enabled) return
              onToggle(k)
            }}
          >
            {w}
          </span>
        )
      })}
    </Tag>
  )
}

export function RichText({
  value,
  onChange,
  placeholder,
  readOnly,
  minHeight = 88,
}: {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  readOnly?: boolean
  minHeight?: number
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || readOnly) return
    if (el.innerHTML !== (value || '')) el.innerHTML = value || ''
  }, [value, readOnly])

  const cmd = (name: string, arg?: string) => {
    if (readOnly) return
    ref.current?.focus()
    document.execCommand(name, false, arg)
    onChange(sanitizeHtml(ref.current?.innerHTML || ''))
  }

  if (readOnly) {
    return (
      <div
        className="rte-doc rte-read"
        style={{ minHeight }}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(value || placeholder || '') }}
      />
    )
  }

  return (
    <div className="rte">
      <div className="rte-bar">
        <button type="button" title="Bold" onClick={() => cmd('bold')}>
          <b>B</b>
        </button>
        <button type="button" title="Italic" onClick={() => cmd('italic')}>
          <i>I</i>
        </button>
        <button type="button" title="Underline" onClick={() => cmd('underline')}>
          <u>U</u>
        </button>
        <button type="button" title="Bulleted list" onClick={() => cmd('insertUnorderedList')}>
          •
        </button>
        <button type="button" title="Numbered list" onClick={() => cmd('insertOrderedList')}>
          1.
        </button>
        <button type="button" title="Superscript" onClick={() => cmd('superscript')}>
          x²
        </button>
        <button type="button" title="Subscript" onClick={() => cmd('subscript')}>
          x₂
        </button>
        <button type="button" title="Insert equation" onClick={() => cmd('insertText', ' «f:a|b» ')}>
          ƒx
        </button>
        <button type="button" title="Clear formatting" onClick={() => cmd('removeFormat')}>
          Clear
        </button>
      </div>
      <div
        ref={ref}
        className="rte-doc"
        style={{ minHeight }}
        contentEditable
        data-placeholder={placeholder || ''}
        suppressContentEditableWarning
        onInput={() => onChange(sanitizeHtml(ref.current?.innerHTML || ''))}
        onBlur={() => onChange(sanitizeHtml(ref.current?.innerHTML || ''))}
      />
    </div>
  )
}
