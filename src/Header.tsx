import type { Klass, Role, User } from './types'
import type { Page } from './nav'
import { labelFor } from './nav'
import * as db from './store'

export function Header({
  user,
  schoolName,
  classes,
  classId,
  page,
  unread,
  onPage,
  onClass,
  onSchool,
  createStep = 1,
}: {
  user: User
  schoolName: string
  classes: Klass[]
  classId: string
  page: Page
  unread: number
  onPage: (p: Page) => void
  onClass: (id: string) => void
  onSchool?: (id: string) => void
  createStep?: 1 | 2 | 3
}) {
  const current = classes.find((c) => c.id === classId)
  const campuses = db.schoolsForUser(user.id)
  const roleLabel =
    user.role === 'admin'
      ? user.platform
        ? 'District Administrator'
        : 'School Administrator'
      : user.role === 'teacher'
        ? 'Pro Teacher'
        : user.role === 'parent'
          ? 'Parent'
          : 'Student'
  const initials = user.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)

  return (
    <header className="topbar">
      <button className="top-ico" onClick={() => onPage(homeFor(user))} title="Menu">
        ☰
      </button>
      <div className="brand">
        <img src="/opengrade-mark.svg" alt="" className="brand-mark" />
        opengrade<em>pro</em>
      </div>
      <div className="hover-menu">
        <button className="class-trigger" type="button">
          {user.role === 'admin'
            ? page === 'schools'
              ? 'All Schools'
              : schoolName
            : page === 'classes' || page === 'create-class'
              ? 'All Classes'
              : current?.name || 'All Classes'}
          <span className="caret">▾</span>
        </button>
        <div className="hover-panel">
          {user.role !== 'admin' && (
            <button className={page === 'classes' ? 'on' : ''} onClick={() => onPage('classes')}>
              All Classes
            </button>
          )}
          {user.role === 'admin' ? (
            <>
              {user.role === 'admin' && (
                <button className={page === 'schools' ? 'on' : ''} onClick={() => onPage('schools')}>
                  All Schools
                </button>
              )}
              {campuses.map((sch) => (
                <button
                  key={sch.id}
                  className={sch.name === schoolName && page !== 'schools' ? 'on' : ''}
                  onClick={() => {
                    if (onSchool) onSchool(sch.id)
                    else {
                      db.setSchool(sch.id)
                      onPage('dashboard')
                    }
                  }}
                >
                  {sch.name}
                </button>
              ))}
            </>
          ) : null}
          {classes.map((c) => (
            <button
              key={c.id}
              className={c.id === classId ? 'on' : ''}
              onClick={() => onClass(c.id)}
            >
              {c.period ? `${c.period} · ` : ''}
              {c.name}
            </button>
          ))}
          {!classes.length && <div className="empty">No classes</div>}
        </div>
      </div>
      <div className="hd-page">
        {page === 'create-class'
          ? createStep === 3
            ? 'Create Class - Scale'
            : createStep === 2
              ? 'Create Class - Apps'
              : 'Create Class - Info'
          : page === 'create-school'
            ? createStep === 3
              ? 'Create School - Confirm'
              : createStep === 2
                ? 'Create School - Periods'
                : 'Create School - Info'
          : page === 'student'
            ? 'Student'
            : labelFor(page)}
      </div>
      <div className="top-spacer" />
      <button className="top-ico" title="Help" onClick={() => onPage('account')}>
        ⓘ
      </button>
      <button className="top-ico" title="Apps" onClick={() => onPage('print')}>
        ▦
      </button>
      <button className="top-ico" title="Messages" onClick={() => onPage('messages')}>
        💬
        {unread > 0 && <span className="badge">{unread}</span>}
      </button>
      <div className="hover-menu pfp-menu">
        <button className="avatar" type="button">
          {initials}
        </button>
        <div className="hover-panel pfp-panel">
          <div className="pfp-name">{user.name}</div>
          <div className="pfp-role">{roleLabel}</div>
          <button onClick={() => onPage('account')}>Manage Account</button>
          <button onClick={() => onPage('messages')}>Messages{unread ? ` (${unread})` : ''}</button>
          <button onClick={() => onPage('account')}>Change Picture</button>
          <button onClick={() => onPage('settings')}>Help</button>
          <div className="pfp-user">{user.email}</div>
          <button onClick={() => db.logout()}>Logout</button>
        </div>
      </div>
    </header>
  )
}

export function homeFor(user: User | Role): Page {
  const role = typeof user === 'string' ? user : user.role
  const platform = typeof user === 'string' ? role === 'admin' : !!user.platform
  if (role === 'admin') return platform ? 'schools' : 'dashboard'
  if (role === 'teacher') return 'classes'
  return 'home'
}
