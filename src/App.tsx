import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { AttendanceCode, Klass } from './types'
import * as db from './store'
import { getState, subscribe } from './store'
import { TestsPage, StudentPlayer, readPlayerHash, exitPlayer } from './Assess'
import { Header, homeFor } from './Header'
import { adminHomeNav, CLASS_APPS, classNav, labelFor, navFor, parentNavFor, studentNavFor, teacherHomeNav, type Page } from './nav'
import { AdminSchoolsPage, AdminStudentsPage, ParentHome, StudentHome, StudentProfile } from './homes'
import { LiveGradebook } from './gradebook'
import { AssignmentManage, AssignmentsTable } from './manage'
import { CreateClassSidebar, CreateClassWizard } from './create-class'
import { CreateSchoolSidebar, CreateSchoolWizard } from './create-school'
import { PrintOverlay, ProgressReportSheets, ReportCardSheets, CommentPrintSheet } from './print'
import { GroupsPage, LessonsPage, TurnInsPage } from './class-work'
import { StandardsPage } from './standards'
import { DiscussionsPage } from './discussions'
import { FilesPage } from './files'
import { Alert, NavIcon } from './icons'

function useStore() {
  const [s, setS] = useState(getState())
  useEffect(() => subscribe(() => setS(getState())), [])
  useEffect(() => {
    db.ensureReleasedMath()
  }, [])
  return s
}

export default function App() {
  const state = useStore()
  const user = state.users.find((u) => u.id === state.sessionUserId)
  const [page, setPage] = useState<Page>('home')
  const [classId, setClassId] = useState('c_write')
  const [studentId, setStudentId] = useState('u_s9')
  const [assignmentId, setAssignmentId] = useState('')
  const [testId, setTestId] = useState('')
  const [createStep, setCreateStep] = useState<1 | 2 | 3>(1)
  const [schoolDraftId, setSchoolDraftId] = useState<string | undefined>(undefined)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [solo, setSolo] = useState(() => readPlayerHash())

  useEffect(() => {
    const onHash = () => setSolo(readPlayerHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!user) return
    setPage(homeFor(user))
    const mine = db.classesForUser(user.id)
    if (mine[0]) setClassId(mine[0].id)
    if (user.role === 'student') setStudentId(user.id)
    if (user.role === 'parent' && user.childIds?.[0]) setStudentId(user.childIds[0])
  }, [user?.id])

  if (!user) {
    const onSubmit = (e: FormEvent) => {
      e.preventDefault()
      setErr(db.login(email, password) ? '' : 'Invalid username or password.')
    }
    return (
      <div className="login-wrap">
        <div className="login-bg" aria-hidden="true" />
        <form className="login-box" onSubmit={onSubmit}>
          <div className="login-head">
            <div className="login-brand">
              <img src="/opengrade-mark.svg" alt="" width={36} height={36} />
              <span>opengrade</span>
            </div>
            <span className="login-lang" title="Language">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M4 5h9v14H4V5zm11 2h5v12h-5V7zM6.2 8.2h4.6L9.5 11.4c.7.1 1.4.4 1.9.8l.7-1.7H13l-2.2 5.3c-.5 1.2-1.4 1.8-2.6 1.8-1.5 0-2.4-.9-2.4-2.2 0-1.5 1-2.4 2.5-2.4.4 0 .8.1 1.1.2L8.2 8.2zm1.7 5.2c-.6 0-1 .4-1 1s.4.9 1 .9.9-.3 1.2-.9c-.4-.6-.8-1-1.2-1zM16.2 9.2h2.6v1.1h-1.9L18.2 16h-1.3l-1.3-5.7h.6z"
                />
              </svg>
            </span>
          </div>
          <h1>Log in to Opengrade</h1>
          {err && <div className="login-err">{err}</div>}
          <input
            className="user"
            placeholder="Username"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="login-btn" type="submit">
            LOG IN
          </button>
          <div className="foot">
            <a href="#help">Help</a>
            {' · '}
            <a href="#lost">Lost Password</a>
            {' · '}
            <a href="#contact">Contact</a>
            <div className="login-copy">© 2016–2026 Denim Technologies LLC</div>
          </div>
        </form>
      </div>
    )
  }

  if (solo) {
    return (
      <div className="player-alone">
        <StudentPlayer testId={solo.testId} reviewStudentId={solo.review} onExit={exitPlayer} />
      </div>
    )
  }

  const school = state.schools.find((s) => s.id === state.activeSchoolId) || {
    id: '',
    name: 'No school yet',
    settings: db.defaultSchoolSettings(),
  }
  const myClasses = db.classesForUser(user.id)
  const klass = myClasses.find((c) => c.id === classId) || myClasses[0]
  const admin = user.role === 'admin'
  const canEdit = user.role === 'admin' || user.role === 'teacher'
  const teacherHome = user.role === 'teacher' && ['classes', 'multiclass', 'account', 'messages', 'print', 'standards'].includes(page)
  const adminHome = user.role === 'admin' && (page === 'schools' || page === 'create-school')
  const creating = page === 'create-class' || page === 'create-school'
  const classPages = !teacherHome && !adminHome && !creating
  const nav = adminHome
    ? adminHomeNav
    : teacherHome
      ? teacherHomeNav
      : user.role === 'teacher' && classPages
        ? classNav(klass?.apps)
        : user.role === 'student'
          ? studentNavFor(klass?.apps)
          : user.role === 'parent'
            ? parentNavFor(klass?.apps)
            : navFor(user.role)
  const viewedStudent =
    user.role === 'student' ? user.id : studentId

  const goClass = (id: string, next: Page = user.role === 'student' || user.role === 'parent' ? 'student' : 'gradebook') => {
    setClassId(id)
    setPage(next)
    setTestId('')
    setAssignmentId('')
    setCreateStep(1)
  }

  const goSchool = (id: string) => {
    db.setSchool(id)
    setTestId('')
    setAssignmentId('')
    setCreateStep(1)
    setPage('dashboard')
    const mine = db.classesForUser(user.id)
    const first = mine.find((c) => c.schoolId === id) || mine[0]
    if (first) setClassId(first.id)
  }

  const openStudent = (id: string, nextClass?: string) => {
    setStudentId(id)
    if (nextClass) setClassId(nextClass)
    setPage('student')
  }

  return (
    <div className="app">
      <Header
        user={user}
        schoolName={school.name}
        classes={myClasses}
        classId={klass?.id || classId}
        page={page}
        unread={db.unreadFor(user.id)}
        createStep={createStep}
        onPage={setPage}
        onClass={(id) =>
          goClass(
            id,
            user.role === 'student' || user.role === 'parent'
              ? 'student'
              : page === 'classes' || page === 'home'
                ? 'gradebook'
                : page,
          )
        }
        onSchool={goSchool}
      />
      {!creating && (
      <div className={`subbar ${admin ? '' : 'light'}`}>
        {admin
          ? page === 'schools'
            ? 'SCHOOLS'
            : `Schools > ${school.name} > ${labelFor(page)}`
          : page === 'classes'
            ? `${school.name.toUpperCase()} / ALL CLASSES`
            : `${school.name.toUpperCase()} / CLASSES / ${klass?.name.toUpperCase() || ''} / ${labelFor(page).toUpperCase()}`}
      </div>
      )}
      <div className="body">
        <aside className={`sidebar ${creating ? 'create-aside' : ''}`}>
          {creating ? (
            page === 'create-school' ? (
              <CreateSchoolSidebar step={createStep} onStep={setCreateStep} />
            ) : (
              <CreateClassSidebar step={createStep} onStep={setCreateStep} />
            )
          ) : (
            <>
          {admin && !adminHome && (
            <>
              <div className="crest">⚜</div>
              <div className="side-role">{school.name}</div>
            </>
          )}
          {teacherHome && (
            <>
              <div className="crest photo">{user.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</div>
              <div className="side-role">{user.name}</div>
            </>
          )}
          {nav.map((item) => (
            <button
              key={item.page + item.label}
              className={`nav-item ${page === item.page ? 'active' : ''}`}
              onClick={() => setPage(item.page)}
            >
              <span className="ico">
                <NavIcon name={item.ico} />
              </span>
              {item.label}
              {item.label === 'Seating+' && <span className="beta">Beta</span>}
            </button>
          ))}
          {teacherHome && (
            <div className="side-foot">
              <a href="#train">Teacher Training</a>
              <a href="#site">{school.name} Website</a>
            </div>
          )}
            </>
          )}
        </aside>
        <main className="main" key={`${state.activeSchoolId}-${classId}`}>
          <div className="card">
          {page === 'home' && user.role === 'student' && (
            <StudentHome studentId={user.id} onOpenClass={(id) => goClass(id, 'student')} />
          )}
          {page === 'home' && user.role === 'parent' && (
            <ParentHome parentId={user.id} onOpenStudent={(id) => openStudent(id)} />
          )}
          {page === 'dashboard' && (
            <DashboardPage
              onGo={(p) => {
                if (p === 'create-school') {
                  setSchoolDraftId(undefined)
                  setCreateStep(1)
                }
                setPage(p)
              }}
            />
          )}
          {page === 'schools' && (
            <AdminSchoolsPage
              onOpen={goSchool}
              onCreate={() => {
                setSchoolDraftId(undefined)
                setCreateStep(1)
                setPage('create-school')
              }}
              onEdit={(id) => {
                setSchoolDraftId(id)
                setCreateStep(1)
                setPage('create-school')
              }}
            />
          )}
          {page === 'create-school' && (
            <CreateSchoolWizard
              step={createStep}
              onStep={setCreateStep}
              schoolId={schoolDraftId}
              onCancel={() => setPage('schools')}
              onSaved={(id) => {
                db.setSchool(id)
                setPage('dashboard')
              }}
            />
          )}
          {page === 'classes' && (
            <ClassesPage
              goClass={goClass}
              onCreate={() => {
                setCreateStep(1)
                setPage('create-class')
              }}
            />
          )}
          {page === 'create-class' && (
            <CreateClassWizard
              step={createStep}
              onStep={setCreateStep}
              onCancel={() => setPage('classes')}
              onCreated={(id) => goClass(id, 'gradebook')}
            />
          )}
          {page === 'gradebook' && klass && user.role !== 'student' && user.role !== 'parent' && (
            <LiveGradebook
              klass={klass}
              onOpenStudent={(id) => openStudent(id, klass.id)}
              onOpenAssignment={(id) => {
                setAssignmentId(id)
                setPage('assignment')
              }}
            />
          )}
          {page === 'gradebook' && klass && (user.role === 'student' || user.role === 'parent') && (
            <StudentProfile klass={klass} studentId={viewedStudent} editable={false} />
          )}
          {page === 'student' && klass && (
            <StudentProfile klass={klass} studentId={viewedStudent} editable={canEdit} />
          )}
          {page === 'attendance' && klass && <AttendancePage klass={klass} />}
          {page === 'assignments' && klass && (
            <AssignmentsTable
              klass={klass}
              onOpen={(id) => {
                setAssignmentId(id)
                setPage('assignment')
              }}
            />
          )}
          {page === 'assignment' && assignmentId && (
            <AssignmentManage assignmentId={assignmentId} onBack={() => setPage('assignments')} />
          )}
          {page === 'tests' && klass && (
            <TestsPage
              klass={klass}
              onOpen={(id) => {
                setTestId(id)
                setPage('test')
              }}
              onBack={() => setPage('tests')}
            />
          )}
          {page === 'test' && klass && (
            <TestsPage
              klass={klass}
              testId={testId}
              onOpen={(id) => setTestId(id)}
              onBack={() => {
                setTestId('')
                setPage('tests')
              }}
            />
          )}
          {page === 'turnins' && klass && <TurnInsPage klass={klass} userId={user.id} role={user.role} />}
          {page === 'lessons' && klass && <LessonsPage klass={klass} />}
          {page === 'roster' && admin && (
            <AdminStudentsPage onOpenStudent={(id, cid) => openStudent(id, cid)} />
          )}
          {page === 'roster' && !admin && klass && (
            <RosterPage
              klass={klass}
              onOpenStudent={(id) => openStudent(id, klass.id)}
              onGoGroups={() => setPage('groups')}
            />
          )}
          {page === 'groups' && klass && <GroupsPage klass={klass} />}
          {page === 'files' && <FilesPage klass={klass} />}
          {page === 'reports' && klass && <ReportsPage klass={klass} />}
          {page === 'calendar' && <CalendarPage />}
          {page === 'multiclass' && <MulticlassPage />}
          {page === 'admins' && <AdminsPage />}
          {page === 'teachers' && <TeachersPage />}
          {page === 'print' && <PrintReportsPage />}
          {page === 'messages' && <MessagesPage />}
          {page === 'account' && <AccountPage />}
          {page === 'periods' && <PeriodsPage />}
          {page === 'settings' && <SettingsPage klass={klass} />}
          {page === 'standards' && <StandardsPage />}
          {page === 'comments' && klass && <CommentsPage klass={klass} />}
          {page === 'discussions' && klass && <DiscussionsPage klass={klass} />}
          {page === 'behavior' && <BehaviorPage />}
          {page === 'seating' && klass && <SeatingPage klass={klass} />}
          {page === 'submit' && klass && canEdit && <SubmitGradesPage klass={klass} />}
          </div>
        </main>
      </div>
    </div>
  )
}

function PeriodDrop() {
  const s = useStore()
  const periods = db.periodsForSchool(s.activeSchoolId)
  const current = periods.some((p) => p.id === s.activePeriodId) ? s.activePeriodId : periods[0]?.id
  return (
    <div className="period-drop">
      <select value={current || ''} onChange={(e) => db.setPeriod(e.target.value)}>
        {periods.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
          </option>
        ))}
      </select>
      <span className="arrow">▾</span>
    </div>
  )
}

function schoolOrNone(s: ReturnType<typeof getState>) {
  return (
    s.schools.find((x) => x.id === s.activeSchoolId) || {
      id: '',
      name: 'No school yet',
      settings: db.defaultSchoolSettings(),
    }
  )
}

function ClassesPage({ goClass, onCreate }: { goClass: (id: string) => void; onCreate: () => void }) {
  const s = useStore()
  const user = s.users.find((u) => u.id === s.sessionUserId)!
  const school = schoolOrNone(s)
  const policy = db.schoolSettings(school.id)
  const admin = user.role === 'admin'
  const canCreate = admin || policy.teachersCanCreateClasses
  const canManage = admin || policy.teachersCanManageClasses
  const canArchive = admin || policy.teachersCanArchiveClasses
  const [showArchived, setShowArchived] = useState(false)
  const [manageId, setManageId] = useState<string | null>(null)
  const [menuId, setMenuId] = useState<string | null>(null)
  const teachers = s.users.filter((u) => u.role === 'teacher' && u.schoolId === school.id)
  const list = s.classes.filter((c) => {
    if (c.schoolId !== school.id || c.trash || c.archived !== showArchived) return false
    if (user.role === 'teacher') return c.teacherId === user.id
    return true
  })
  const editing = s.classes.find((c) => c.id === manageId)

  return (
    <>
      <div className="kicker">{school.name.toUpperCase()} / ALL CLASSES</div>
      <div className="page-head">
        <div>
          <h1>{admin ? `${school.name} Classes` : 'Your Active Classes'}</h1>
          <div className="toolbar" style={{ marginTop: 10 }}>
            <button className="btn outline">All Subjects</button>
            {canCreate && (
              <button className="btn outline" onClick={onCreate}>
                + Create New Class
              </button>
            )}
            {admin && <button className="btn outline">Upload Class Rosters</button>}
          </div>
        </div>
        <div className="right-tools">
          <PeriodDrop />
          <div className="mini-links">
            <button className="linkish" onClick={() => setShowArchived((v) => !v)}>
              {showArchived ? 'view active classes' : 'view archived classes'}
            </button>
          </div>
        </div>
      </div>
      {!canCreate && user.role === 'teacher' && (
        <Alert kind="warn">Your school administrator has turned off creating new classes.</Alert>
      )}
      {!canManage && user.role === 'teacher' && (
        <Alert kind="warn">Class management is locked by school settings. You can still open a class to teach.</Alert>
      )}
      {editing && canManage && (
        <div className="panel">
          <strong>Manage {editing.name}</strong>
          <div className="form-row">
            <label>Class name</label>
            <input value={editing.name} onChange={(e) => db.updateClass(editing.id, { name: e.target.value })} />
          </div>
          <div className="form-row">
            <label>Period</label>
            <input value={editing.period} onChange={(e) => db.updateClass(editing.id, { period: e.target.value })} />
          </div>
          <div className="form-row">
            <label>Subject</label>
            <input value={editing.subject} onChange={(e) => db.updateClass(editing.id, { subject: e.target.value })} />
          </div>
          {admin && (
            <div className="form-row">
              <label>Teacher</label>
              <select value={editing.teacherId} onChange={(e) => db.assignTeacher(editing.id, e.target.value)}>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="toolbar">
            <button className="btn" onClick={() => goClass(editing.id)}>
              Open Gradebook
            </button>
            {canArchive && (
              <button className="btn ghost" onClick={() => { db.archiveClass(editing.id, !editing.archived); setManageId(null) }}>
                {editing.archived ? 'Restore' : 'Archive'}
              </button>
            )}
            <button
              className="btn danger"
              onClick={() => {
                db.trashClass(editing.id, true)
                setManageId(null)
              }}
            >
              Delete class
            </button>
            <button className="btn ghost" onClick={() => setManageId(null)}>
              Done
            </button>
          </div>
        </div>
      )}
      <table className="data">
        <thead>
          <tr>
            <th>Period</th>
            <th>Class</th>
            {admin && <th>Instructor</th>}
            <th className="num" title="Students">👥</th>
            <th className="num" title="Alerts">⚠</th>
            <th className="num" title="Reports">📊</th>
            <th className="num" title="Files">📄</th>
            <th className="num" title="Assignments">✎</th>
            <th className="num" />
          </tr>
        </thead>
        <tbody>
          {list.map((c) => {
            const n = s.enrollments.filter((e) => e.classId === c.id).length
            const asg = s.assignments.filter((a) => a.classId === c.id).length
            return (
              <tr key={c.id}>
                <td>{c.period}</td>
                <td>
                  <a
                    href="#gradebook"
                    onClick={(e) => {
                      e.preventDefault()
                      goClass(c.id)
                    }}
                  >
                    {c.name}
                  </a>
                </td>
                {admin && <td>{s.users.find((u) => u.id === c.teacherId)?.name}</td>}
                <td className="num">{n || '-'}</td>
                <td className="num">{c.alerts || '-'}</td>
                <td className="num">-</td>
                <td className="num">-</td>
                <td className="num">{asg || '-'}</td>
                <td className="num" style={{ position: 'relative' }}>
                  <button
                    className="gear"
                    title={canManage ? 'Manage class' : 'Open class'}
                    onClick={() => setMenuId(menuId === c.id ? null : c.id)}
                  >
                    ⚙
                  </button>
                  {menuId === c.id && (
                    <div className="menu">
                      <button
                        onClick={() => {
                          setMenuId(null)
                          goClass(c.id)
                        }}
                      >
                        Open Gradebook
                      </button>
                      {canManage && (
                        <button
                          onClick={() => {
                            setMenuId(null)
                            setManageId(c.id)
                          }}
                        >
                          Manage Class
                        </button>
                      )}
                      {canArchive && (
                        <button
                          onClick={() => {
                            db.archiveClass(c.id, !c.archived)
                            setMenuId(null)
                          }}
                        >
                          {c.archived ? 'Restore' : 'Archive'}
                        </button>
                      )}
                      {canManage && (
                        <button
                          onClick={() => {
                            db.trashClass(c.id, true)
                            setMenuId(null)
                          }}
                        >
                          Delete class
                        </button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
          {!list.length && (
            <tr>
              <td colSpan={admin ? 9 : 8}>No classes yet.{canCreate ? ' Create one to get started.' : ''}</td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  )
}

function classStudents(classId: string) {
  const s = getState()
  const ids = s.enrollments.filter((e) => e.classId === classId).map((e) => e.studentId)
  return s.students.filter((st) => ids.includes(st.id))
}

function AttendancePage({ klass }: { klass: Klass }) {
  const s = useStore()
  const user = s.users.find((u) => u.id === s.sessionUserId)
  const canEdit = user?.role === 'admin' || user?.role === 'teacher'
  const students = classStudents(klass.id)
  const [tab, setTab] = useState<'day' | 'month' | 'all'>('day')
  const [printOpen, setPrintOpen] = useState(false)
  const dates = useMemo(() => {
    const set = new Set(s.attendance.filter((a) => a.classId === klass.id).map((a) => a.date))
    if (!set.size) set.add(new Date().toISOString().slice(0, 10))
    return [...set].sort()
  }, [s.attendance, klass.id])
  const [day, setDay] = useState(dates[dates.length - 1] || new Date().toISOString().slice(0, 10))
  const shownDates = tab === 'all' ? dates : tab === 'month' ? dates.filter((d) => d.slice(0, 7) === day.slice(0, 7)) : [day]
  const codes: AttendanceCode[] = ['P', 'A', 'T', 'E']

  return (
    <>
      <div className="kicker">
        {s.schools.find((x) => x.id === klass.schoolId)?.name.toUpperCase()} / CLASSES / {klass.name.toUpperCase()} / ATTENDANCE
      </div>
      <div className="page-head">
        <h1>{klass.name} Attendance</h1>
        <PeriodDrop />
      </div>
      <div className="att-tabs">
        <button className={tab === 'day' ? 'on' : ''} onClick={() => setTab('day')}>
          Day
        </button>
        <button className={tab === 'month' ? 'on' : ''} onClick={() => setTab('month')}>
          Month
        </button>
        <button className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>
          All Time
        </button>
      </div>
      <div className="toolbar">
        <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        {canEdit && (
        <button className="btn ghost" onClick={() => db.markAllPresent(klass.id, day)}>
          Mark all present
        </button>
        )}
        {canEdit && <button className="btn green">Saved as you click</button>}
        <div style={{ position: 'relative' }}>
          <button className="btn" onClick={() => setPrintOpen((v) => !v)}>
            Print
          </button>
          {printOpen && (
            <div className="menu">
              <button onClick={() => window.print()}>Print Daily Attendance Report</button>
              <button onClick={() => window.print()}>Print Monthly Attendance Report</button>
              <button onClick={() => window.print()}>Print All time Attendance Report</button>
            </div>
          )}
        </div>
      </div>
      <table className="data">
        <thead>
          <tr>
            <th>Student</th>
            <th className="th-g">P</th>
            <th style={{ background: '#d9534f', color: '#fff' }}>A</th>
            <th style={{ background: '#f0ad4e', color: '#fff' }}>T</th>
            <th style={{ background: '#4aa9d9', color: '#fff' }}>E</th>
          </tr>
        </thead>
        <tbody>
          {(shownDates.length ? shownDates : [day]).flatMap((d) =>
            students.map((st) => {
              const row = s.attendance.find((a) => a.classId === klass.id && a.studentId === st.id && a.date === d)
              const code = row?.code ?? 'P'
              return (
                <tr key={`${st.id}-${d}`}>
                  <td>
                    <a href="#s">{st.name}</a>
                    {tab !== 'day' && <div className="muted">{d}</div>}
                  </td>
                  {codes.map((c) => (
                    <td key={c} className="num">
                      <button
                        className={`pill-t ${c.toLowerCase()} ${code === c ? 'on' : ''}`}
                        onClick={() => {
                          if (!canEdit) return
                          db.setAttendance(klass.id, st.id, d, c)
                        }}
                      >
                        {c}
                      </button>
                    </td>
                  ))}
                </tr>
              )
            }),
          )}
        </tbody>
      </table>
    </>
  )
}

function RosterPage({
  klass,
  onOpenStudent,
  onGoGroups,
}: {
  klass: Klass
  onOpenStudent: (id: string) => void
  onGoGroups?: () => void
}) {
  const s = useStore()
  const students = classStudents(klass.id)
  const others = s.students.filter((st) => st.schoolId === klass.schoolId && !students.some((x) => x.id === st.id))
  const [name, setName] = useState('')
  const [editId, setEditId] = useState<string | null>(null)
  const editing = students.find((st) => st.id === editId)
  return (
    <>
      <div className="kicker">
        {s.schools.find((x) => x.id === klass.schoolId)?.name.toUpperCase()} / CLASSES / {klass.name.toUpperCase()} / STUDENTS
      </div>
      <div className="page-head">
        <h1>{klass.name} Students</h1>
        <div className="toolbar">
          <button className="btn ghost" onClick={() => setEditId(students[0]?.id || null)}>
            + Edit Roster
          </button>
          <button className="btn ghost" onClick={() => onGoGroups?.()}>
            Add Groups
          </button>
        </div>
      </div>
      {editing && (
        <div className="panel">
          <strong>Manage {editing.name}</strong>
          <div className="form-row">
            <label>Name</label>
            <input value={editing.name} onChange={(e) => db.updateStudent(editing.id, { name: e.target.value })} />
          </div>
          <div className="form-row">
            <label>Email</label>
            <input value={editing.email} onChange={(e) => db.updateStudent(editing.id, { email: e.target.value })} />
          </div>
          <div className="form-row">
            <label>Student ID</label>
            <input value={editing.studentCode} onChange={(e) => db.updateStudent(editing.id, { studentCode: e.target.value })} />
          </div>
          <div className="toolbar">
            <button className="btn" onClick={() => onOpenStudent(editing.id)}>
              Open grades
            </button>
            <button className="btn ghost" onClick={() => { db.unenrollStudent(klass.id, editing.id); setEditId(null) }}>
              Remove from class
            </button>
            <button className="btn danger" onClick={() => { db.deleteStudent(editing.id); setEditId(null) }}>
              Delete student
            </button>
            <button className="btn ghost" onClick={() => setEditId(null)}>
              Done
            </button>
          </div>
        </div>
      )}
      <div className="panel">
        <div className="form-row">
          <label>Add a new student</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
        </div>
        <button
          className="btn"
          onClick={() => {
            if (!name.trim()) return
            db.addStudent(name, db.studentEmailFor(name, klass.schoolId), klass.id)
            setName('')
          }}
        >
          Add Student to Class
        </button>
      </div>
      <div className="panel">
        <label>Upload Student Roster CSV</label>
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            const reader = new FileReader()
            reader.onload = () => db.importRosterCsv(klass.id, String(reader.result || ''))
            reader.readAsText(file)
            e.target.value = ''
          }}
        />
        <div className="hint-inline">Choose a CSV file with Name,Email columns.</div>
      </div>
      {others.length > 0 && (
        <div className="panel">
          <label>Add students from another grading period / no grading period</label>
          <select
            onChange={(e) => {
              if (e.target.value) db.enrollStudent(klass.id, e.target.value)
            }}
            defaultValue=""
          >
            <option value="">Select student…</option>
            {others.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <table className="data">
        <thead>
          <tr>
            <th>Name</th>
            <th>ID</th>
            <th>Email</th>
            <th>Flyer</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {students.map((st) => (
            <tr key={st.id}>
              <td>
                <a
                  href="#s"
                  onClick={(e) => {
                    e.preventDefault()
                    onOpenStudent(st.id)
                  }}
                >
                  {st.name}
                </a>
              </td>
              <td>{st.studentCode}</td>
              <td>{st.email}</td>
              <td>
                <button
                  className="btn ghost"
                  onClick={() => {
                    const blob = new Blob(
                      [`Opengrade Pro access\n${st.name}\nCode: ${st.studentCode}\nLogin: ${st.email} / demo\n`],
                      { type: 'text/plain' },
                    )
                    const a = document.createElement('a')
                    a.href = URL.createObjectURL(blob)
                    a.download = `${st.studentCode}-flyer.txt`
                    a.click()
                  }}
                >
                  Print flyer
                </button>
              </td>
              <td>
                <button className="gear" onClick={() => setEditId(st.id)}>
                  ⚙
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}


function ReportsPage({ klass }: { klass: Klass }) {
  const s = useStore()
  const students = classStudents(klass.id)
  const [sheet, setSheet] = useState<'progress' | 'detail' | 'cards' | null>(null)
  const ids = students.map((st) => st.id)
  const exportTeachers = () => {
    const rows = ['Teacher ID,Name,Email', ...s.users.filter((u) => u.role === 'teacher').map((u) => `${u.id},${u.name},${u.email}`)]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' }))
    a.download = 'teacher-ids.csv'
    a.click()
  }
  return (
    <>
      <div className="page-head">
        <h1>Reporting</h1>
        <div className="toolbar">
          <button className="btn" onClick={() => setSheet('cards')}>
            Print Report Cards
          </button>
          <button className="btn" onClick={() => setSheet('progress')}>
            Print Progress Reports
          </button>
          <button className="btn ghost" onClick={() => setSheet('detail')}>
            Progress with details
          </button>
          <button className="btn ghost" onClick={exportTeachers}>
            Export Teacher IDs
          </button>
        </div>
      </div>
      <table className="data">
        <thead>
          <tr>
            <th>Student</th>
            <th>Average</th>
            <th>Letter</th>
            <th>Missing</th>
          </tr>
        </thead>
        <tbody>
          {students.map((st) => {
            const avg = db.studentAverage(klass.id, st.id)
            const missing = s.assignments.filter(
              (a) =>
                a.classId === klass.id &&
                s.scores.find((x) => x.assignmentId === a.id && x.studentId === st.id)?.points == null,
            ).length
            return (
              <tr key={st.id}>
                <td>{st.name}</td>
                <td>{avg == null ? '—' : `${avg}%`}</td>
                <td>{avg == null ? '—' : db.letterFor(avg)}</td>
                <td>{missing}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {sheet && (
        <PrintOverlay title="Class reports" onClose={() => setSheet(null)}>
          {sheet === 'cards' ? (
            <ReportCardSheets studentIds={ids} />
          ) : (
            <ProgressReportSheets studentIds={ids} classId={klass.id} detailed={sheet === 'detail'} />
          )}
        </PrintOverlay>
      )}
    </>
  )
}


function CalendarPage() {
  const s = useStore()
  const user = s.users.find((u) => u.id === s.sessionUserId)!
  const mine = db.classesForUser(user.id)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [classId, setClassId] = useState(mine[0]?.id || '')
  const [editId, setEditId] = useState<string | null>(null)
  const canEdit = user.role === 'admin' || user.role === 'teacher'
  const asgRows = s.assignments
    .filter((a) => mine.some((c) => c.id === a.classId))
    .map((a) => ({ id: a.id, date: a.date, title: a.name, classId: a.classId, kind: 'assignment' as const }))
  const evRows = s.events
    .filter((e) => mine.some((c) => c.id === e.classId))
    .map((e) => ({ id: e.id, date: e.date, title: e.title, classId: e.classId, kind: 'event' as const }))
  const rows = [...asgRows, ...evRows].sort((a, b) => a.date.localeCompare(b.date))
  const editing = s.events.find((e) => e.id === editId)
  return (
    <>
      <div className="page-head">
        <h1>Calendar</h1>
      </div>
      {canEdit && (
        <div className="panel">
          <strong>{editing ? 'Edit event' : 'Add event'}</strong>
          <div className="form-row">
            <label>Title</label>
            <input
              value={editing ? editing.title : title}
              onChange={(e) => (editing ? db.updateEvent(editing.id, { title: e.target.value }) : setTitle(e.target.value))}
            />
          </div>
          <div className="form-row">
            <label>Date</label>
            <input
              type="date"
              value={editing ? editing.date : date}
              onChange={(e) => (editing ? db.updateEvent(editing.id, { date: e.target.value }) : setDate(e.target.value))}
            />
          </div>
          <div className="form-row">
            <label>Class</label>
            <select
              value={editing ? editing.classId : classId}
              onChange={(e) => (editing ? db.updateEvent(editing.id, { classId: e.target.value }) : setClassId(e.target.value))}
            >
              {mine.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          {editing ? (
            <div className="toolbar">
              <button className="btn" onClick={() => setEditId(null)}>
                Done
              </button>
              <button
                className="btn danger"
                onClick={() => {
                  db.deleteEvent(editing.id)
                  setEditId(null)
                }}
              >
                Delete
              </button>
            </div>
          ) : (
            <button
              className="btn"
              onClick={() => {
                if (!title.trim() || !classId) return
                db.addEvent(classId, title, date)
                setTitle('')
              }}
            >
              Add Event
            </button>
          )}
        </div>
      )}
      <table className="data">
        <thead>
          <tr>
            <th>Date</th>
            <th>Item</th>
            <th>Class</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.kind}-${r.id}`}>
              <td>{r.date}</td>
              <td>
                {r.title} <span className="muted">{r.kind === 'assignment' ? 'assignment' : 'event'}</span>
              </td>
              <td>{s.classes.find((c) => c.id === r.classId)?.name}</td>
              <td>
                {canEdit && r.kind === 'event' && (
                  <button className="gear" onClick={() => setEditId(r.id)}>
                    ⚙
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function MulticlassPage() {
  const s = useStore()
  const active = s.classes.filter((c) => c.schoolId === s.activeSchoolId && !c.archived)
  return (
    <>
      <h1>View Active Classes and Grades</h1>
      <table className="data">
        <thead>
          <tr>
            <th>Class</th>
            <th>Students</th>
            <th>Assignments</th>
          </tr>
        </thead>
        <tbody>
          {active.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td>
              <td>{s.enrollments.filter((e) => e.classId === c.id).length}</td>
              <td>{s.assignments.filter((a) => a.classId === c.id).length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function AdminsPage() {
  const s = useStore()
  const me = s.users.find((u) => u.id === s.sessionUserId)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const mine = new Set(db.schoolsForUser(me?.id).map((sch) => sch.id))
  const rows = s.users.filter((u) => {
    if (u.role !== 'admin') return false
    if (me?.platform) return true
    const ids = [u.schoolId, ...(u.schoolIds || [])]
    return ids.some((id) => mine.has(id))
  })
  return (
    <>
      <div className="page-head">
        <h1>Administrators</h1>
      </div>
      <div className="panel">
        <div className="form-row">
          <label>Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="form-row">
          <label>Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <button
          className="btn"
          onClick={() => {
            if (!name.trim()) return
            db.addAdmin(name, email)
            setName('')
            setEmail('')
          }}
        >
          Create a New Administrator
        </button>
      </div>
      <table className="data">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id}>
              <td>
                <input value={a.name} onChange={(e) => db.updateUser(a.id, { name: e.target.value })} />
              </td>
              <td>
                <input value={a.email} onChange={(e) => db.updateUser(a.id, { email: e.target.value })} />
              </td>
              <td>
                {me?.id !== a.id && (
                  <button className="btn danger" onClick={() => db.dropAdmin(a.id)}>
                    Drop
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function MessagesPage() {
  const s = useStore()
  const [to, setTo] = useState(s.admins[0]?.id || '')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  return (
    <>
      <h1>Messages</h1>
      <div className="panel">
        <div className="form-row">
          <label>To</label>
          <select value={to} onChange={(e) => setTo(e.target.value)}>
            {s.users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>
        </div>
        <div className="form-row">
          <label>Subject</label>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} />
        </div>
        <div className="form-row">
          <label>Message</label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} />
        </div>
        <button
          className="btn"
          onClick={() => {
            db.addMessage(to, subject, body)
            setSubject('')
            setBody('')
          }}
        >
          Send
        </button>
      </div>
      <table className="data">
        <thead>
          <tr>
            <th>From</th>
            <th>Subject</th>
            <th>When</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {s.messages
            .filter((m) => m.toId === s.sessionUserId || m.fromId === s.sessionUserId)
            .map((m) => (
            <tr key={m.id}>
              <td>{s.users.find((u) => u.id === m.fromId)?.name}</td>
              <td>
                {m.subject}
                <div style={{ color: '#666' }}>{m.body}</div>
              </td>
              <td>{m.at.replace('T', ' ').slice(0, 16)}</td>
              <td>
                <button className="btn danger" onClick={() => db.deleteMessage(m.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function AccountPage() {
  const s = useStore()
  const user = s.users.find((u) => u.id === s.sessionUserId)!
  return (
    <>
      <h1>Edit Account Information</h1>
      <div className="panel">
        <div className="form-row">
          <label>Name</label>
          <input value={user.name} onChange={(e) => db.updateUser(user.id, { name: e.target.value })} />
        </div>
        <div className="form-row">
          <label>Email</label>
          <input value={user.email} onChange={(e) => db.updateUser(user.id, { email: e.target.value })} />
        </div>
        <div className="form-row">
          <label>Password</label>
          <input
            type="password"
            value={user.password}
            onChange={(e) => db.updateUser(user.id, { password: e.target.value })}
          />
        </div>
        <p>
          <b>Role:</b> {user.role}
        </p>
        {user.role === 'admin' && (
          <p>
            <b>Schools:</b>{' '}
            {db.schoolsForUser(user.id).map((sch) => sch.name).join(', ') || 'None yet — create a school to get started.'}
          </p>
        )}
        {user.role === 'admin' && db.schoolsForUser(user.id).length > 1 && (
          <div className="form-row">
            <label>Active school</label>
            <select value={s.activeSchoolId} onChange={(e) => db.setSchool(e.target.value)}>
              {db.schoolsForUser(user.id).map((sch) => (
                <option key={sch.id} value={sch.id}>
                  {sch.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <button className="btn ghost" onClick={() => db.resetDemo()}>
          Reset demo data
        </button>
      </div>
    </>
  )
}

function PeriodsPage() {
  const s = useStore()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('New marking period')
  const [kind, setKind] = useState<'regular' | 'averaged'>('regular')
  const school = schoolOrNone(s)
  return (
    <>
      <div className="page-head">
        <h1>{school.name} Marking Periods</h1>
        <PeriodDrop />
      </div>
      <Alert kind="warn">
        You are looking at marking periods in the 2025-2026 school year, grading period 1. Select a marking period
        within another grading period to see those marking periods.
      </Alert>
      <div className="toolbar">
        <button className="btn ghost" onClick={() => setOpen(true)}>
          + Create Marking Period
        </button>
        <button className="btn ghost" onClick={() => db.addMarkingPeriod('Semester Average', 'averaged')}>
          + Create Averaged Marking Period
        </button>
      </div>
      <table className="data">
        <thead>
          <tr>
            <th className="th-b">Marking Period</th>
            <th className="th-b">Type</th>
            <th className="th-g">Start</th>
            <th className="th-b">End</th>
            <th className="th-b">Gradebk</th>
            <th className="th-b">Students</th>
            <th className="th-b">Reports</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {s.periods.filter((p) => p.schoolId === school.id).map((p) => (
            <tr key={p.id}>
              <td>
                <input value={p.name} onChange={(e) => db.updatePeriod(p.id, { name: e.target.value })} />
              </td>
              <td>{p.kind === 'averaged' ? 'Cumulative' : 'Standard'}</td>
              <td>
                <input type="date" value={p.start} onChange={(e) => db.updatePeriod(p.id, { start: e.target.value })} />
              </td>
              <td>
                <input type="date" value={p.end} onChange={(e) => db.updatePeriod(p.id, { end: e.target.value })} />
              </td>
              <td>✓</td>
              <td>✓</td>
              <td>✓</td>
              <td>
                <button className="btn danger" onClick={() => db.deleteMarkingPeriod(p.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {open && (
        <div className="modal-back" onClick={() => setOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-h blue">
              New Marking Period
              <button className="linkish" style={{ color: '#fff' }} onClick={() => setOpen(false)}>
                ×
              </button>
            </div>
            <div className="form-row">
              <label>Type</label>
              <select value={kind} onChange={(e) => setKind(e.target.value as 'regular' | 'averaged')}>
                <option value="regular">Standard</option>
                <option value="averaged">Cumulative</option>
              </select>
            </div>
            <div className="form-row">
              <label>Title</label>
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="form-row">
              <label>Short title</label>
              <input defaultValue="New" /> <span className="hint-inline">For use on views and reports with thin columns.</span>
            </div>
            <label>
              <input type="checkbox" defaultChecked /> View in Gradebook?
            </label>
            <br />
            <label>
              <input type="checkbox" defaultChecked /> Show Students?
            </label>
            <br />
            <label>
              <input type="checkbox" defaultChecked /> View in Reports?
            </label>
            <div style={{ marginTop: 12 }}>
              <button
                className="btn green"
                onClick={() => {
                  db.addMarkingPeriod(name, kind)
                  setOpen(false)
                }}
              >
                Create Marking Period
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function SettingsPage({ klass }: { klass?: Klass }) {
  const s = useStore()
  const user = s.users.find((u) => u.id === s.sessionUserId)!
  const school = schoolOrNone(s)
  const policy = db.schoolSettings(school.id)
  const apps = (klass?.apps === undefined ? CLASS_APPS.map((a) => a.id) : klass.apps).filter((id) =>
    CLASS_APPS.some((a) => a.id === id),
  )
  return (
    <>
      <h1>{user.role === 'admin' ? `${school.name} Settings` : 'Settings'}</h1>
      {user.role === 'admin' && (
        <div className="panel">
          <strong>Teacher class permissions</strong>
          <p>These apply to every teacher at {school.name}.</p>
          <label>
            <input
              type="checkbox"
              checked={policy.teachersCanCreateClasses}
              onChange={(e) => db.updateSchoolSettings(school.id, { teachersCanCreateClasses: e.target.checked })}
            />{' '}
            Teachers can create new classes
          </label>
          <br />
          <label>
            <input
              type="checkbox"
              checked={policy.teachersCanManageClasses}
              onChange={(e) => db.updateSchoolSettings(school.id, { teachersCanManageClasses: e.target.checked })}
            />{' '}
            Teachers can manage class settings (name, period, subject)
          </label>
          <br />
          <label>
            <input
              type="checkbox"
              checked={policy.teachersCanArchiveClasses}
              onChange={(e) => db.updateSchoolSettings(school.id, { teachersCanArchiveClasses: e.target.checked })}
            />{' '}
            Teachers can archive classes
          </label>
        </div>
      )}
      {user.role === 'teacher' && (
        <Alert>
          Class create/manage permissions are set by your school administrator.
          {policy.teachersCanCreateClasses ? ' You may create classes.' : ' Creating classes is turned off.'}{' '}
          {policy.teachersCanManageClasses ? 'You may manage class settings.' : 'Class management is locked.'}
        </Alert>
      )}
      {klass && (user.role === 'teacher' || user.role === 'admin') && (
        <div className="panel">
          <strong>Discussion board · {klass.name}</strong>
          <p>Students can always reply. Turn this on if they may start their own topics.</p>
          <label>
            <input
              type="checkbox"
              checked={!!klass.allowDiscussionPosts}
              onChange={(e) => db.updateClass(klass.id, { allowDiscussionPosts: e.target.checked })}
            />{' '}
            Allow students to post new topics
          </label>
        </div>
      )}
      {klass && (user.role === 'teacher' || user.role === 'admin') && (
        <div className="panel">
          <strong>Class apps · {klass.name}</strong>
          <p>The sidebar only shows apps you enable here. Gradebook is always on.</p>
          <div className="app-pick">
            {CLASS_APPS.map((app) => {
              const on = apps.includes(app.id)
              return (
                <label key={app.id} className={`app-chip ${on ? 'on' : ''}`}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(e) => {
                      const next = e.target.checked ? [...apps, app.id] : apps.filter((id) => id !== app.id)
                      db.updateClass(klass.id, { apps: next })
                    }}
                  />
                  <span className="ico">
                    <NavIcon name={app.ico} />
                  </span>
                  {app.label}
                </label>
              )
            })}
          </div>
        </div>
      )}
      <div className="panel">
        <strong>Grade Settings</strong>
        <br />
        <label>
          <input
            type="checkbox"
            checked={s.gradeSettings.percentages}
            onChange={(e) => db.updateSettings({ percentages: e.target.checked })}
          />{' '}
          Turn percentages on
        </label>
        <br />
        <label>
          <input
            type="checkbox"
            checked={s.gradeSettings.roundAverages}
            onChange={(e) => db.updateSettings({ roundAverages: e.target.checked })}
          />{' '}
          Round grade averages
        </label>
        <br />
        <label>
          <input
            type="checkbox"
            checked={s.gradeSettings.dropLowest}
            onChange={(e) => db.updateSettings({ dropLowest: e.target.checked })}
          />{' '}
          Drop lowest score
        </label>
        <p>Scale: {s.gradeSettings.scale.map((x) => `${x.letter} ≥ ${x.min}`).join(' · ')}</p>
        <p>Categories: {s.gradeSettings.categories.map((c) => `${c.name} ${c.weight}%`).join(' · ')}</p>
      </div>
      <div className="panel">
        <strong>Letter scale</strong>
        <table className="data">
          <thead>
            <tr>
              <th>Letter</th>
              <th>Minimum %</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {s.gradeSettings.scale.map((row, i) => (
              <tr key={i}>
                <td>
                  <input
                    value={row.letter}
                    onChange={(e) => {
                      const scale = s.gradeSettings.scale.map((x, j) =>
                        j === i ? { ...x, letter: e.target.value } : x,
                      )
                      db.updateSettings({ scale })
                    }}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    value={row.min}
                    onChange={(e) => {
                      const scale = s.gradeSettings.scale.map((x, j) =>
                        j === i ? { ...x, min: Number(e.target.value) } : x,
                      )
                      db.updateSettings({ scale })
                    }}
                  />
                </td>
                <td>
                  <button
                    className="linkish"
                    onClick={() =>
                      db.updateSettings({ scale: s.gradeSettings.scale.filter((_, j) => j !== i) })
                    }
                  >
                    Drop
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          className="btn ghost"
          onClick={() => db.updateSettings({ scale: [...s.gradeSettings.scale, { letter: 'N', min: 0 }] })}
        >
          Add letter
        </button>
      </div>
      <div className="panel">
        <strong>Categories</strong>
        <table className="data">
          <thead>
            <tr>
              <th>Name</th>
              <th>Weight %</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {s.gradeSettings.categories.map((c) => (
              <tr key={c.name}>
                <td>
                  <input
                    defaultValue={c.name}
                    onBlur={(e) => {
                      if (e.target.value !== c.name) db.renameCategory(c.name, e.target.value)
                    }}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    value={c.weight}
                    onChange={(e) => {
                      const categories = s.gradeSettings.categories.map((x) =>
                        x.name === c.name ? { ...x, weight: Number(e.target.value) } : x,
                      )
                      db.updateSettings({ categories })
                    }}
                  />
                </td>
                <td>
                  <button className="linkish" onClick={() => db.deleteCategory(c.name)}>
                    Drop
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button className="btn ghost" onClick={() => db.addCategory(`Category ${s.gradeSettings.categories.length + 1}`, 0)}>
          Add category
        </button>
      </div>
    </>
  )
}

function CommentsPage({ klass }: { klass: Klass }) {
  const s = useStore()
  const students = classStudents(klass.id)
  const [printOpen, setPrintOpen] = useState(false)
  const [sheet, setSheet] = useState(false)
  return (
    <>
      <div className="kicker">
        {s.schools.find((x) => x.id === klass.schoolId)?.name.toUpperCase()} / CLASSES / {klass.name.toUpperCase()} / COMMENTS
      </div>
      <div className="page-head">
        <h1>{klass.name} Comments</h1>
        <div style={{ position: 'relative' }}>
          <button className="btn" onClick={() => setPrintOpen((v) => !v)}>
            Print
          </button>
          {printOpen && (
            <div className="menu">
              <button onClick={() => { setPrintOpen(false); setSheet(true) }}>Current Marking Period</button>
              <button onClick={() => { setPrintOpen(false); setSheet(true) }}>All Marking periods</button>
            </div>
          )}
        </div>
      </div>
      <table className="data">
        <thead>
          <tr>
            <th>Student</th>
            <th>Comments</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {students.map((st) => {
            const c = s.comments.find((x) => x.classId === klass.id && x.studentId === st.id)
            return (
              <tr key={st.id}>
                <td>
                  <a href="#s">{st.name}</a>
                </td>
                <td>
                  <input
                    style={{ width: '100%' }}
                    value={c?.text || ''}
                    placeholder="None"
                    onChange={(e) => db.setComment(klass.id, st.id, e.target.value)}
                  />
                </td>
                <td>
                  <button className="linkish" onClick={() => db.setComment(klass.id, st.id, '')}>
                    Clear
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {sheet && (
        <PrintOverlay title="Comments" onClose={() => setSheet(false)}>
          <CommentPrintSheet classId={klass.id} />
        </PrintOverlay>
      )}
    </>
  )
}

function BehaviorPage() {
  const s = useStore()
  const students = s.students.filter((st) => st.schoolId === s.activeSchoolId)
  const notes = s.behaviors.filter((b) => b.schoolId === s.activeSchoolId)
  const [sid, setSid] = useState(students[0]?.id || '')
  const [kind, setKind] = useState<'incident' | 'positive'>('incident')
  const [note, setNote] = useState('')
  const [editId, setEditId] = useState<string | null>(null)
  const editing = notes.find((n) => n.id === editId)
  return (
    <>
      <h1>Behavior Plus</h1>
      <p>Track referrals and positive notes by student. Changes save as you type.</p>
      <div className="panel">
        <strong>{editing ? 'Edit note' : 'Add note'}</strong>
        <div className="form-row">
          <label>Student</label>
          <select
            value={editing ? editing.studentId : sid}
            onChange={(e) => (editing ? db.updateBehavior(editing.id, { studentId: e.target.value }) : setSid(e.target.value))}
          >
            {students.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-row">
          <label>Type</label>
          <select
            value={editing ? editing.kind : kind}
            onChange={(e) => {
              const v = e.target.value as 'incident' | 'positive'
              editing ? db.updateBehavior(editing.id, { kind: v }) : setKind(v)
            }}
          >
            <option value="incident">Incident / referral</option>
            <option value="positive">Positive note</option>
          </select>
        </div>
        <div className="form-row">
          <label>Note</label>
          <input
            value={editing ? editing.note : note}
            onChange={(e) => (editing ? db.updateBehavior(editing.id, { note: e.target.value }) : setNote(e.target.value))}
          />
        </div>
        {editing ? (
          <div className="toolbar">
            <button className="btn" onClick={() => setEditId(null)}>
              Done
            </button>
            <button
              className="btn danger"
              onClick={() => {
                db.deleteBehavior(editing.id)
                setEditId(null)
              }}
            >
              Delete
            </button>
          </div>
        ) : (
          <button
            className="btn"
            onClick={() => {
              if (!sid || !note.trim()) return
              db.addBehavior(sid, kind, note)
              setNote('')
            }}
          >
            Save note
          </button>
        )}
      </div>
      <table className="data">
        <thead>
          <tr>
            <th>Student</th>
            <th>Incidents</th>
            <th>Positive</th>
          </tr>
        </thead>
        <tbody>
          {students.map((st) => (
            <tr key={st.id}>
              <td>{st.name}</td>
              <td>{notes.filter((n) => n.studentId === st.id && n.kind === 'incident').length}</td>
              <td>{notes.filter((n) => n.studentId === st.id && n.kind === 'positive').length}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>All notes</h2>
      <table className="data">
        <thead>
          <tr>
            <th>Date</th>
            <th>Student</th>
            <th>Type</th>
            <th>Note</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {notes.map((n) => (
            <tr key={n.id}>
              <td>
                <input type="date" value={n.date} onChange={(e) => db.updateBehavior(n.id, { date: e.target.value })} />
              </td>
              <td>{s.students.find((st) => st.id === n.studentId)?.name}</td>
              <td>{n.kind}</td>
              <td>{n.note}</td>
              <td>
                <button className="gear" onClick={() => setEditId(n.id)}>
                  ⚙
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function SeatingPage({ klass }: { klass: Klass }) {
  const s = useStore()
  const students = classStudents(klass.id)
  const saved = s.seating.find((x) => x.classId === klass.id)?.order || students.map((st) => st.id)
  const order = [
    ...saved.filter((id) => students.some((st) => st.id === id) || id.startsWith('empty_')),
    ...students.map((st) => st.id).filter((id) => !saved.includes(id)),
  ]
  const [pick, setPick] = useState<string | null>(null)
  const [cols, setCols] = useState(4)
  return (
    <>
      <h1>
        {klass.name} Seating+ <span className="beta">Beta</span>
      </h1>
      <p>Click two seats to swap. Add empty desks for extra spaces.</p>
      <div className="toolbar">
        <label>
          Columns{' '}
          <input
            type="number"
            min={2}
            max={8}
            value={cols}
            style={{ width: 56 }}
            onChange={(e) => setCols(Number(e.target.value) || 4)}
          />
        </label>
        <button
          className="btn ghost"
          onClick={() => db.setSeating(klass.id, [...order, `empty_${Date.now()}`])}
        >
          Add empty seat
        </button>
        <button className="btn ghost" onClick={() => window.print()}>
          Print chart
        </button>
      </div>
      <div className="seat-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(80px, 1fr))` }}>
        {order.map((id) => {
          const st = students.find((x) => x.id === id)
          const empty = id.startsWith('empty_')
          if (!st && !empty) return null
          return (
            <button
              key={id}
              className={`seat ${pick === id ? 'on' : ''} ${empty ? 'empty' : ''}`}
              onClick={() => {
                if (!pick) {
                  setPick(id)
                  return
                }
                if (pick === id) {
                  setPick(null)
                  return
                }
                const next = order.map((x) => (x === pick ? id : x === id ? pick : x))
                db.setSeating(klass.id, next)
                setPick(null)
              }}
            >
              {st?.name || 'Empty'}
            </button>
          )
        })}
      </div>
    </>
  )
}

function SubmitGradesPage({ klass }: { klass: Klass }) {
  const s = useStore()
  const students = classStudents(klass.id)
  const row = s.gradeSubmits.find((g) => g.classId === klass.id && g.periodId === s.activePeriodId)
  const submitted = !!row?.submitted
  return (
    <>
      <h1>Submit {klass.name} Grades</h1>
      <p>Review averages, then submit this marking period to the office.</p>
      {submitted && (
        <Alert kind="ok">
          Submitted {row?.at?.replace('T', ' ').slice(0, 16)}. You can unsubmit to keep editing.
        </Alert>
      )}
      <table className="data">
        <thead>
          <tr>
            <th>Student</th>
            <th>Average</th>
            <th>Letter</th>
          </tr>
        </thead>
        <tbody>
          {students.map((st) => {
            const avg = db.studentAverage(klass.id, st.id)
            return (
              <tr key={st.id}>
                <td>{st.name}</td>
                <td>{avg == null ? '—' : `${avg}%`}</td>
                <td>{avg == null ? '—' : db.letterFor(avg)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {submitted ? (
        <button className="btn ghost" onClick={() => db.submitClassGrades(klass.id, false)}>
          Unsubmit
        </button>
      ) : (
        <button className="btn green" onClick={() => db.submitClassGrades(klass.id, true)}>
          Submit Grades
        </button>
      )}
    </>
  )
}

function DashboardPage({ onGo }: { onGo: (p: Page) => void }) {
  const s = useStore()
  const me = s.users.find((u) => u.id === s.sessionUserId)
  const school = s.schools.find((x) => x.id === s.activeSchoolId) || db.schoolsForUser(me?.id)[0]
  const campuses = db.schoolsForUser(me?.id)
  if (!school) {
    return (
      <>
        <h1>My schools</h1>
        <p>No campus is assigned to this account yet.</p>
        {me?.role === 'admin' && (
          <button className="btn outline" onClick={() => onGo('create-school')}>
            + Create a School
          </button>
        )}
      </>
    )
  }
  const countsFor = (sid: string) => ({
    teachers: s.users.filter((u) => u.role === 'teacher' && (u.schoolId === sid || u.schoolIds?.includes(sid))).length,
    students: s.students.filter((st) => st.schoolId === sid).length,
    classes: s.classes.filter((c) => c.schoolId === sid && !c.trash).length,
    admins: s.users.filter((u) => u.role === 'admin' && (u.schoolId === sid || u.schoolIds?.includes(sid))).length,
  })
  const options: { page: Page; label: string; note: string }[] = [
    { page: 'roster', label: 'Students', note: 'Add and manage students' },
    { page: 'teachers', label: 'Teachers', note: 'Create teacher accounts' },
    { page: 'classes', label: 'Classes', note: 'Class list and assignments' },
    { page: 'admins', label: 'Administrators', note: 'School admin accounts' },
    { page: 'periods', label: 'Marking Periods', note: 'Terms and grading windows' },
    { page: 'attendance', label: 'Attendance', note: 'Daily attendance' },
    { page: 'tests', label: 'Tests & Quizzes', note: 'School assessments' },
    { page: 'settings', label: 'Settings', note: 'Teacher class permissions' },
    { page: 'print', label: 'Print Reports', note: 'Export and print' },
    { page: 'standards', label: 'Standards', note: 'Standards bank and mastery scale' },
  ]
  return (
    <>
      <div className="kicker">SCHOOLS / {school.name.toUpperCase()}</div>
      <div className="page-head">
        <div>
          <h1>My schools</h1>
          <div className="toolbar" style={{ marginTop: 10 }}>
            {me?.role === 'admin' && (
              <button className="btn outline" onClick={() => onGo('schools')}>
                All Schools
              </button>
            )}
            {me?.role === 'admin' && (
              <button className="btn outline" onClick={() => onGo('create-school')}>
                + Create a School
              </button>
            )}
          </div>
        </div>
        <PeriodDrop />
      </div>
      <div className="school-cards">
        {campuses.map((sch) => {
          const n = countsFor(sch.id)
          return (
            <button
              key={sch.id}
              className={`school-card ${sch.id === school.id ? 'on' : ''}`}
              onClick={() => db.setSchool(sch.id)}
            >
              <strong>{sch.name}</strong>
              <div className="muted">{sch.city || sch.level || sch.yearLabel || 'Campus'}</div>
              <div className="school-counts">
                {n.teachers} teachers · {n.students} students · {n.classes} classes
              </div>
            </button>
          )
        })}
      </div>
      <h2 style={{ marginTop: 28 }}>{school.name} · live data</h2>
      <p>These charts read this campus’s roster, grades, attendance, and logins.</p>
      <div className="report-grid">
        {options.map((o) => (
          <button key={o.page} className="report-tile opt-tile" onClick={() => onGo(o.page)}>
            <strong>{o.label}</strong>
            <div>{o.note}</div>
          </button>
        ))}
      </div>
      <DashCharts schoolId={school.id} />
    </>
  )
}

function pieConic(parts: { color: string; n: number }[], total: number) {
  if (!total) return '#eceff1 0 100%'
  let acc = 0
  return parts
    .map((p) => {
      const from = acc
      acc += (p.n / total) * 100
      return `${p.color} ${from.toFixed(2)}% ${acc.toFixed(2)}%`
    })
    .join(', ')
}

function DashCharts({ schoolId }: { schoolId: string }) {
  useStore()
  const stats = db.schoolDashboardStats(schoolId)
  const studentN = stats.students || 1
  const perfN = stats.bands.succeeding + stats.bands.struggling + stats.bands.failing + stats.bands.none
  const missN = stats.missing + stats.recorded
  const parentN = stats.parents || 1
  const attN = stats.attendance.P + stats.attendance.A + stats.attendance.T + stats.attendance.E
  const widgets = [
    {
      title: 'Student logins',
      note: `${stats.loggedStudents} active · ${stats.neverStudents} never`,
      total: studentN,
      parts: [
        { color: '#3d8c40', n: stats.loggedStudents, label: 'Logged in / took a test' },
        { color: '#c5d6c6', n: stats.neverStudents, label: 'Never' },
      ],
    },
    {
      title: 'Student performance',
      note: 'Class averages across this campus',
      total: perfN || 1,
      parts: [
        { color: '#5cb85c', n: stats.bands.succeeding, label: 'Succeeding (80%+)' },
        { color: '#f0ad4e', n: stats.bands.struggling, label: 'Struggling (60–79%)' },
        { color: '#d9534f', n: stats.bands.failing, label: 'Failing (below 60%)' },
        { color: '#d0d7de', n: stats.bands.none, label: 'No grades yet' },
      ],
    },
    {
      title: 'Missing assignments',
      note: `${stats.missing} missing of ${missN || 0} scores`,
      total: missN || 1,
      parts: [
        { color: '#d9534f', n: stats.missing, label: 'Missing' },
        { color: '#5cb85c', n: stats.recorded, label: 'Recorded' },
      ],
    },
    {
      title: 'Parent logins',
      note: `${stats.loggedParents} of ${stats.parents} parents`,
      total: parentN,
      parts: [
        { color: '#3d8c40', n: stats.loggedParents, label: 'Logged in' },
        { color: '#c5d6c6', n: stats.neverParents, label: 'Never' },
      ],
    },
    {
      title: 'Attendance',
      note: stats.attendance.date === new Date().toISOString().slice(0, 10) ? 'Today' : `Latest day ${stats.attendance.date}`,
      total: attN || 1,
      parts: [
        { color: '#5cb85c', n: stats.attendance.P, label: 'Present' },
        { color: '#4aa9d9', n: stats.attendance.T, label: 'Tardy' },
        { color: '#d9534f', n: stats.attendance.A, label: 'Absent' },
        { color: '#f0ad4e', n: stats.attendance.E, label: 'Excused' },
      ],
    },
    {
      title: 'Campus size',
      note: `${stats.classes} classes`,
      total: Math.max(1, stats.students + stats.teachers + stats.admins),
      parts: [
        { color: '#4aa9d9', n: stats.students, label: `${stats.students} students` },
        { color: '#5cb85c', n: stats.teachers, label: `${stats.teachers} teachers` },
        { color: '#7b6bb0', n: stats.admins, label: `${stats.admins} admins` },
      ],
    },
  ]
  return (
    <div className="dash-grid" style={{ marginTop: 20 }}>
      {widgets.map((w) => (
        <div className="widget" key={w.title}>
          <strong>{w.title}</strong>
          <div className="pie" style={{ background: `conic-gradient(${pieConic(w.parts, w.total)})` }} />
          <div className="pie-note">{w.note}</div>
          <ul className="pie-legend">
            {w.parts.map((p) => (
              <li key={p.label}>
                <span className="swatch" style={{ background: p.color }} />
                {p.label} · {p.n}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function TeachersPage() {
  const s = useStore()
  const [menu, setMenu] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const teachers = s.users.filter(
    (u) => u.role === 'teacher' && u.schoolId === s.activeSchoolId && !!u.archived === showArchived,
  )
  const [editId, setEditId] = useState<string | null>(null)
  const editing = s.users.find((t) => t.id === editId)
  return (
    <>
      <div className="page-head">
        <h1>Teachers</h1>
        <PeriodDrop />
      </div>
      <div className="toolbar">
        <button className="btn ghost" onClick={() => setOpen((v) => !v)}>
          + Create New Teachers
        </button>
        <button className="btn ghost" onClick={() => setShowArchived((v) => !v)}>
          {showArchived ? 'View active teachers' : 'View archived teachers'}
        </button>
      </div>
      {editing && (
        <div className="panel">
          <strong>Manage teacher</strong>
          <div className="form-row">
            <label>Name</label>
            <input value={editing.name} onChange={(e) => db.updateUser(editing.id, { name: e.target.value })} />
          </div>
          <div className="form-row">
            <label>Email</label>
            <input value={editing.email} onChange={(e) => db.updateUser(editing.id, { email: e.target.value })} />
          </div>
          <div className="form-row">
            <label>Password</label>
            <input
              value={editing.password}
              onChange={(e) => db.updateUser(editing.id, { password: e.target.value })}
            />
          </div>
          <div className="toolbar">
            <button className="btn ghost" onClick={() => setEditId(null)}>
              Done
            </button>
            <button
              className="btn danger"
              onClick={() => {
                db.deleteTeacher(editing.id)
                setEditId(null)
              }}
            >
              Delete teacher
            </button>
          </div>
        </div>
      )}
      {open && (
        <div className="panel">
          <div className="form-row">
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-row">
            <label>Email</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button
            className="btn"
            onClick={() => {
              if (!name.trim() || !email.trim()) return
              db.createTeacher(name, email)
              setName('')
              setEmail('')
              setOpen(false)
            }}
          >
            Create Teacher
          </button>
        </div>
      )}
      <table className="data">
        <thead>
          <tr>
            <th className="th-g">Name</th>
            <th className="th-b">Email</th>
            <th className="th-b">Classes</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {teachers.map((t) => (
            <tr key={t.id}>
              <td>
                <a
                  href="#t"
                  onClick={(e) => {
                    e.preventDefault()
                    setEditId(t.id)
                  }}
                >
                  {t.name}
                </a>
              </td>
              <td>{t.email}</td>
              <td>{s.classes.filter((c) => c.teacherId === t.id && !c.trash).length}</td>
              <td style={{ position: 'relative' }}>
                <button className="btn ghost" onClick={() => setMenu(menu === t.id ? null : t.id)}>
                  ⚙
                </button>
                {menu === t.id && (
                  <div className="menu">
                    <button
                      onClick={() => {
                        db.addMessage(t.id, 'Message from admin', 'Please check your classes.')
                        setMenu(null)
                      }}
                    >
                      Message
                    </button>
                    <button
                      onClick={() => {
                        db.updateUser(t.id, { archived: !t.archived })
                        setMenu(null)
                      }}
                    >
                      {t.archived ? 'Restore' : 'Archive'}
                    </button>
                    <button
                      onClick={() => {
                        setEditId(t.id)
                        setMenu(null)
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        db.deleteTeacher(t.id)
                        setMenu(null)
                      }}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function downloadCsv(filename: string, rows: string[][]) {
  const body = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([body], { type: 'text/csv' }))
  a.download = filename
  a.click()
}

function PrintReportsPage() {
  const s = useStore()
  const school = schoolOrNone(s)
  const students = s.students.filter((st) => st.schoolId === school.id)
  const klasses = s.classes.filter((c) => c.schoolId === school.id && !c.trash)
  const ids = students.map((st) => st.id)
  const [sheet, setSheet] = useState<'card' | 'progress' | 'detail' | null>(null)
  const tiles: { label: string; run: () => void }[] = [
    { label: 'Print Report Cards', run: () => setSheet('card') },
    { label: 'Print Progress Reports', run: () => setSheet('progress') },
    { label: 'Print Progress Reports with Details', run: () => setSheet('detail') },
    {
      label: 'Print Missing Assignments',
      run: () => setSheet('progress'),
    },
    {
      label: 'Export Students (CSV)',
      run: () =>
        downloadCsv('students.csv', [
          ['ID', 'Name', 'Email'],
          ...students.map((st) => [st.studentCode, st.name, st.email]),
        ]),
    },
    {
      label: 'Export Student Grades (CSV)',
      run: () =>
        downloadCsv('grades.csv', [
          ['Student', 'Class', 'Average', 'Letter'],
          ...students.flatMap((st) =>
            klasses
              .filter((c) => s.enrollments.some((e) => e.classId === c.id && e.studentId === st.id))
              .map((c) => {
                const avg = db.studentAverage(c.id, st.id)
                return [st.name, c.name, avg == null ? '' : String(avg), avg == null ? '' : db.letterFor(avg)]
              }),
          ),
        ]),
    },
    {
      label: 'Export Attendance (CSV)',
      run: () =>
        downloadCsv('attendance.csv', [
          ['Date', 'Class', 'Student', 'Code'],
          ...s.attendance
            .filter((a) => klasses.some((c) => c.id === a.classId))
            .map((a) => [
              a.date,
              s.classes.find((c) => c.id === a.classId)?.name || '',
              s.students.find((st) => st.id === a.studentId)?.name || '',
              a.code,
            ]),
        ]),
    },
    {
      label: 'Export Mail-Merge Data (CSV)',
      run: () =>
        downloadCsv('mail-merge.csv', [
          ['Name', 'Email', 'Student ID'],
          ...students.map((st) => [st.name, st.email, st.studentCode]),
        ]),
    },
    {
      label: 'Export All Class Gradebooks (CSV)',
      run: () =>
        downloadCsv('gradebooks.csv', [
          ['Class', 'Student', 'Assignment', 'Score', 'Points'],
          ...klasses.flatMap((c) =>
            s.assignments
              .filter((a) => a.classId === c.id)
              .flatMap((a) =>
                s.enrollments
                  .filter((e) => e.classId === c.id)
                  .map((e) => {
                    const sc = s.scores.find((x) => x.assignmentId === a.id && x.studentId === e.studentId)
                    return [
                      c.name,
                      s.students.find((st) => st.id === e.studentId)?.name || '',
                      a.name,
                      String(sc?.mark || (sc?.points ?? '')),
                      String(a.points),
                    ]
                  }),
              ),
          ),
        ]),
    },
  ]
  return (
    <>
      <div className="page-head">
        <h1>{school.name} Printable Reports</h1>
        <PeriodDrop />
      </div>
      <div className="report-grid">
        {tiles.map((t) => (
          <button key={t.label} className="report-tile" onClick={t.run}>
            <span className="big">{t.label.startsWith('Export') ? '⬇' : '🖨'}</span>
            {t.label}
          </button>
        ))}
      </div>
      {sheet && (
        <PrintOverlay
          title={sheet === 'card' ? 'Report Cards' : 'Progress Reports'}
          onClose={() => setSheet(null)}
        >
          {sheet === 'card' ? (
            <ReportCardSheets studentIds={ids} />
          ) : (
            <ProgressReportSheets studentIds={ids} detailed={sheet === 'detail'} />
          )}
        </PrintOverlay>
      )}
    </>
  )
}
