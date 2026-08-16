import { useEffect, useMemo, useState, type DragEvent } from 'react'
import type { Klass, RepoFile } from './types'
import * as db from './store'
import { getState, subscribe } from './store'
import { attachmentFromFile } from './q-media'
import { Alert } from './icons'

function useStore() {
  const [s, setS] = useState(getState())
  useEffect(() => subscribe(() => setS(getState())), [])
  return s
}

const FOLDERS = ['Handouts', 'Assignments', 'Rubrics', 'Resources', 'Links'] as const

function when(iso?: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso.replace('T', ' ').slice(0, 16)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function prettySize(n?: number) {
  if (!n) return ''
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function extOf(name: string) {
  return (name.split('.').pop() || '').toLowerCase()
}

function kindOf(f: RepoFile) {
  if (f.source === 'link' || f.source === 'drive' || f.url) return 'link'
  const mime = f.mime || ''
  if (mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/i.test(f.name)) return 'image'
  if (mime.includes('pdf') || extOf(f.name) === 'pdf') return 'pdf'
  if (/\.(docx?|rtf|txt)$/i.test(f.name)) return 'doc'
  if (/\.(pptx?|key)$/i.test(f.name)) return 'slides'
  if (/\.(xlsx?|csv)$/i.test(f.name)) return 'sheet'
  return 'file'
}

function iconOf(f: RepoFile) {
  const k = kindOf(f)
  if (k === 'link') return '🔗'
  if (k === 'image') return '🖼'
  if (k === 'pdf') return '📄'
  if (k === 'doc') return '📝'
  if (k === 'slides') return '📊'
  if (k === 'sheet') return '📑'
  return '📁'
}

function hrefOf(f: RepoFile) {
  return f.dataUrl || f.url || ''
}

export function FilesPage({ klass }: { klass?: Klass }) {
  const s = useStore()
  const user = s.users.find((u) => u.id === s.sessionUserId)
  const staff = user?.role === 'teacher' || user?.role === 'admin'
  const school = s.schools.find((x) => x.id === (klass?.schoolId || s.activeSchoolId))
  const [q, setQ] = useState('')
  const [folder, setFolder] = useState('All')
  const [sort, setSort] = useState<'name' | 'new' | 'folder'>('new')
  const [addingLink, setAddingLink] = useState(false)
  const [linkName, setLinkName] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [linkFolder, setLinkFolder] = useState('Links')
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [drag, setDrag] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [draft, setDraft] = useState({ name: '', note: '', folder: 'Handouts' })
  const [preview, setPreview] = useState<RepoFile | null>(null)

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return s.files
      .filter((f) => {
        if (klass && f.classId && f.classId !== klass.id) return false
        if (klass && !f.classId) return false
        if (!staff && !f.visibleToStudents) return false
        if (folder !== 'All' && (f.folder || 'Handouts') !== folder) return false
        if (!needle) return true
        return [f.name, f.note, f.folder, f.url].join(' ').toLowerCase().includes(needle)
      })
      .sort((a, b) => {
        if (sort === 'name') return a.name.localeCompare(b.name)
        if (sort === 'folder') return (a.folder || '').localeCompare(b.folder || '') || a.name.localeCompare(b.name)
        return (b.at || '').localeCompare(a.at || '')
      })
  }, [s.files, klass, staff, folder, q, sort])

  const counts = useMemo(() => {
    const rows = s.files.filter((f) => {
      if (klass && f.classId !== klass.id) return false
      if (!staff && !f.visibleToStudents) return false
      return true
    })
    const map: Record<string, number> = { All: rows.length }
    for (const name of FOLDERS) map[name] = rows.filter((f) => (f.folder || 'Handouts') === name).length
    return map
  }, [s.files, klass, staff])

  const upload = async (files: FileList | File[] | null) => {
    if (!klass || !staff || !files) return
    setErr('')
    try {
      for (const file of Array.from(files)) {
        const att = await attachmentFromFile(file)
        db.addFile({
          name: att.name,
          source: 'upload',
          classId: klass.id,
          mime: att.mime,
          dataUrl: att.dataUrl,
          folder: folder === 'All' || folder === 'Links' ? 'Handouts' : folder,
          note,
          size: file.size,
          visibleToStudents: true,
        })
      }
      setNote('')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not add that file.')
    }
  }

  const addLink = () => {
    if (!klass) return
    const url = linkUrl.trim()
    if (!/^https?:\/\//i.test(url)) {
      setErr('Paste a full link that starts with http:// or https://')
      return
    }
    db.addFile({
      name: linkName.trim() || url,
      source: /drive\.google|docs\.google/i.test(url) ? 'drive' : 'link',
      classId: klass.id,
      url,
      folder: linkFolder,
      note,
      visibleToStudents: true,
    })
    setLinkName('')
    setLinkUrl('')
    setNote('')
    setAddingLink(false)
    setErr('')
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDrag(false)
    void upload(e.dataTransfer.files)
  }

  const beginEdit = (f: RepoFile) => {
    setEditId(f.id)
    setDraft({ name: f.name, note: f.note || '', folder: f.folder || 'Handouts' })
  }

  const saveEdit = (id: string) => {
    db.updateFile(id, { name: draft.name.trim() || 'Untitled', note: draft.note, folder: draft.folder })
    setEditId(null)
  }

  if (!klass) {
    return (
      <>
        <h1>Files / Repository</h1>
        <p className="hint-inline">Open a class to see its shared files.</p>
      </>
    )
  }

  return (
    <>
      <div className="kicker">
        {(school?.name || 'SCHOOL').toUpperCase()} / CLASSES / {klass.name.toUpperCase()} / FILES
      </div>
      <div className="page-head">
        <div>
          <h1>{klass.name} Files</h1>
          <Alert>
            {staff
              ? 'Share handouts, rubrics, and links with the class. Students only see files you mark as shared.'
              : 'Handouts and links your teacher shared with this class.'}
          </Alert>
        </div>
        <div className="toolbar">
          {staff && (
            <button className="btn ghost" onClick={() => setAddingLink((v) => !v)}>
              {addingLink ? 'Cancel link' : 'Add link'}
            </button>
          )}
          <button
            className="btn ghost"
            onClick={() => window.print()}
          >
            Print list
          </button>
        </div>
      </div>

      <div className="file-folders" role="tablist">
        {['All', ...FOLDERS].map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={folder === name}
            className={folder === name ? 'on' : ''}
            onClick={() => setFolder(name)}
          >
            {name}
            <span>{counts[name] || 0}</span>
          </button>
        ))}
      </div>

      <div className="disc-tools">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files" aria-label="Search files" />
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort files">
          <option value="new">Newest</option>
          <option value="name">Name</option>
          <option value="folder">Folder</option>
        </select>
      </div>

      {staff && (
        <div
          className={`file-drop repo-drop ${drag ? 'over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDrag(true)
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
        >
          <div className="file-drop-icon">⬆</div>
          <div>
            <strong>Drop files here or browse</strong>
            <div className="hint-inline">PDF, images, or Office files. About 1.5 MB each. They stay on this device.</div>
          </div>
          <label className="btn">
            Upload
            <input
              type="file"
              multiple
              accept="image/*,.pdf,.doc,.docx,.txt,.csv,.ppt,.pptx,.xls,.xlsx"
              onChange={(e) => {
                void upload(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
        </div>
      )}

      {staff && addingLink && (
        <div className="panel disc-compose">
          <strong>Add a Google Drive or web link</strong>
          <input className="disc-title" value={linkName} onChange={(e) => setLinkName(e.target.value)} placeholder="Name students will see" />
          <input className="disc-title" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://" />
          <div className="form-row">
            <label>Folder</label>
            <select value={linkFolder} onChange={(e) => setLinkFolder(e.target.value)}>
              {FOLDERS.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note" />
          <div className="toolbar">
            <button className="btn" onClick={addLink}>
              Save link
            </button>
          </div>
        </div>
      )}

      {err && <div className="login-err">{err}</div>}

      {preview && (
        <div className="panel file-preview">
          <div className="page-head">
            <strong>{preview.name}</strong>
            <button className="btn ghost" onClick={() => setPreview(null)}>
              Close
            </button>
          </div>
          {kindOf(preview) === 'image' && preview.dataUrl ? (
            <img src={preview.dataUrl} alt={preview.name} />
          ) : kindOf(preview) === 'pdf' && preview.dataUrl ? (
            <iframe title={preview.name} src={preview.dataUrl} />
          ) : (
            <p className="hint-inline">Open the file in a new tab to view or download it.</p>
          )}
        </div>
      )}

      {list.length ? (
        <div className="file-grid">
          {list.map((f) => {
            const author = s.users.find((u) => u.id === f.byId)
            const editing = editId === f.id
            const open = hrefOf(f)
            return (
              <article key={f.id} className={`file-card ${f.visibleToStudents ? '' : 'private'}`}>
                <header>
                  <span className="file-ico" aria-hidden>
                    {iconOf(f)}
                  </span>
                  <div className="file-top">
                    {editing ? (
                      <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                    ) : (
                      <strong>{f.name}</strong>
                    )}
                    <div className="muted">
                      {f.folder || 'Handouts'}
                      {f.source === 'drive' ? ' · Drive' : f.source === 'link' ? ' · Link' : ''}
                      {prettySize(f.size) ? ` · ${prettySize(f.size)}` : ''}
                    </div>
                  </div>
                </header>
                {editing ? (
                  <>
                    <select value={draft.folder} onChange={(e) => setDraft({ ...draft, folder: e.target.value })}>
                      {FOLDERS.map((name) => (
                        <option key={name}>{name}</option>
                      ))}
                    </select>
                    <textarea rows={2} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
                  </>
                ) : (
                  <p>{f.note || <span className="muted">No description</span>}</p>
                )}
                <div className="muted">
                  {author?.name || 'Teacher'}
                  {f.at ? ` · ${when(f.at)}` : ''}
                  {staff && (
                    <>
                      {' · '}
                      {f.visibleToStudents ? 'Shared with class' : 'Teachers only'}
                    </>
                  )}
                </div>
                <div className="toolbar">
                  {open && (
                    <a className="btn" href={open} target="_blank" rel="noreferrer" download={f.dataUrl ? f.name : undefined}>
                      {kindOf(f) === 'link' ? 'Open' : 'Download'}
                    </a>
                  )}
                  {open && (kindOf(f) === 'image' || kindOf(f) === 'pdf') && f.dataUrl && (
                    <button className="btn ghost" onClick={() => setPreview(f)}>
                      Preview
                    </button>
                  )}
                  {!open && <span className="hint-inline">Listed resource — add a file or link to share the document.</span>}
                  {staff && !editing && (
                    <>
                      <button className="btn ghost" onClick={() => beginEdit(f)}>
                        Edit
                      </button>
                      <button className="btn ghost" onClick={() => db.updateFile(f.id, { visibleToStudents: !f.visibleToStudents })}>
                        {f.visibleToStudents ? 'Hide from students' : 'Share with class'}
                      </button>
                      <button className="btn danger" onClick={() => db.deleteFile(f.id)}>
                        Delete
                      </button>
                    </>
                  )}
                  {staff && editing && (
                    <>
                      <button className="btn" onClick={() => saveEdit(f.id)}>
                        Save
                      </button>
                      <button className="btn ghost" onClick={() => setEditId(null)}>
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="panel disc-empty">
          <strong>{q || folder !== 'All' ? 'No files match' : 'No files yet'}</strong>
          <p>
            {staff
              ? 'Upload a handout or paste a Drive link so students can find class materials in one place.'
              : 'Your teacher has not shared files in this folder yet.'}
          </p>
        </div>
      )}
    </>
  )
}
