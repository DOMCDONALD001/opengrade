import { useEffect, useMemo, useState } from 'react'
import type { DiscussionPost, Klass, User } from './types'
import * as db from './store'
import { getState, subscribe } from './store'
import { looksLikeHtml, RichText, sanitizeHtml, stripHtml } from './rich-text'
import { Alert } from './icons'

function useStore() {
  const [s, setS] = useState(getState())
  useEffect(() => subscribe(() => setS(getState())), [])
  return s
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')
}

function when(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso.replace('T', ' ').slice(0, 16)
  const diff = Date.now() - d.getTime()
  const min = Math.round(diff / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min}m ago`
  const hr = Math.round(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.round(hr / 24)
  if (day < 8) return `${day}d ago`
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function postHtml(text: string) {
  if (!text) return ''
  if (looksLikeHtml(text)) return sanitizeHtml(text)
  return sanitizeHtml(
    text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br>'),
  )
}

function previewOf(text: string) {
  const plain = stripHtml(text)
  return plain.length > 140 ? `${plain.slice(0, 140)}…` : plain
}

function titleOf(p: DiscussionPost) {
  if (p.title?.trim()) return p.title.trim()
  const plain = stripHtml(p.text)
  const line = plain.split('\n').find((x) => x.trim()) || 'Untitled topic'
  return line.length > 72 ? `${line.slice(0, 72)}…` : line
}

function roleLabel(role?: User['role']) {
  if (role === 'teacher') return 'Teacher'
  if (role === 'admin') return 'Admin'
  if (role === 'parent') return 'Parent'
  return 'Student'
}

export function DiscussionsPage({ klass }: { klass: Klass }) {
  const s = useStore()
  const user = s.users.find((u) => u.id === s.sessionUserId)
  const school = s.schools.find((x) => x.id === klass.schoolId)
  const posts = s.discussions.filter((d) => d.classId === klass.id)
  const threads = posts.filter((d) => !d.parentId)
  const repliesOf = (id: string) =>
    posts.filter((d) => d.parentId === id).sort((a, b) => a.at.localeCompare(b.at))

  const staff = user?.role === 'teacher' || user?.role === 'admin'
  const canStart = staff || (user?.role === 'student' && !!klass.allowDiscussionPosts)
  const canReply = staff || user?.role === 'student'

  const [openId, setOpenId] = useState<string | null>(null)
  const [composing, setComposing] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [reply, setReply] = useState('')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'active' | 'new' | 'replies'>('active')
  const [editId, setEditId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editBody, setEditBody] = useState('')

  const listed = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows = threads
      .map((t) => {
        const replies = repliesOf(t.id)
        const last = replies.at(-1) || t
        return { t, replies, lastAt: last.updatedAt || last.at, last }
      })
      .filter(({ t, replies }) => {
        if (!q) return true
        const blob = [titleOf(t), t.text, ...replies.map((r) => r.text), s.users.find((u) => u.id === t.byId)?.name]
          .join(' ')
          .toLowerCase()
        return blob.includes(q)
      })
    rows.sort((a, b) => {
      if (a.t.pinned !== b.t.pinned) return a.t.pinned ? -1 : 1
      if (sort === 'replies') return b.replies.length - a.replies.length
      if (sort === 'new') return b.t.at.localeCompare(a.t.at)
      return b.lastAt.localeCompare(a.lastAt)
    })
    return rows
  }, [threads, posts, query, sort, s.users])

  const open = threads.find((t) => t.id === openId)

  const startTopic = () => {
    if (!title.trim() || !stripHtml(body).trim()) return
    db.addDiscussion(klass.id, body, { title: title.trim() })
    setTitle('')
    setBody('')
    setComposing(false)
  }

  const beginEdit = (p: DiscussionPost) => {
    setEditId(p.id)
    setEditTitle(p.title || '')
    setEditBody(p.text)
  }

  const saveEdit = (p: DiscussionPost) => {
    db.updateDiscussion(p.id, { title: p.parentId ? p.title : editTitle, text: editBody })
    setEditId(null)
  }

  return (
    <>
      <div className="kicker">
        {(school?.name || 'SCHOOL').toUpperCase()} / CLASSES / {klass.name.toUpperCase()} / DISCUSSIONS
      </div>
      <div className="page-head">
        <div>
          <h1>{klass.name} Discussions</h1>
          <Alert>
            {threads.length} topic{threads.length === 1 ? '' : 's'} · {posts.length} post{posts.length === 1 ? '' : 's'}
            {klass.allowDiscussionPosts ? ' · Students may start topics' : ' · Students may reply'}
          </Alert>
        </div>
        <div className="toolbar">
          {open && (
            <button className="btn ghost" onClick={() => { setOpenId(null); setReply(''); setEditId(null) }}>
              All topics
            </button>
          )}
          {canStart && !open && (
            <button className="btn" onClick={() => setComposing((v) => !v)}>
              {composing ? 'Cancel' : 'New topic'}
            </button>
          )}
        </div>
      </div>

      {!open && (
        <div className="disc-tools">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics and replies"
            aria-label="Search discussions"
          />
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort topics">
            <option value="active">Recent activity</option>
            <option value="new">Newest topics</option>
            <option value="replies">Most replies</option>
          </select>
        </div>
      )}

      {composing && !open && (
        <div className="panel disc-compose">
          <strong>Start a topic</strong>
          <input
            className="disc-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Topic title"
          />
          <RichText value={body} onChange={setBody} placeholder="Write the question or prompt for the class…" minHeight={120} />
          <div className="toolbar">
            <button className="btn" onClick={startTopic} disabled={!title.trim() || !stripHtml(body).trim()}>
              Post topic
            </button>
            <button className="btn ghost" onClick={() => { setComposing(false); setTitle(''); setBody('') }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {open ? (
        <ThreadView
          klass={klass}
          thread={open}
          replies={repliesOf(open.id)}
          users={s.users}
          me={user}
          staff={!!staff}
          canReply={!!canReply && !open.locked}
          reply={reply}
          setReply={setReply}
          editId={editId}
          editTitle={editTitle}
          editBody={editBody}
          setEditTitle={setEditTitle}
          setEditBody={setEditBody}
          beginEdit={beginEdit}
          saveEdit={saveEdit}
          cancelEdit={() => setEditId(null)}
          onReply={() => {
            if (!stripHtml(reply).trim()) return
            db.addDiscussion(klass.id, reply, { parentId: open.id })
            setReply('')
          }}
        />
      ) : listed.length ? (
        <div className="disc-list">
          {listed.map(({ t, replies, last }) => {
            const author = s.users.find((u) => u.id === t.byId)
            const lastAuthor = s.users.find((u) => u.id === last.byId)
            return (
              <button key={t.id} type="button" className={`disc-row ${t.pinned ? 'pinned' : ''}`} onClick={() => setOpenId(t.id)}>
                <span className={`avatar sq disc-av ${author?.role === 'teacher' || author?.role === 'admin' ? 'staff' : ''}`}>
                  {initials(author?.name || '?')}
                </span>
                <span className="disc-main">
                  <span className="disc-name">
                    {t.pinned && <span className="pill">Pinned</span>}
                    {t.locked && <span className="pill mute">Closed</span>}
                    {titleOf(t)}
                  </span>
                  <span className="disc-preview">{previewOf(t.text)}</span>
                  <span className="muted">
                    {author?.name || 'User'} · {roleLabel(author?.role)} · {when(t.at)}
                  </span>
                </span>
                <span className="disc-meta">
                  <strong>{replies.length}</strong>
                  <span className="muted">repl{replies.length === 1 ? 'y' : 'ies'}</span>
                  <span className="muted">Last {when(last.updatedAt || last.at)}{lastAuthor ? ` · ${lastAuthor.name}` : ''}</span>
                </span>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="panel disc-empty">
          <strong>No topics yet</strong>
          <p>
            {canStart
              ? 'Start a topic so the class can talk through a question, reading, or lab.'
              : 'Your teacher will post the first topic. You can reply once a thread is open.'}
          </p>
        </div>
      )}
    </>
  )
}

function ThreadView({
  klass,
  thread,
  replies,
  users,
  me,
  staff,
  canReply,
  reply,
  setReply,
  editId,
  editTitle,
  editBody,
  setEditTitle,
  setEditBody,
  beginEdit,
  saveEdit,
  cancelEdit,
  onReply,
}: {
  klass: Klass
  thread: DiscussionPost
  replies: DiscussionPost[]
  users: User[]
  me?: User
  staff: boolean
  canReply: boolean
  reply: string
  setReply: (v: string) => void
  editId: string | null
  editTitle: string
  editBody: string
  setEditTitle: (v: string) => void
  setEditBody: (v: string) => void
  beginEdit: (p: DiscussionPost) => void
  saveEdit: (p: DiscussionPost) => void
  cancelEdit: () => void
  onReply: () => void
}) {
  return (
    <div className="disc-thread">
      <PostCard
        post={thread}
        users={users}
        me={me}
        staff={staff}
        isThread
        editId={editId}
        editTitle={editTitle}
        editBody={editBody}
        setEditTitle={setEditTitle}
        setEditBody={setEditBody}
        beginEdit={beginEdit}
        saveEdit={saveEdit}
        cancelEdit={cancelEdit}
      />
      <div className="disc-replies-h">
        {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
        {thread.locked ? ' · This topic is closed' : ''}
      </div>
      {replies.map((p) => (
        <PostCard
          key={p.id}
          post={p}
          users={users}
          me={me}
          staff={staff}
          editId={editId}
          editTitle={editTitle}
          editBody={editBody}
          setEditTitle={setEditTitle}
          setEditBody={setEditBody}
          beginEdit={beginEdit}
          saveEdit={saveEdit}
          cancelEdit={cancelEdit}
        />
      ))}
      {canReply ? (
        <div className="panel disc-compose">
          <strong>Reply to this topic</strong>
          <RichText value={reply} onChange={setReply} placeholder={`Share your thinking for ${klass.name}…`} minHeight={90} />
          <div className="toolbar">
            <button className="btn" onClick={onReply} disabled={!stripHtml(reply).trim()}>
              Post reply
            </button>
          </div>
        </div>
      ) : (
        <p className="hint-inline">
          {thread.locked ? 'This topic is closed. Only teachers can add more replies.' : 'You can read this discussion, but posting is limited to the class.'}
        </p>
      )}
    </div>
  )
}

function PostCard({
  post,
  users,
  me,
  staff,
  isThread,
  editId,
  editTitle,
  editBody,
  setEditTitle,
  setEditBody,
  beginEdit,
  saveEdit,
  cancelEdit,
}: {
  post: DiscussionPost
  users: User[]
  me?: User
  staff: boolean
  isThread?: boolean
  editId: string | null
  editTitle: string
  editBody: string
  setEditTitle: (v: string) => void
  setEditBody: (v: string) => void
  beginEdit: (p: DiscussionPost) => void
  saveEdit: (p: DiscussionPost) => void
  cancelEdit: () => void
}) {
  const author = users.find((u) => u.id === post.byId)
  const mine = me?.id === post.byId
  const canMod = mine || staff
  const editing = editId === post.id
  return (
    <article className={`panel disc-post ${isThread ? 'lead' : ''}`}>
      <header className="disc-who">
        <span className={`avatar sq disc-av ${author?.role === 'teacher' || author?.role === 'admin' ? 'staff' : ''}`}>
          {initials(author?.name || '?')}
        </span>
        <div>
          <strong>{author?.name || 'User'}</strong>
          <span className="pill">{roleLabel(author?.role)}</span>
          {post.pinned && <span className="pill">Pinned</span>}
          {post.locked && <span className="pill mute">Closed</span>}
          <div className="muted">
            {when(post.at)}
            {post.updatedAt ? ` · edited ${when(post.updatedAt)}` : ''}
          </div>
        </div>
      </header>
      {editing ? (
        <>
          {isThread && (
            <input className="disc-title" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="Topic title" />
          )}
          <RichText value={editBody} onChange={setEditBody} minHeight={100} />
          <div className="toolbar">
            <button className="btn" onClick={() => saveEdit(post)}>
              Save
            </button>
            <button className="btn ghost" onClick={cancelEdit}>
              Cancel
            </button>
          </div>
        </>
      ) : (
        <>
          {isThread && <h2 className="disc-h">{titleOf(post)}</h2>}
          <div className="disc-body" dangerouslySetInnerHTML={{ __html: postHtml(post.text) }} />
        </>
      )}
      {canMod && !editing && (
        <div className="toolbar">
          <button className="btn ghost" onClick={() => beginEdit(post)}>
            Edit
          </button>
          {isThread && staff && (
            <button className="btn ghost" onClick={() => db.updateDiscussion(post.id, { pinned: !post.pinned })}>
              {post.pinned ? 'Unpin' : 'Pin'}
            </button>
          )}
          {isThread && staff && (
            <button className="btn ghost" onClick={() => db.updateDiscussion(post.id, { locked: !post.locked })}>
              {post.locked ? 'Reopen' : 'Close topic'}
            </button>
          )}
          <button
            className="btn danger"
            onClick={() => {
              if (isThread && !confirm('Delete this topic and all replies?')) return
              db.deleteDiscussion(post.id)
            }}
          >
            Delete
          </button>
        </div>
      )}
    </article>
  )
}
