import type { ClassAppId } from './types'

export type Page =
  | 'home'
  | 'classes'
  | 'gradebook'
  | 'attendance'
  | 'assignments'
  | 'tests'
  | 'turnins'
  | 'lessons'
  | 'roster'
  | 'groups'
  | 'files'
  | 'reports'
  | 'calendar'
  | 'multiclass'
  | 'admins'
  | 'messages'
  | 'account'
  | 'periods'
  | 'settings'
  | 'comments'
  | 'discussions'
  | 'behavior'
  | 'seating'
  | 'submit'
  | 'dashboard'
  | 'teachers'
  | 'print'
  | 'standards'
  | 'schools'
  | 'student'
  | 'assignment'
  | 'test'
  | 'create-class'
  | 'create-school'

export function labelFor(page: Page) {
  const map: Record<Page, string> = {
    home: 'Home',
    classes: 'Classes',
    gradebook: 'Gradebook',
    attendance: 'Attendance',
    assignments: 'Assignments',
    tests: 'Tests & Quizzes',
    turnins: 'Turn-ins',
    lessons: 'Lesson Plans',
    roster: 'Students',
    groups: 'Student Groups',
    files: 'Files',
    reports: 'Reporting',
    calendar: 'Calendar',
    multiclass: 'Performance',
    admins: 'Administrators',
    messages: 'Messages',
    account: 'Account',
    periods: 'Marking Periods',
    settings: 'Settings',
    comments: 'Comments',
    discussions: 'Discussions',
    behavior: 'Behavior Plus',
    seating: 'Seating+',
    submit: 'Submit Grades',
    dashboard: 'Dashboard',
    teachers: 'Teachers',
    print: 'Apps',
    standards: 'Standards',
    schools: 'Schools',
    student: 'Student',
    assignment: 'Assignment',
    test: 'Tests & Quizzes',
    'create-class': 'Create Class - Info',
    'create-school': 'Create School',
  }
  return map[page]
}

export const adminHomeNav: { page: Page; label: string; ico: string }[] = [
  { page: 'schools', label: 'Schools', ico: 'schools' },
]

export const adminNav: { page: Page; label: string; ico: string }[] = [
  { page: 'schools', label: 'Schools', ico: 'schools' },
  { page: 'dashboard', label: 'Dashboard', ico: 'dashboard' },
  { page: 'roster', label: 'Students', ico: 'students' },
  { page: 'teachers', label: 'Teachers', ico: 'teachers' },
  { page: 'admins', label: 'Administrators', ico: 'admins' },
  { page: 'classes', label: 'Classes', ico: 'classes' },
  { page: 'attendance', label: 'Attendance', ico: 'attendance' },
  { page: 'behavior', label: 'Behavior Plus', ico: 'behavior' },
  { page: 'multiclass', label: 'Performance', ico: 'reports' },
  { page: 'standards', label: 'Standards', ico: 'standards' },
  { page: 'tests', label: 'Tests & Quizzes', ico: 'tests' },
  { page: 'periods', label: 'Marking Periods', ico: 'periods' },
  { page: 'print', label: 'Print Reports', ico: 'print' },
  { page: 'settings', label: 'Settings', ico: 'settings' },
]

export const teacherHomeNav: { page: Page; label: string; ico: string }[] = [
  { page: 'classes', label: 'Classes', ico: 'classes' },
  { page: 'multiclass', label: 'Multiclass Reports', ico: 'reports' },
  { page: 'standards', label: 'Standards', ico: 'standards' },
  { page: 'settings', label: 'Settings', ico: 'settings' },
]

export const teacherNav: { page: Page; label: string; ico: string }[] = [
  { page: 'gradebook', label: 'Gradebook', ico: 'gradebook' },
  { page: 'calendar', label: 'Calendar', ico: 'calendar' },
  { page: 'attendance', label: 'Attendance', ico: 'attendance' },
  { page: 'assignments', label: 'Assignments', ico: 'assignments' },
  { page: 'roster', label: 'Students', ico: 'students' },
  { page: 'groups', label: 'Student Groups', ico: 'groups' },
  { page: 'lessons', label: 'Lesson Plans', ico: 'lessons' },
  { page: 'turnins', label: 'Turn-ins', ico: 'turnins' },
  { page: 'tests', label: 'Tests & Quizzes', ico: 'tests' },
  { page: 'reports', label: 'Reporting', ico: 'reports' },
  { page: 'discussions', label: 'Discussions', ico: 'discussions' },
  { page: 'comments', label: 'Comments', ico: 'comments' },
  { page: 'files', label: 'Files', ico: 'files' },
  { page: 'seating', label: 'Seating+', ico: 'seating' },
  { page: 'submit', label: 'Submit Grades', ico: 'submit' },
  { page: 'behavior', label: 'Behavior Plus', ico: 'behavior' },
  { page: 'settings', label: 'Settings', ico: 'settings' },
]

export const studentNav: { page: Page; label: string; ico: string }[] = [
  { page: 'home', label: 'My Classes', ico: 'classes' },
  { page: 'gradebook', label: 'Grades', ico: 'gradebook' },
  { page: 'assignments', label: 'Assignments', ico: 'assignments' },
  { page: 'attendance', label: 'Attendance', ico: 'attendance' },
  { page: 'tests', label: 'Tests & Quizzes', ico: 'tests' },
  { page: 'turnins', label: 'Turn-ins', ico: 'turnins' },
  { page: 'discussions', label: 'Discussions', ico: 'discussions' },
  { page: 'files', label: 'Files', ico: 'files' },
  { page: 'calendar', label: 'Calendar', ico: 'calendar' },
  { page: 'messages', label: 'Messages', ico: 'messages' },
]

export function studentNavFor(apps?: ClassAppId[]) {
  const enabled = new Set(apps === undefined ? defaultClassApps() : apps)
  return studentNav.filter((item) => {
    if (item.page === 'home' || item.page === 'gradebook' || item.page === 'messages') return true
    const app = CLASS_APPS.find((a) => a.page === item.page)
    return app ? enabled.has(app.id) : true
  })
}

export function parentNavFor(apps?: ClassAppId[]) {
  const enabled = new Set(apps === undefined ? defaultClassApps() : apps)
  return parentNav.filter((item) => {
    if (item.page === 'home' || item.page === 'gradebook' || item.page === 'messages') return true
    const app = CLASS_APPS.find((a) => a.page === item.page)
    return app ? enabled.has(app.id) : true
  })
}

export const CLASS_APPS: { id: ClassAppId; page: Page; label: string; ico: string }[] = [
  { id: 'calendar', page: 'calendar', label: 'Calendar', ico: 'calendar' },
  { id: 'attendance', page: 'attendance', label: 'Attendance', ico: 'attendance' },
  { id: 'assignments', page: 'assignments', label: 'Assignments', ico: 'assignments' },
  { id: 'roster', page: 'roster', label: 'Students', ico: 'students' },
  { id: 'groups', page: 'groups', label: 'Student Groups', ico: 'groups' },
  { id: 'lessons', page: 'lessons', label: 'Lesson Plans', ico: 'lessons' },
  { id: 'turnins', page: 'turnins', label: 'Turn-ins', ico: 'turnins' },
  { id: 'tests', page: 'tests', label: 'Tests & Quizzes', ico: 'tests' },
  { id: 'reports', page: 'reports', label: 'Reporting', ico: 'reports' },
  { id: 'discussions', page: 'discussions', label: 'Discussions', ico: 'discussions' },
  { id: 'comments', page: 'comments', label: 'Comments', ico: 'comments' },
  { id: 'files', page: 'files', label: 'Files', ico: 'files' },
  { id: 'seating', page: 'seating', label: 'Seating+', ico: 'seating' },
  { id: 'submit', page: 'submit', label: 'Submit Grades', ico: 'submit' },
  { id: 'behavior', page: 'behavior', label: 'Behavior Plus', ico: 'behavior' },
]

export function defaultClassApps(): ClassAppId[] {
  return CLASS_APPS.map((a) => a.id)
}

export function classNav(apps?: ClassAppId[]): { page: Page; label: string; ico: string }[] {
  const enabled = new Set(apps === undefined ? defaultClassApps() : apps)
  return [
    { page: 'gradebook', label: 'Gradebook', ico: 'gradebook' },
    ...CLASS_APPS.filter((a) => enabled.has(a.id)).map((a) => ({
      page: a.page,
      label: a.label,
      ico: a.ico,
    })),
    { page: 'settings', label: 'Settings', ico: 'settings' },
  ]
}

export function navFor(role: 'admin' | 'teacher' | 'student' | 'parent') {
  if (role === 'admin') return adminNav
  if (role === 'teacher') return teacherNav
  if (role === 'parent') return parentNav
  return studentNav
}

export const parentNav: { page: Page; label: string; ico: string }[] = [
  { page: 'home', label: 'My Students', ico: 'students' },
  { page: 'gradebook', label: 'Grades', ico: 'gradebook' },
  { page: 'attendance', label: 'Attendance', ico: 'attendance' },
  { page: 'assignments', label: 'Assignments', ico: 'assignments' },
  { page: 'calendar', label: 'Calendar', ico: 'calendar' },
  { page: 'discussions', label: 'Discussions', ico: 'discussions' },
  { page: 'files', label: 'Files', ico: 'files' },
  { page: 'messages', label: 'Messages', ico: 'messages' },
]
