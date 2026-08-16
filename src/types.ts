export type Role = 'admin' | 'teacher' | 'student' | 'parent'

export type QuestionType =
  | 'multiple_choice'
  | 'multiple_select'
  | 'true_false'
  | 'short_answer'
  | 'essay'
  | 'fill_blank'
  | 'cloze'
  | 'matching'
  | 'file_upload'
  | 'instructions'
  | 'bucketing'
  | 'image_labels'
  | 'ordering'
  | 'grid_in'
  | 'equation'
  | 'graph'
  | 'dropdown'
  | 'number_line'

export type MarkingKind = 'regular' | 'designated' | 'averaged'

export type AttendanceCode = 'P' | 'A' | 'T' | 'E'

export type ClassAppId =
  | 'calendar'
  | 'attendance'
  | 'assignments'
  | 'roster'
  | 'groups'
  | 'lessons'
  | 'turnins'
  | 'tests'
  | 'reports'
  | 'discussions'
  | 'comments'
  | 'files'
  | 'seating'
  | 'submit'
  | 'behavior'

export interface User {
  id: string
  name: string
  email: string
  password: string
  role: Role
  schoolId: string
  schoolIds?: string[]
  platform?: boolean
  childIds?: string[]
  archived?: boolean
  lastLoginAt?: string
}

export interface SchoolSettings {
  teachersCanCreateClasses: boolean
  teachersCanManageClasses: boolean
  teachersCanArchiveClasses: boolean
}

export interface School {
  id: string
  name: string
  settings: SchoolSettings
  city?: string
  level?: 'K-8' | 'high school' | string
  yearLabel?: string
}

export interface Klass {
  id: string
  schoolId: string
  name: string
  period: string
  subject: string
  teacherId: string
  yearLabel: string
  website: string
  archived: boolean
  trash: boolean
  alerts: number
  gradeLevel?: string
  gradingPeriod?: string
  sortStudents?: 'last' | 'first'
  nameOrder?: 'first_last' | 'last_first'
  allowStudentMessageTeacher?: boolean
  allowDiscussionPosts?: boolean
  allowStudentMessageEachOther?: boolean
  gradebookConfig?: 'classic' | 'standards'
  scale?: { letter: string; min: number }[]
  apps?: ClassAppId[]
}

export interface Student {
  id: string
  schoolId: string
  name: string
  email: string
  studentCode: string
}

export interface Enrollment {
  classId: string
  studentId: string
}

export interface MarkingPeriod {
  id: string
  schoolId: string
  name: string
  kind: MarkingKind
  start: string
  end: string
}

export interface Assignment {
  id: string
  classId: string
  name: string
  category: string
  points: number
  date: string
  copiedFrom?: string
  extraCredit?: boolean
  testId?: string
  standardIds?: string[]
}

export interface Score {
  assignmentId: string
  studentId: string
  points: number | null
  mark?: 'E' | 'M'
  comment?: string
}

export interface TestAttempt {
  id: string
  testId: string
  studentId: string
  answers: Record<string, string>
  drops: Record<string, string>
  review: Record<string, boolean>
  submitted: boolean
  submittedAt?: string
  earned?: number
  possible?: number
  questionScores?: Record<string, number>
  startedAt?: string
  timedOut?: boolean
}

export interface AttendanceRow {
  classId: string
  studentId: string
  date: string
  code: AttendanceCode
}

export interface Passage {
  id: string
  title: string
  grade: string
  subject: string
  paragraphs: string[]
  author?: string
  source?: string
  genre?: string
  imageUrl?: string
}

export interface MatchPair {
  left: string
  right: string
  leftImage?: string
  rightImage?: string
}

export interface Question {
  id: string
  type: QuestionType
  prompt: string
  options: string[]
  passageIds: string[]
  rationale?: string
  points: number
  textLimit?: number
  textLimitUnit?: 'words' | 'characters'
  scoringType?: 'perfect' | 'additive'
  autoScore?: boolean
  numericOnly?: boolean
  caseSensitive?: boolean
  pairs?: MatchPair[]
  distractors?: string[]
  correct?: number[]
  tfAnswer?: 'True' | 'False'
  useImages?: boolean
  randomizeChoices?: boolean
  imageUrl?: string
  choiceImages?: string[]
  sectionId?: string
  standardIds?: string[]
  itemBank?: string
  sourceSet?: string
  fullTools?: boolean
  useMatchImages?: boolean
  graph?: GraphSpec
  numberLine?: NumberLineSpec
}

export interface GraphPoint {
  x: number
  y: number
}

export interface GraphGuide {
  kind: 'line' | 'point' | 'curve'
  x1: number
  y1: number
  x2?: number
  y2?: number
  a?: number
  b?: number
  c?: number
  color?: string
  label?: string
  showCoords?: boolean
}

export interface GraphSpec {
  xmin: number
  xmax: number
  ymin: number
  ymax: number
  step: number
  snap: boolean
  mode: 'line' | 'segment' | 'points' | 'view'
  pointCount: number
  guides: GraphGuide[]
  answer: GraphPoint[]
}

export interface NumberLineSpec {
  min: number
  max: number
  step: number
  snap: boolean
  answer: number[]
  maxPoints: number
}

export interface TestSettings {
  subject: string
  gradeMin: string
  gradeMax: string
  timeLimit: string
  crossOut: boolean
  hideNav: boolean
  hideLetters: boolean
  randomize: boolean
  showInstructions: boolean
  highlighter: boolean
  notepad: boolean
  magnifier: boolean
  calculator: boolean
  protractor: boolean
  answerViewing: string
  postToGradebook: boolean
  passageLayout?: 'above' | 'side'
}

export interface TestSection {
  id: string
  name: string
  intro?: string
}

export interface Test {
  id: string
  classId: string
  name: string
  assignedTo: 'class' | 'groups'
  groupIds: string[]
  questions: Question[]
  sections?: TestSection[]
  settings?: TestSettings
  available?: boolean
  openAt?: string
  closeAt?: string
  bank?: boolean
  ownerId?: string
  copiedFrom?: string
  itemBank?: string
}

export interface TurnInFile {
  name: string
  mime: string
  dataUrl: string
}

export interface TurnIn {
  id: string
  classId: string
  assignmentId: string
  studentId: string
  submittedAt: string
  note: string
  files?: TurnInFile[]
}

export interface LessonPlan {
  id: string
  classId: string
  title: string
  fromTemplate: boolean
  sections: { heading: string; body: string }[]
  standards: string[]
  submitted: boolean
  date?: string
  period?: string
  duration?: string
  shareWithStudents?: boolean
}

export interface RepoFile {
  id: string
  name: string
  source: 'upload' | 'drive' | 'link' | 'repo'
  classId?: string
  note?: string
  folder?: string
  mime?: string
  dataUrl?: string
  url?: string
  visibleToStudents?: boolean
  byId?: string
  at?: string
  size?: number
}

export interface Group {
  id: string
  classId: string
  name: string
  studentIds: string[]
  visibleToStudents?: boolean
}

export interface Message {
  id: string
  fromId: string
  toId: string
  subject: string
  body: string
  at: string
}

export interface Comment {
  id: string
  classId: string
  studentId: string
  text: string
}

export interface AdminRecord {
  id: string
  name: string
  email: string
}

export interface BehaviorNote {
  id: string
  schoolId: string
  studentId: string
  classId?: string
  kind: 'incident' | 'positive'
  note: string
  date: string
}

export interface CalEvent {
  id: string
  classId: string
  title: string
  date: string
}

export interface DiscussionPost {
  id: string
  classId: string
  byId: string
  text: string
  at: string
  title?: string
  parentId?: string
  pinned?: boolean
  locked?: boolean
  updatedAt?: string
}

export interface StandardItem {
  id: string
  code: string
  description: string
  subject: string
  grade: string
}

export interface StandardBand {
  low: number
  high: number
  grade: string
}

export interface SeatMap {
  classId: string
  order: string[]
}

export interface GradeSubmit {
  classId: string
  periodId: string
  submitted: boolean
  at?: string
}

export interface AppState {
  users: User[]
  schools: School[]
  classes: Klass[]
  students: Student[]
  enrollments: Enrollment[]
  periods: MarkingPeriod[]
  assignments: Assignment[]
  scores: Score[]
  attendance: AttendanceRow[]
  tests: Test[]
  turnIns: TurnIn[]
  lessons: LessonPlan[]
  files: RepoFile[]
  groups: Group[]
  messages: Message[]
  comments: Comment[]
  passages: Passage[]
  questionBank: Question[]
  attempts: TestAttempt[]
  admins: AdminRecord[]
  behaviors: BehaviorNote[]
  events: CalEvent[]
  discussions: DiscussionPost[]
  seating: SeatMap[]
  gradeSubmits: GradeSubmit[]
  standards: {
    scaleName: string
    max: number
    mastery: number
    bands: StandardBand[]
    bank: StandardItem[]
  }
  sessionUserId: string | null
  activeSchoolId: string
  activePeriodId: string
  gradeSettings: {
    scale: { letter: string; min: number }[]
    percentages: boolean
    dropLowest: boolean
    roundAverages: boolean
    categories: { name: string; weight: number }[]
  }
}
