import type {
  AppState,
  Assignment,
  AttendanceCode,
  ClassAppId,
  DiscussionPost,
  Klass,
  Question,
  RepoFile,
  QuestionType,
  School,
  SchoolSettings,
  StandardItem,
  Test,
  TestAttempt,
  TestSection,
  TestSettings,
  User,
} from './types'
import { injectReleasedMath } from './released-g8'
import { injectParccBank } from './parcc-bank'
import { equationNumeric, equationPlain } from './equation'
import { defaultGraphSpec, defaultNumberLine, SAMPLE_GRAPH_SPEC, scoreGraph, scoreNumberLine } from './graph'
import { dropdownTokens } from './rich-text'

const KEY = 'opengrade-pro-v9'

function id(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`
}

export function defaultSchoolSettings(): SchoolSettings {
  return {
    teachersCanCreateClasses: true,
    teachersCanManageClasses: true,
    teachersCanArchiveClasses: true,
  }
}

export function defaultTestSettings(): TestSettings {
  return {
    subject: 'All Subjects',
    gradeMin: '7th Grade',
    gradeMax: '7th Grade',
    timeLimit: 'None',
    crossOut: false,
    hideNav: false,
    hideLetters: false,
    randomize: false,
    showInstructions: true,
    highlighter: true,
    notepad: true,
    magnifier: false,
    calculator: true,
    protractor: false,
    answerViewing: 'Students may view answers after completing test',
    postToGradebook: true,
    passageLayout: 'above',
  }
}

export function defaultStandardsBank(): StandardItem[] {
  return [
    { id: 'st_8eea1', code: '8.EE.A.1', subject: 'Math', grade: '8th Grade', description: 'Know and apply the properties of integer exponents.' },
    { id: 'st_8eea2', code: '8.EE.A.2', subject: 'Math', grade: '8th Grade', description: 'Use square root and cube root symbols to represent solutions.' },
    { id: 'st_8eeb5', code: '8.EE.B.5', subject: 'Math', grade: '8th Grade', description: 'Graph proportional relationships, interpreting the unit rate as the slope.' },
    { id: 'st_8eec7', code: '8.EE.C.7', subject: 'Math', grade: '8th Grade', description: 'Solve linear equations in one variable.' },
    { id: 'st_8fa1', code: '8.F.A.1', subject: 'Math', grade: '8th Grade', description: 'Understand that a function assigns to each input exactly one output.' },
    { id: 'st_8nsa1', code: '8.NS.A.1', subject: 'Math', grade: '8th Grade', description: 'Know that numbers that are not rational are called irrational.' },
    { id: 'st_8ga1', code: '8.G.A.1', subject: 'Math', grade: '8th Grade', description: 'Verify experimentally the properties of rotations, reflections, and translations.' },
    { id: 'st_7eea1', code: '7.EE.A.1', subject: 'Math', grade: '7th Grade', description: 'Apply properties of operations to add, subtract, factor, and expand linear expressions.' },
    { id: 'st_7nsa1', code: '7.NS.A.1', subject: 'Math', grade: '7th Grade', description: 'Apply and extend previous understandings of addition and subtraction to rational numbers.' },
    { id: 'st_msls11', code: 'MS-LS1-1', subject: 'Science', grade: '6-8', description: 'Conduct an investigation to provide evidence that living things are made of cells.' },
    { id: 'st_msls12', code: 'MS-LS1-2', subject: 'Science', grade: '6-8', description: 'Develop and use a model to describe the function of a cell as a whole and ways parts of cells contribute to the function.' },
    { id: 'st_msls16', code: 'MS-LS1-6', subject: 'Science', grade: '6-8', description: 'Construct a scientific explanation based on evidence for the role of photosynthesis in the cycling of matter.' },
    { id: 'st_rl81', code: 'RL.8.1', subject: 'English', grade: '8th Grade', description: 'Cite the textual evidence that most strongly supports an analysis of what the text says.' },
    { id: 'st_rl82', code: 'RL.8.2', subject: 'English', grade: '8th Grade', description: 'Determine a theme or central idea of a text and analyze its development.' },
    { id: 'st_rl84', code: 'RL.8.4', subject: 'English', grade: '8th Grade', description: 'Determine the meaning of words and phrases as they are used in a text, including figurative language.' },
    { id: 'st_w81', code: 'W.8.1', subject: 'English', grade: '8th Grade', description: 'Write arguments to support claims with clear reasons and relevant evidence.' },
    { id: 'st_rl71', code: 'RL.7.1', subject: 'English', grade: '7th Grade', description: 'Cite several pieces of textual evidence to support analysis of what the text says.' },
    { id: 'st_w71', code: 'W.7.1', subject: 'English', grade: '7th Grade', description: 'Write arguments to support claims with clear reasons and relevant evidence.' },
  ]
}

function seed(): AppState {
  const schoolId = 'sch_lincoln'
  const teacherId = 'u_teacher'
  const adminId = 'u_admin'
  const studentUsers = [
    { id: 'u_s1', name: 'Maya Chen', email: 'maya.chen@opengrade.k12', studentCode: 'OG-1042' },
    { id: 'u_s2', name: 'Jordan Blake', email: 'jordan.blake@opengrade.k12', studentCode: 'OG-1108' },
    { id: 'u_s3', name: 'Sofia Alvarez', email: 'sofia.alvarez@opengrade.k12', studentCode: 'OG-1211' },
    { id: 'u_s4', name: 'Noah Patel', email: 'noah.patel@opengrade.k12', studentCode: 'OG-1304' },
    { id: 'u_s5', name: 'Ava Brooks', email: 'ava.brooks@opengrade.k12', studentCode: 'OG-1419' },
    { id: 'u_s6', name: 'Liam Nguyen', email: 'liam.nguyen@opengrade.k12', studentCode: 'OG-1522' },
    { id: 'u_s7', name: 'Emma Ruiz', email: 'emma.ruiz@opengrade.k12', studentCode: 'OG-1607' },
    { id: 'u_s8', name: 'Caleb Ward', email: 'caleb.ward@opengrade.k12', studentCode: 'OG-1780' },
    { id: 'u_s9', name: 'Brent Student', email: 'brent.student@opengrade.k12', studentCode: 'OG-1844' },
  ]
  const classDefs = [
    { id: 'c_bio', name: '7th Grade Biology', period: '1', subject: 'Science', teacherId: 'u_teacher' },
    { id: 'c_eng', name: '7th Grade English', period: '2', subject: 'English', teacherId: 'u_teacher' },
    { id: 'c_write', name: '7th Grade Writing', period: '6', subject: 'English', teacherId: 'u_teacher' },
    { id: 'c_hist', name: '7th Grade US History', period: '3', subject: 'Social Studies', teacherId: 'u_t2' },
    { id: 'c_math', name: '7th Grade Math', period: '4', subject: 'Math', teacherId: 'u_teacher' },
    { id: 'c_pe', name: '7th Grade PE', period: '5', subject: 'PE', teacherId: 'u_t2' },
  ]
  const assignments: Assignment[] = [
    { id: 'a1', classId: 'c_bio', name: 'Cell Lab', category: 'Labs', points: 50, date: '2026-08-04', standardIds: ['st_msls12'] },
    { id: 'a2', classId: 'c_bio', name: 'Quiz 1', category: 'Quizzes', points: 20, date: '2026-08-07', standardIds: ['st_msls11'] },
    { id: 'a3', classId: 'c_bio', name: 'Homework 3', category: 'Homework', points: 10, date: '2026-08-11' },
    { id: 'a4', classId: 'c_bio', name: 'Unit Test', category: 'Tests', points: 100, date: '2026-08-14' },
    { id: 'a5', classId: 'c_eng', name: 'Essay Draft', category: 'Writing', points: 40, date: '2026-08-08' },
    { id: 'a6', classId: 'c_math', name: 'Integers WS', category: 'Homework', points: 10, date: '2026-08-06' },
    { id: 'a7', classId: 'c_write', name: 'Assignment #1 - Movie Critique', category: 'Class Assignments', points: 30, date: '2026-08-31' },
    { id: 'a8', classId: 'c_write', name: 'Homework 1', category: 'Homework', points: 20, date: '2026-09-02' },
    { id: 'a9', classId: 'c_write', name: 'Assignment #2 - Character Sketch', category: 'Class Assignments', points: 25, date: '2026-09-08' },
    { id: 'a10', classId: 'c_write', name: 'Homework 2', category: 'Homework', points: 10, date: '2026-09-09' },
    { id: 'a11', classId: 'c_write', name: 'Quiz - Literary Terms', category: 'Quizzes', points: 20, date: '2026-09-15' },
    { id: 'a12', classId: 'c_write', name: 'Narrative Essay', category: 'Writing', points: 50, date: '2026-09-22' },
    { id: 'a13', classId: 'c_write', name: 'Extra Credit - Book Talk', category: 'Class Assignments', points: 10, date: '2026-09-29', extraCredit: true },
  ]
  const scores = assignments.flatMap((a) =>
    studentUsers.map((s, i) => {
      const jitter = (i * 7 + a.points) % 9
      const earned = Math.max(0, a.points - jitter - (i === 7 && a.id === 'a3' ? a.points : 0))
      if (a.id === 'a8' && s.id === 'u_s3') return { assignmentId: a.id, studentId: s.id, points: null, mark: 'M' as const }
      if (a.id === 'a7' && s.id === 'u_s5') return { assignmentId: a.id, studentId: s.id, points: null, mark: 'E' as const }
      return {
        assignmentId: a.id,
        studentId: s.id,
        points: a.id === 'a3' && i === 7 ? null : earned,
      }
    }),
  )
  const dates = ['2026-08-10', '2026-08-11', '2026-08-12', '2026-08-13', '2026-08-14']
  const attendance = dates.flatMap((date) =>
    studentUsers.map((s, i) => ({
      classId: 'c_bio',
      studentId: s.id,
      date,
      code: (i === 3 && date.endsWith('12') ? 'A' : i === 5 && date.endsWith('13') ? 'T' : 'P') as AttendanceCode,
    })),
  )

  return hydrate({
    users: [
      { id: adminId, name: 'Pat Rivera', email: 'admin@opengrade.pro', password: 'demo', role: 'admin', schoolId, schoolIds: [schoolId, 'sch_west'], lastLoginAt: '2026-08-15T12:40:00.000Z' },
      {
        id: 'u_dom_admin',
        name: 'Do McDonald',
        email: 'Domcdonald99@gmail.com',
        password: 'dom99',
        role: 'admin',
        platform: true,
        schoolId: '',
        schoolIds: [],
        lastLoginAt: '2026-08-15T13:05:00.000Z',
      },
      {
        id: 'u_fresh_admin',
        name: 'Site Owner',
        email: 'owner@opengrade.pro',
        password: 'owner99',
        role: 'admin',
        platform: true,
        schoolId: '',
        schoolIds: [],
      },
      { id: teacherId, name: 'Jordan Alsop', email: 'teacher@opengrade.pro', password: 'demo', role: 'teacher', schoolId, lastLoginAt: '2026-08-15T08:12:00.000Z' },
      { id: 'u_t2', name: 'Sam Ortiz', email: 'sortiz@opengrade.pro', password: 'demo', role: 'teacher', schoolId, lastLoginAt: '2026-08-14T16:22:00.000Z' },
      { id: 'u_parent', name: 'Alex Chen', email: 'parent@opengrade.pro', password: 'demo', role: 'parent', schoolId, childIds: ['u_s1'], lastLoginAt: '2026-08-13T19:10:00.000Z' },
      ...studentUsers.map((s, i) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        password: 'demo',
        role: 'student' as const,
        schoolId,
        lastLoginAt: i === 6 || i === 7 ? undefined : `2026-08-${String(10 + (i % 5)).padStart(2, '0')}T15:0${i}.000Z`,
      })),
    ],
    schools: [
      { id: schoolId, name: 'Opengrade Middle School', settings: defaultSchoolSettings() },
      {
        id: 'sch_west',
        name: 'Westside High',
        settings: { ...defaultSchoolSettings(), teachersCanCreateClasses: false, teachersCanManageClasses: false },
      },
    ],
    classes: classDefs.map((c) => ({
      id: c.id,
      name: c.name,
      period: c.period,
      subject: c.subject,
      schoolId,
      teacherId: c.teacherId,
      yearLabel: '2025-2026 GP 1 Quarter 1',
      website: `${c.name} class site`,
      archived: false,
      trash: false,
      alerts: c.id === 'c_bio' ? 2 : 0,
    })),
    students: studentUsers.map((s) => ({ ...s, schoolId })),
    enrollments: classDefs.flatMap((c) => studentUsers.map((s) => ({ classId: c.id, studentId: s.id }))),
    periods: [
      { id: 'mp1', schoolId, name: 'Quarter 1', kind: 'regular', start: '2025-08-18', end: '2025-10-17' },
      { id: 'mp2', schoolId, name: 'Semester 1 Average', kind: 'averaged', start: '2025-08-18', end: '2026-01-16' },
      { id: 'mpw1', schoolId: 'sch_west', name: 'Quarter 1', kind: 'regular', start: '2025-08-18', end: '2025-10-17' },
    ],
    assignments,
    scores,
    attendance,
    passages: [
      {
        id: 'p_frog',
        title: "Frog and Coyote's Race - A Native American Tale",
        grade: '3rd Grade',
        subject: 'English / Language Arts',
        paragraphs: [
          'Long ago, Frog and Coyote argued about who was faster.',
          'Coyote laughed and said Frog was too small to win a race.',
          "Frog's problem was that Coyote would never believe him without a contest.",
          'The animals marked a path through the hills and down to the river.',
          'Frog used clever teamwork with his relatives hiding along the trail, and Coyote learned not to boast.',
        ],
      },
    ],
    tests: [
      {
        id: 't1',
        classId: 'c_eng',
        name: 'Poem Terminology',
        assignedTo: 'class',
        groupIds: [],
        available: true,
        settings: defaultTestSettings(),
        questions: [
          {
            id: 'q_fitb',
            type: 'fill_blank',
            prompt: 'A comparison using like or as is a _.',
            options: ['simile'],
            passageIds: [],
            points: 1,
            autoScore: true,
            scoringType: 'perfect',
          },
          {
            id: 'q_sa',
            type: 'short_answer',
            prompt: "What is Frog's problem in this passage?",
            options: [],
            passageIds: ['p_frog'],
            points: 1,
            textLimit: 500,
            textLimitUnit: 'words',
          },
          {
            id: 'q_match',
            type: 'matching',
            prompt: 'Match the capital city with the state.',
            options: [],
            passageIds: [],
            points: 5,
            scoringType: 'additive',
            autoScore: true,
            pairs: [
              { left: 'New Mexico', right: 'Santa Fe' },
              { left: 'Nevada', right: 'Carson City' },
              { left: 'Arizona', right: 'Phoenix' },
              { left: 'California', right: 'Sacramento' },
              { left: 'Texas', right: 'Austin' },
            ],
            distractors: ['Houston'],
          },
          {
            id: 'q_inst',
            type: 'instructions',
            prompt: 'Read each item carefully. You may use the highlighter and notepad tools on the right.',
            options: [],
            passageIds: [],
            points: 0,
          },
        ],
      },
      {
        id: 't2',
        classId: 'c_bio',
        name: 'Cells Unit Test',
        assignedTo: 'class',
        groupIds: [],
        available: true,
        settings: defaultTestSettings(),
        questions: [
          {
            id: 'q1',
            type: 'multiple_choice',
            prompt: 'Which organelle makes energy?',
            options: ['Nucleus', 'Mitochondria', 'Ribosome', 'Vacuole'],
            passageIds: [],
            points: 1,
            correct: [1],
            rationale: 'Mitochondria are the site of cellular respiration.',
            standardIds: ['st_msls12'],
          },
        ],
      },
      {
        id: 't3',
        classId: 'c_write',
        name: 'Literary Terms Quiz',
        assignedTo: 'class',
        groupIds: [],
        available: true,
        settings: defaultTestSettings(),
        questions: [
          {
            id: 'q_lt1',
            type: 'multiple_choice',
            prompt: 'A comparison using like or as is a:',
            options: ['Metaphor', 'Simile', 'Hyperbole', 'Alliteration'],
            passageIds: [],
            points: 1,
            correct: [1],
            standardIds: ['st_rl84'],
          },
          {
            id: 'q_lt2',
            type: 'true_false',
            prompt: 'Theme is the time and place of a story.',
            options: ['True', 'False'],
            passageIds: [],
            points: 1,
            tfAnswer: 'False',
          },
          {
            id: 'q_lt3',
            type: 'short_answer',
            prompt: 'Give one example of imagery from your movie critique.',
            options: [],
            passageIds: [],
            points: 2,
            textLimit: 80,
            textLimitUnit: 'words',
          },
        ],
      },
      {
        id: 't_graph',
        classId: 'c_math',
        name: 'Linear Graphs',
        assignedTo: 'class',
        groupIds: [],
        available: true,
        settings: { ...defaultTestSettings(), subject: 'Math', calculator: true },
        questions: mathGraphItems(),
      },
    ],
    turnIns: [
      {
        id: 'ti1',
        classId: 'c_bio',
        assignmentId: 'a1',
        studentId: 'u_s1',
        submittedAt: '2026-08-04T16:02:00',
        note: 'Lab photos attached',
      },
    ],
    lessons: [
      {
        id: 'lp1',
        classId: 'c_bio',
        title: 'Cell Structure',
        fromTemplate: true,
        sections: [
          { heading: 'Objective', body: 'Identify organelles and their functions.' },
          { heading: 'Activities', body: 'Microscope stations and labeled diagrams.' },
        ],
        standards: ['MS-LS1-2'],
        submitted: true,
      },
    ],
    files: fileDemos(),
    groups: [
      { id: 'g1', classId: 'c_bio', name: 'Lab Group A', studentIds: ['u_s1', 'u_s2', 'u_s3', 'u_s4'] },
      { id: 'g2', classId: 'c_bio', name: 'Lab Group B', studentIds: ['u_s5', 'u_s6', 'u_s7', 'u_s8'] },
    ],
    messages: [
      {
        id: 'm1',
        fromId: teacherId,
        toId: adminId,
        subject: 'Report cards',
        body: 'Q1 report cards are ready to review.',
        at: '2026-08-12T09:14:00',
      },
      {
        id: 'm2',
        fromId: adminId,
        toId: teacherId,
        subject: 'Writing grades',
        body: 'Please finish 7th Grade Writing scores before Friday.',
        at: '2026-08-13T14:22:00',
      },
      {
        id: 'm3',
        fromId: teacherId,
        toId: 'u_s9',
        subject: 'Journal 4',
        body: 'Nice work on last week’s journal. Keep using specific examples.',
        at: '2026-08-13T16:05:00',
      },
    ],
    comments: [
      {
        id: 'cm1',
        classId: 'c_eng',
        studentId: 'u_s1',
        text: 'You have shown tremendous growth in the first quarter of 7th Grade writing.',
      },
      { id: 'cm2', classId: 'c_eng', studentId: 'u_s2', text: '' },
      { id: 'cm3', classId: 'c_bio', studentId: 'u_s4', text: 'Needs to complete missing homework.' },
    ],
    questionBank: [],
    attempts: [],
    admins: [
      { id: adminId, name: 'Pat Rivera', email: 'admin@opengrade.pro' },
      { id: 'u_dom_admin', name: 'Do McDonald', email: 'Domcdonald99@gmail.com' },
      { id: 'adm2', name: 'Kim Lee', email: 'klee@opengrade.k12' },
    ],
    behaviors: [
      {
        id: 'b1',
        schoolId,
        studentId: 'u_s4',
        classId: 'c_write',
        kind: 'incident',
        note: 'Talking during instruction',
        date: '2026-08-11',
      },
      {
        id: 'b2',
        schoolId,
        studentId: 'u_s1',
        classId: 'c_write',
        kind: 'positive',
        note: 'Helped a classmate with peer review',
        date: '2026-08-12',
      },
    ],
    events: [
      { id: 'ev1', classId: 'c_write', title: 'Movie Critique due', date: '2026-08-15' },
      { id: 'ev2', classId: 'c_bio', title: 'Microscope lab', date: '2026-08-18' },
    ],
    discussions: discussionDemos(),
    seating: [{ classId: 'c_write', order: studentUsers.map((u) => u.id) }],
    gradeSubmits: [],
    standards: {
      scaleName: 'My Scale',
      max: 5,
      mastery: 2.5,
      bands: [
        { low: 4.5, high: 5, grade: 'O Distinguished' },
        { low: 3.5, high: 4.4, grade: 'S Above Mastery' },
        { low: 0, high: 3.4, grade: 'N Mastery' },
      ],
      bank: defaultStandardsBank(),
    },
    sessionUserId: null,
    activeSchoolId: schoolId,
    activePeriodId: 'mp1',
    gradeSettings: {
      scale: [
        { letter: 'A', min: 90 },
        { letter: 'B', min: 80 },
        { letter: 'C', min: 70 },
        { letter: 'D', min: 60 },
        { letter: 'F', min: 0 },
      ],
      percentages: true,
      dropLowest: false,
      roundAverages: true,
      categories: [
        { name: 'Tests', weight: 30 },
        { name: 'Quizzes', weight: 15 },
        { name: 'Labs', weight: 15 },
        { name: 'Class Assignments', weight: 20 },
        { name: 'Writing', weight: 10 },
        { name: 'Homework', weight: 10 },
      ],
    },
  })
}

const DEMO_SCHOOL_IDS = new Set(['sch_lincoln', 'sch_riverside', 'sch_west'])

function assignedIdsFor(u: User): string[] {
  return [...new Set([u.schoolId, ...(u.schoolIds || [])].filter(Boolean))]
}

export function schoolMailDomain(schoolId?: string) {
  const sch = state.schools.find((x) => x.id === (schoolId || state.activeSchoolId))
  const slug = (sch?.name || 'school')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .replace(/(the|elementary|middle|high|school|academy|jr|senior)/g, '')
  return `${slug || 'school'}.k12`
}

export function studentEmailFor(name: string, schoolId?: string) {
  const parts = name
    .toLowerCase()
    .split(/\s+/)
    .map((p) => p.replace(/[^a-z0-9]/g, ''))
    .filter(Boolean)
  const local = parts.length >= 2 ? `${parts[0]}.${parts[parts.length - 1]}` : parts[0] || 'student'
  return `${local}@${schoolMailDomain(schoolId)}`
}

function ensureSchoolAssignments(data: AppState): AppState {
  let changed = false
  const users = data.users.map((u) => {
    if (u.schoolIds && u.schoolIds.length) return u
    if (!u.schoolId) return u
    changed = true
    return { ...u, schoolIds: [u.schoolId] }
  })
  return changed ? { ...data, users } : data
}

const DEMO_LOGIN_AT: Record<string, string> = {
  u_admin: '2026-08-15T12:40:00.000Z',
  u_dom_admin: '2026-08-15T13:05:00.000Z',
  u_teacher: '2026-08-15T08:12:00.000Z',
  u_t2: '2026-08-14T16:22:00.000Z',
  u_parent: '2026-08-13T19:10:00.000Z',
  u_s1: '2026-08-14T15:01:00.000Z',
  u_s2: '2026-08-13T15:02:00.000Z',
  u_s3: '2026-08-12T15:03:00.000Z',
  u_s4: '2026-08-11T15:04:00.000Z',
  u_s5: '2026-08-10T15:05:00.000Z',
  u_s6: '2026-08-14T15:06:00.000Z',
  u_s9: '2026-08-12T15:08:00.000Z',
  u_rv_admin: '2026-08-15T09:20:00.000Z',
  u_rv_teacher: '2026-08-15T08:40:00.000Z',
  u_rv_s1: '2026-08-14T16:01:00.000Z',
  u_rv_s2: '2026-08-13T16:02:00.000Z',
  u_rv_parent: '2026-08-14T20:15:00.000Z',
}

const RIVERSIDE_SCORES = [
  { assignmentId: 'a_rv1', studentId: 'u_rv_s1', points: 18 },
  { assignmentId: 'a_rv1', studentId: 'u_rv_s2', points: 14 },
  { assignmentId: 'a_rv1', studentId: 'u_rv_s3', points: null as number | null },
]

const RIVERSIDE_ATTENDANCE = [
  { classId: 'c_rv_math', studentId: 'u_rv_s1', date: '2026-08-14', code: 'P' as AttendanceCode },
  { classId: 'c_rv_math', studentId: 'u_rv_s2', date: '2026-08-14', code: 'P' as AttendanceCode },
  { classId: 'c_rv_math', studentId: 'u_rv_s3', date: '2026-08-14', code: 'A' as AttendanceCode },
]

function discussionDemos(): DiscussionPost[] {
  return [
    {
      id: 'd1',
      classId: 'c_write',
      byId: 'u_teacher',
      title: "What theme did you notice in this week's essay?",
      text: 'Look back at the narrative we read in class. Name one theme and point to a line that supports it. Reply to a classmate once you post.',
      at: '2026-08-10T10:00:00',
      pinned: true,
    },
    {
      id: 'd1r1',
      classId: 'c_write',
      byId: 'u_s1',
      parentId: 'd1',
      text: 'I think the theme is that teamwork beats pride. Frog only wins because his relatives help him, and Coyote learns not to boast.',
      at: '2026-08-10T16:22:00',
    },
    {
      id: 'd1r2',
      classId: 'c_write',
      byId: 'u_s2',
      parentId: 'd1',
      text: 'Same idea, Maya. The line that stuck with me is that Coyote would never believe Frog without a contest. The race is really about proving yourself without putting others down.',
      at: '2026-08-11T08:14:00',
    },
    {
      id: 'd2',
      classId: 'c_write',
      byId: 'u_teacher',
      title: 'Movie Critique — which scene should we write about?',
      text: 'For Assignment #1, pick one scene and explain how the director shows the character changing. You can disagree with each other.',
      at: '2026-08-12T09:05:00',
    },
    {
      id: 'd2r1',
      classId: 'c_write',
      byId: 'u_s3',
      parentId: 'd2',
      text: 'I want to write about the kitchen scene. The camera stays still while everyone else is moving, so you can tell she is the one who has to decide.',
      at: '2026-08-12T18:40:00',
    },
    {
      id: 'd3',
      classId: 'c_write',
      byId: 'u_s4',
      title: 'Can we use first person in the narrative essay?',
      text: 'I started in third person and it feels stiff. Is first person allowed if I keep the same events?',
      at: '2026-08-13T14:10:00',
    },
    {
      id: 'd3r1',
      classId: 'c_write',
      byId: 'u_teacher',
      parentId: 'd3',
      text: 'Yes. First person is fine for this essay. Keep the reflection at the end so we still see what the narrator learned.',
      at: '2026-08-13T15:02:00',
    },
    {
      id: 'd4',
      classId: 'c_math',
      byId: 'u_teacher',
      title: 'Integer rules — post one example',
      text: 'Write one addition or subtraction problem with integers and explain the sign of the answer. Check a classmate’s example.',
      at: '2026-08-11T11:20:00',
    },
    {
      id: 'd4r1',
      classId: 'c_math',
      byId: 'u_s6',
      parentId: 'd4',
      text: '−8 + 3 = −5 because I started at −8 and moved 3 toward zero, but I did not cross it.',
      at: '2026-08-11T19:05:00',
    },
    {
      id: 'd5',
      classId: 'c_bio',
      byId: 'u_teacher',
      title: 'Lab safety before the microscope lab',
      text: 'Post one rule you will follow on lab day. If you see a cracked slide, what do you do first?',
      at: '2026-08-14T08:30:00',
      pinned: true,
    },
    {
      id: 'd5r1',
      classId: 'c_bio',
      byId: 'u_s5',
      parentId: 'd5',
      text: 'Carry the microscope with two hands. If a slide is cracked I leave it on the tray and tell you before anyone else touches it.',
      at: '2026-08-14T17:18:00',
    },
  ]
}

function ensureDiscussionBoard(s: AppState): AppState {
  const demos = discussionDemos()
  const have = new Set(s.discussions.map((d) => d.id))
  const add = demos.filter((d) => !have.has(d.id))
  const discussions = s.discussions.map((d) => {
    if (d.id === 'd1' && !d.title) {
      return { ...d, title: "What theme did you notice in this week's essay?", pinned: true }
    }
    return d
  }).concat(add)
  const classes = s.classes.map((c) =>
    c.id === 'c_write' && c.allowDiscussionPosts == null ? { ...c, allowDiscussionPosts: true } : c,
  )
  const classChanged = classes.some((c, i) => c !== s.classes[i])
  const discChanged = add.length > 0 || discussions.some((d, i) => d !== s.discussions[i])
  if (!classChanged && !discChanged) return s
  return { ...s, discussions, classes }
}

function fileDemos(): RepoFile[] {
  return [
    {
      id: 'f1',
      name: 'Cell diagram.pdf',
      source: 'upload',
      classId: 'c_bio',
      folder: 'Handouts',
      note: 'Label the organelles before the microscope lab.',
      visibleToStudents: true,
      byId: 'u_teacher',
      at: '2026-08-04T09:00:00',
    },
    {
      id: 'f2',
      name: 'Lab rubric.docx',
      source: 'drive',
      classId: 'c_bio',
      folder: 'Rubrics',
      note: 'How the cell lab write-up is scored.',
      url: 'https://docs.google.com',
      visibleToStudents: true,
      byId: 'u_teacher',
      at: '2026-08-04T09:10:00',
    },
    {
      id: 'f3',
      name: 'District biology pack',
      source: 'repo',
      classId: 'c_bio',
      folder: 'Resources',
      note: 'Teacher-only pacing and answer keys.',
      visibleToStudents: false,
      byId: 'u_teacher',
      at: '2026-08-01T12:00:00',
    },
    {
      id: 'f_bio_link',
      name: 'HHMI BioInteractive — cells',
      source: 'link',
      classId: 'c_bio',
      folder: 'Links',
      note: 'Interactive cell models for homework.',
      url: 'https://www.biointeractive.org',
      visibleToStudents: true,
      byId: 'u_teacher',
      at: '2026-08-08T10:00:00',
    },
    {
      id: 'f_write_rubric',
      name: 'Narrative essay rubric.pdf',
      source: 'upload',
      classId: 'c_write',
      folder: 'Rubrics',
      note: 'Use this while you draft and when you peer review.',
      visibleToStudents: true,
      byId: 'u_teacher',
      at: '2026-08-11T08:30:00',
    },
    {
      id: 'f_write_model',
      name: 'Sample movie critique.pdf',
      source: 'upload',
      classId: 'c_write',
      folder: 'Handouts',
      note: 'A strong example from last year. Do not copy the plot.',
      visibleToStudents: true,
      byId: 'u_teacher',
      at: '2026-08-12T09:00:00',
    },
    {
      id: 'f_write_owl',
      name: 'Purdue OWL — academic writing',
      source: 'link',
      classId: 'c_write',
      folder: 'Links',
      note: 'Citations and paragraph structure.',
      url: 'https://owl.purdue.edu/owl/general_writing/academic_writing/index.html',
      visibleToStudents: true,
      byId: 'u_teacher',
      at: '2026-08-12T09:15:00',
    },
    {
      id: 'f_math_int',
      name: 'Integer rules handout.pdf',
      source: 'upload',
      classId: 'c_math',
      folder: 'Handouts',
      note: 'Sign rules and number-line examples.',
      visibleToStudents: true,
      byId: 'u_teacher',
      at: '2026-08-06T11:00:00',
    },
    {
      id: 'f_math_desmos',
      name: 'Desmos graphing calculator',
      source: 'link',
      classId: 'c_math',
      folder: 'Links',
      note: 'Use this to check slope and intercept.',
      url: 'https://www.desmos.com/calculator',
      visibleToStudents: true,
      byId: 'u_teacher',
      at: '2026-08-09T13:20:00',
    },
  ]
}

function ensureFileRepo(s: AppState): AppState {
  const demos = fileDemos()
  const have = new Set(s.files.map((f) => f.id))
  const add = demos.filter((f) => !have.has(f.id))
  const files = s.files.map((f) => {
    const demo = demos.find((d) => d.id === f.id)
    if (!demo) return f
    if (f.classId && f.folder) return f
    return { ...demo, ...f, classId: f.classId || demo.classId, folder: f.folder || demo.folder, note: f.note || demo.note }
  }).concat(add)
  if (!add.length && files.every((f, i) => f === s.files[i])) return s
  return { ...s, files }
}

function ensureCampusAssignments(s: AppState): AppState {
  const claimed = new Set(s.users.flatMap((u) => [...new Set([u.schoolId, ...(u.schoolIds || [])].filter(Boolean))]))
  const orphans = s.schools.map((sch) => sch.id).filter((id) => !claimed.has(id) && !DEMO_SCHOOL_IDS.has(id))
  const users = s.users.map((u) => {
    if (u.id === 'u_admin') {
      const ids = [...new Set([...(u.schoolIds || []), u.schoolId, 'sch_lincoln', 'sch_west', ...orphans].filter(Boolean))]
      if (u.schoolIds && u.schoolIds.length === ids.length && ids.every((id) => u.schoolIds!.includes(id))) return u
      return { ...u, schoolIds: ids, schoolId: u.schoolId || 'sch_lincoln' }
    }
    return u
  })
  return users.some((u, i) => u !== s.users[i]) ? { ...s, users } : s
}

function ensureStudentEmails(s: AppState): AppState {
  const domainFor = (schoolId?: string) => {
    const sch = s.schools.find((x) => x.id === schoolId)
    const slug = (sch?.name || 'opengrade')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .replace(/(the|elementary|middle|high|school|academy|jr|senior)/g, '')
    return `${slug || 'opengrade'}.k12`
  }
  let changed = false
  const students = s.students.map((st) => {
    if (!/@lincoln\.k12$/i.test(st.email)) return st
    changed = true
    return { ...st, email: `${st.email.split('@')[0]}@${domainFor(st.schoolId)}` }
  })
  const users = s.users.map((u) => {
    if (u.role !== 'student' || !/@lincoln\.k12$/i.test(u.email)) return u
    changed = true
    const st = students.find((x) => x.id === u.id)
    return { ...u, email: st?.email || u.email.replace(/lincoln\.k12$/i, domainFor(u.schoolId)) }
  })
  return changed ? { ...s, students, users } : s
}

function hydrate(s: AppState): AppState {
  return ensureStudentEmails(
    ensureCampusAssignments(
      ensureFileRepo(
        ensureDiscussionBoard(
          ensureGraphDemo(
            ensureCampusChartData(
              ensureSchoolAssignments(injectSiteAdmin(ensureRiverside(injectParccBank(injectReleasedMath(s))))),
            ),
          ),
        ),
      ),
    ),
  )
}

let state: AppState = load()
const listeners = new Set<() => void>()

export function injectSiteAdmin(s: AppState): AppState {
  const empties = [
    {
      id: 'u_dom_admin',
      name: 'Do McDonald',
      email: 'Domcdonald99@gmail.com',
      password: 'dom99',
      role: 'admin' as const,
      platform: true,
      schoolId: '',
      schoolIds: [] as string[],
    },
    {
      id: 'u_fresh_admin',
      name: 'Site Owner',
      email: 'owner@opengrade.pro',
      password: 'owner99',
      role: 'admin' as const,
      platform: true,
      schoolId: '',
      schoolIds: [] as string[],
    },
  ]
  let users = s.users
  let admins = s.admins
  for (const account of empties) {
    const needle = account.email.toLowerCase()
    const existing = users.find((u) => u.id === account.id || u.email.toLowerCase() === needle)
    const own = (existing?.schoolIds || []).filter((id) => !DEMO_SCHOOL_IDS.has(id))
    const next = {
      ...account,
      id: existing?.id || account.id,
      schoolIds: own,
      schoolId: own[0] || '',
    }
    if (!existing) {
      users = [...users, next]
    } else if (
      existing.password !== next.password ||
      existing.role !== 'admin' ||
      existing.platform !== true ||
      existing.email !== next.email ||
      existing.schoolId !== next.schoolId ||
      (existing.schoolIds || []).some((id) => DEMO_SCHOOL_IDS.has(id)) ||
      (existing.schoolIds || []).length !== next.schoolIds.length
    ) {
      users = users.map((u) => (u.id === existing.id ? { ...u, ...next } : u))
    }
    if (!admins.some((a) => a.id === next.id || a.email.toLowerCase() === needle)) {
      admins = [...admins, { id: next.id, name: next.name, email: next.email }]
    }
  }
  if (users === s.users && admins === s.admins) return s
  return { ...s, users, admins }
}

export function ensureRiverside(s: AppState): AppState {
  const campusId = 'sch_riverside'
  if (s.schools.some((sch) => sch.id === campusId)) return s
  const teacherId = 'u_rv_teacher'
  const adminId = 'u_rv_admin'
  const students = [
    { id: 'u_rv_s1', name: 'Riley Park', email: 'riley.park@riverside.k12', studentCode: 'RV-2101' },
    { id: 'u_rv_s2', name: 'Kai Mensah', email: 'kai.mensah@riverside.k12', studentCode: 'RV-2102' },
    { id: 'u_rv_s3', name: 'Nora Blake', email: 'nora.blake@riverside.k12', studentCode: 'RV-2103' },
  ]
  return {
    ...s,
    schools: [...s.schools, { id: campusId, name: 'Riverside Elementary', settings: defaultSchoolSettings() }],
    users: [
      ...s.users,
      { id: adminId, name: 'Casey Nguyen', email: 'admin.riverside@opengrade.pro', password: 'demo', role: 'admin', schoolId: campusId, schoolIds: [campusId], lastLoginAt: DEMO_LOGIN_AT.u_rv_admin },
      { id: teacherId, name: 'Morgan Hale', email: 'teacher.riverside@opengrade.pro', password: 'demo', role: 'teacher', schoolId: campusId, lastLoginAt: DEMO_LOGIN_AT.u_rv_teacher },
      {
        id: 'u_rv_parent',
        name: 'Jamie Park',
        email: 'parent.riverside@opengrade.pro',
        password: 'demo',
        role: 'parent',
        schoolId: campusId,
        childIds: ['u_rv_s1'],
        lastLoginAt: DEMO_LOGIN_AT.u_rv_parent,
      },
      ...students.map((st, i) => ({
        id: st.id,
        name: st.name,
        email: st.email,
        password: 'demo',
        role: 'student' as const,
        schoolId: campusId,
        lastLoginAt: i === 2 ? undefined : DEMO_LOGIN_AT[st.id],
      })),
    ],
    admins: [...s.admins, { id: adminId, name: 'Casey Nguyen', email: 'admin.riverside@opengrade.pro' }],
    students: [...s.students, ...students.map((st) => ({ ...st, schoolId: campusId }))],
    classes: [
      ...s.classes,
      {
        id: 'c_rv_math',
        schoolId: campusId,
        name: '4th Grade Math',
        period: '1',
        subject: 'Math',
        teacherId,
        yearLabel: '2025-2026',
        website: '',
        archived: false,
        trash: false,
        alerts: 0,
        gradeLevel: '4th Grade',
      },
    ],
    enrollments: [...s.enrollments, ...students.map((st) => ({ classId: 'c_rv_math', studentId: st.id }))],
    periods: [
      ...s.periods,
      { id: 'mp_rv1', schoolId: campusId, name: 'Quarter 1', kind: 'regular', start: '2025-08-18', end: '2025-10-17' },
      { id: 'mp_rv2', schoolId: campusId, name: 'Semester 1 Average', kind: 'averaged', start: '2025-08-18', end: '2026-01-16' },
    ],
    assignments: [
      ...s.assignments,
      { id: 'a_rv1', classId: 'c_rv_math', name: 'Place Value Quiz', category: 'Quizzes', points: 20, date: '2026-08-12' },
    ],
    scores: [...s.scores, ...RIVERSIDE_SCORES],
    attendance: [...s.attendance, ...RIVERSIDE_ATTENDANCE],
  }
}

function ensureCampusChartData(s: AppState): AppState {
  let next = s
  let changed = false

  const users = next.users.map((u) => {
    if (u.lastLoginAt || !(u.id in DEMO_LOGIN_AT)) return u
    changed = true
    return { ...u, lastLoginAt: DEMO_LOGIN_AT[u.id] }
  })
  if (changed) next = { ...next, users }

  if (next.assignments.some((a) => a.id === 'a_rv1') && !next.scores.some((sc) => sc.assignmentId === 'a_rv1')) {
    next = { ...next, scores: [...next.scores, ...RIVERSIDE_SCORES] }
    changed = true
  }

  if (next.classes.some((c) => c.id === 'c_rv_math') && !next.attendance.some((a) => a.classId === 'c_rv_math')) {
    next = { ...next, attendance: [...next.attendance, ...RIVERSIDE_ATTENDANCE] }
    changed = true
  }

  if (next.schools.some((sch) => sch.id === 'sch_riverside') && !next.users.some((u) => u.id === 'u_rv_parent')) {
    next = {
      ...next,
      users: [
        ...next.users,
        {
          id: 'u_rv_parent',
          name: 'Jamie Park',
          email: 'parent.riverside@opengrade.pro',
          password: 'demo',
          role: 'parent',
          schoolId: 'sch_riverside',
          childIds: ['u_rv_s1'],
          lastLoginAt: DEMO_LOGIN_AT.u_rv_parent,
        },
      ],
    }
    changed = true
  }

  return changed ? next : s
}

function mathGraphItems(): Question[] {
  return [
    {
      id: 'q_drop1',
      type: 'dropdown',
      prompt:
        'The graph of g(x) is shown. Determine which transformations were performed on the graph of f(x) = x² to create g(x).\n\nFirst, f(x) was [*reflected over the x-axis|reflected over the y-axis|shifted left].\nThe result was then [*shifted down 3 units|shifted up 3 units|shifted right 2 units].',
      options: ['reflected over the x-axis', 'shifted down 3 units'],
      passageIds: [],
      points: 2,
      autoScore: true,
      standardIds: ['st_8eeb5'],
      graph: {
        xmin: -9,
        xmax: 9,
        ymin: -9,
        ymax: 9,
        step: 1,
        snap: true,
        mode: 'view',
        pointCount: 0,
        answer: [],
        guides: [
          { kind: 'curve', x1: 0, y1: 0, a: -0.25, b: 0, c: 1, color: '#1f5f8b', label: 'g(x)' },
          { kind: 'point', x1: -4, y1: -3, color: '#1f5f8b', showCoords: true },
          { kind: 'point', x1: 0, y1: 1, color: '#1f5f8b', showCoords: true },
          { kind: 'point', x1: 2, y1: 0, color: '#1f5f8b', showCoords: true },
        ],
      },
    },
    {
      id: 'q_graph1',
      type: 'graph',
      prompt:
        'Let f(x) = x. The graph of g(x) is shifted up two units from the graph of f(x) = x and three times as steep as f(x).\n\nPlot two points to create a line that represents g(x). The coordinates of the points must be integers.',
      options: [],
      passageIds: [],
      points: 2,
      autoScore: true,
      standardIds: ['st_8eeb5'],
      graph: SAMPLE_GRAPH_SPEC,
    },
    {
      id: 'q_nline',
      type: 'number_line',
      prompt: 'Graph the solutions to | (1/8)x − 1/4 | = 1/2. Plot each solution on the number line.',
      options: [],
      passageIds: [],
      points: 2,
      autoScore: true,
      standardIds: ['st_8eec7'],
      numberLine: { min: -10, max: 10, step: 1, snap: true, maxPoints: 2, answer: [-2, 6] },
    },
    {
      id: 'q_cplx',
      type: 'equation',
      prompt: 'One solution to a quadratic equation is −16 − 8i√35. Create an expression to represent the other solution.',
      options: ['−16+8i«s:35»'],
      passageIds: [],
      points: 1,
      autoScore: true,
    },
  ]
}

function ensureGraphDemo(s: AppState): AppState {
  const items = mathGraphItems()
  const existing = s.tests.find((t) => t.id === 't_graph')
  if (!existing) {
    return {
      ...s,
      tests: [
        ...s.tests,
        {
          id: 't_graph',
          classId: 'c_math',
          name: 'Linear Graphs',
          assignedTo: 'class',
          groupIds: [],
          available: true,
          settings: { ...defaultTestSettings(), subject: 'Math', calculator: true },
          questions: items,
        },
      ],
    }
  }
  const have = new Set(existing.questions.map((q) => q.id))
  const add = items.filter((q) => !have.has(q.id))
  if (!add.length) return s
  return {
    ...s,
    tests: s.tests.map((t) => (t.id === 't_graph' ? { ...t, questions: [...t.questions, ...add] } : t)),
  }
}

export function isPlatformAdmin(userId?: string) {
  const u = userId ? state.users.find((x) => x.id === userId) : sessionUser()
  return !!(u && u.role === 'admin' && u.platform)
}

export function schoolsForUser(userId?: string) {
  const u = userId ? state.users.find((x) => x.id === userId) : sessionUser()
  if (!u) return []
  const ids = new Set(assignedIdsFor(u))
  return state.schools.filter((sch) => ids.has(sch.id))
}

export function periodsForSchool(schoolId?: string) {
  const sid = schoolId || state.activeSchoolId
  return state.periods.filter((p) => p.schoolId === sid)
}

export function ensureReleasedMath() {
  const next = hydrate(state)
  if (next === state) return
  state = next
  emit()
}

function stripRemovedApps(data: AppState): AppState {
  const allowed = new Set<string>([
    'calendar',
    'attendance',
    'assignments',
    'roster',
    'groups',
    'lessons',
    'turnins',
    'tests',
    'reports',
    'discussions',
    'comments',
    'files',
    'seating',
    'submit',
    'behavior',
  ])
  let changed = false
  const classes = data.classes.map((c) => {
    if (!c.apps) return c
    const apps = c.apps.filter((id) => allowed.has(id)) as ClassAppId[]
    if (apps.length === c.apps.length) return c
    changed = true
    return { ...c, apps }
  })
  return changed ? { ...data, classes } : data
}

function ensureStandardsBank(data: AppState): AppState {
  let next = data
  if (!next.standards?.bank) {
    next = {
      ...next,
      standards: {
        ...next.standards,
        bank: defaultStandardsBank(),
      },
    }
  }
  if (!next.questionBank) next = { ...next, questionBank: [] }
  return next
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      const stripped = ensureStandardsBank(stripRemovedApps(parsed))
      const next = hydrate(stripped)
      if (next !== parsed) localStorage.setItem(KEY, JSON.stringify(next))
      return next
    }
  } catch {
    /* ignore */
  }
  return seed()
}

function emit() {
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach((l) => l())
}

export function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function getState() {
  return state
}

function sessionUser() {
  return state.users.find((u) => u.id === state.sessionUserId)
}

function isStaff() {
  const role = sessionUser()?.role
  return role === 'admin' || role === 'teacher'
}

export function resetDemo() {
  state = seed()
  emit()
}

export function login(email: string, password: string) {
  const needle = email.trim().toLowerCase()
  const u = state.users.find((x) => x.email.toLowerCase() === needle && x.password === password)
  if (!u) return false
  const ids = assignedIdsFor(u)
  const active = ids.includes(u.schoolId) ? u.schoolId : ids[0] || ''
  state = {
    ...state,
    sessionUserId: u.id,
    activeSchoolId: active,
    users: state.users.map((x) => (x.id === u.id ? { ...x, lastLoginAt: new Date().toISOString() } : x)),
  }
  emit()
  return true
}

export function logout() {
  state = { ...state, sessionUserId: null }
  emit()
}

export function setSchool(id: string) {
  const me = sessionUser()
  if (!me) return
  const allowed = schoolsForUser(me.id).some((sch) => sch.id === id)
  if (!allowed) return
  const firstPeriod = periodsForSchool(id)[0]
  state = { ...state, activeSchoolId: id, activePeriodId: firstPeriod?.id || state.activePeriodId }
  emit()
}

export function setPeriod(id: string) {
  state = { ...state, activePeriodId: id }
  emit()
}

export function createSchool(
  name: string,
  extra?: {
    city?: string
    level?: string
    yearLabel?: string
    periodSet?: 'defaults' | 'q1'
    assignSelf?: boolean
  },
) {
  const me = sessionUser()
  if (!me || me.role !== 'admin') return ''
  const sid = id('sch')
  const year = new Date().getFullYear()
  const school: School = {
    id: sid,
    name,
    settings: defaultSchoolSettings(),
    city: extra?.city,
    level: extra?.level,
    yearLabel: extra?.yearLabel,
  }
  const periods =
    extra?.periodSet === 'q1'
      ? [{ id: id('mp'), schoolId: sid, name: 'Quarter 1', kind: 'regular' as const, start: `${year}-08-18`, end: `${year}-10-17` }]
      : [
          { id: id('mp'), schoolId: sid, name: 'Quarter 1', kind: 'regular' as const, start: `${year}-08-18`, end: `${year}-10-17` },
          {
            id: id('mp'),
            schoolId: sid,
            name: 'Semester 1 Average',
            kind: 'averaged' as const,
            start: `${year}-08-18`,
            end: `${year + 1}-01-16`,
          },
        ]
  const assignSelf = extra?.assignSelf !== false
  const users = state.users.map((u) => {
    if (u.id !== me.id || !assignSelf) return u
    const schoolIds = [...new Set([...(u.schoolIds || []), u.schoolId, sid].filter(Boolean))]
    return { ...u, schoolIds, schoolId: u.schoolId || sid }
  })
  state = {
    ...state,
    schools: [...state.schools, school],
    periods: [...state.periods, ...periods],
    users,
    activeSchoolId: sid,
  }
  emit()
  return sid
}

export function updateSchool(schoolId: string, patch: Partial<Pick<School, 'name' | 'city' | 'level' | 'yearLabel'>>) {
  const me = sessionUser()
  if (!me || me.role !== 'admin') return
  if (!schoolsForUser(me.id).some((sch) => sch.id === schoolId)) return
  state = {
    ...state,
    schools: state.schools.map((sch) => (sch.id === schoolId ? { ...sch, ...patch } : sch)),
  }
  emit()
}

export function updateSchoolSettings(schoolId: string, patch: Partial<SchoolSettings>) {
  state = {
    ...state,
    schools: state.schools.map((sch) =>
      sch.id === schoolId ? { ...sch, settings: { ...defaultSchoolSettings(), ...sch.settings, ...patch } } : sch,
    ),
  }
  emit()
}

export function schoolSettings(schoolId?: string): SchoolSettings {
  const sch = state.schools.find((x) => x.id === (schoolId || state.activeSchoolId))
  return { ...defaultSchoolSettings(), ...sch?.settings }
}

export function updateClass(classId: string, patch: Partial<Klass>) {
  if (!isStaff()) return
  state = {
    ...state,
    classes: state.classes.map((c) => (c.id === classId ? { ...c, ...patch } : c)),
  }
  emit()
}

export function createTeacher(name: string, email: string, schoolId?: string) {
  const tid = id('u_t')
  state = {
    ...state,
    users: [
      ...state.users,
      {
        id: tid,
        name,
        email,
        password: 'demo',
        role: 'teacher',
        schoolId: schoolId || state.activeSchoolId,
      },
    ],
  }
  emit()
  return tid
}

export function createClass(
  input: {
    name: string
    period: string
    subject: string
    teacherId?: string
    schoolId?: string
    yearLabel?: string
    gradeLevel?: string
    gradingPeriod?: string
    sortStudents?: Klass['sortStudents']
    nameOrder?: Klass['nameOrder']
    allowStudentMessageTeacher?: boolean
    allowDiscussionPosts?: boolean
    allowStudentMessageEachOther?: boolean
    gradebookConfig?: Klass['gradebookConfig']
    scale?: Klass['scale']
    apps?: Klass['apps']
  },
) {
  if (!isStaff()) return ''
  const klass: Klass = {
    id: id('c'),
    schoolId: input.schoolId || state.activeSchoolId,
    name: input.name,
    period: input.period,
    subject: input.subject,
    teacherId: input.teacherId || state.sessionUserId || 'u_teacher',
    yearLabel: input.yearLabel || '2025-2026 GP 1',
    website: `${input.name} class site`,
    archived: false,
    trash: false,
    alerts: 0,
    gradeLevel: input.gradeLevel,
    gradingPeriod: input.gradingPeriod,
    sortStudents: input.sortStudents || 'last',
    nameOrder: input.nameOrder || 'first_last',
    allowStudentMessageTeacher: input.allowStudentMessageTeacher !== false,
    allowDiscussionPosts: !!input.allowDiscussionPosts,
    allowStudentMessageEachOther: !!input.allowStudentMessageEachOther,
    gradebookConfig: input.gradebookConfig || 'classic',
    scale: input.scale,
    apps: input.apps,
  }
  state = { ...state, classes: [...state.classes, klass] }
  emit()
  return klass.id
}

export function assignTeacher(classId: string, teacherId: string) {
  state = {
    ...state,
    classes: state.classes.map((c) => (c.id === classId ? { ...c, teacherId } : c)),
  }
  emit()
}

export function classesForUser(userId: string) {
  const u = state.users.find((x) => x.id === userId)
  if (!u) return []
  const active = state.classes.filter((c) => !c.trash && !c.archived)
  if (u.role === 'admin') {
    const allowed = new Set(schoolsForUser(u.id).map((sch) => sch.id))
    const sid = allowed.has(state.activeSchoolId) ? state.activeSchoolId : [...allowed][0]
    return active.filter((c) => c.schoolId === sid)
  }
  if (u.role === 'teacher') {
    const allowed = new Set(assignedIdsFor(u))
    return active.filter((c) => c.teacherId === u.id && allowed.has(c.schoolId))
  }
  if (u.role === 'student') {
    const ids = state.enrollments.filter((e) => e.studentId === u.id).map((e) => e.classId)
    return active.filter((c) => ids.includes(c.id))
  }
  const kids = u.childIds || []
  const ids = state.enrollments.filter((e) => kids.includes(e.studentId)).map((e) => e.classId)
  return active.filter((c) => ids.includes(c.id))
}

export function unreadFor(userId: string) {
  return state.messages.filter((m) => m.toId === userId).length
}

export function archiveClass(classId: string, archived: boolean) {
  if (!isStaff()) return
  state = {
    ...state,
    classes: state.classes.map((c) => (c.id === classId ? { ...c, archived } : c)),
  }
  emit()
}

export function addStudent(name: string, email: string, classId?: string) {
  const sid = id('u_s')
  const schoolId = state.activeSchoolId
  const mail = email.trim() || studentEmailFor(name, schoolId)
  const prefix = schoolMailDomain(schoolId).replace(/\.k12$/, '').slice(0, 2).toUpperCase() || 'OG'
  const student = {
    id: sid,
    schoolId,
    name,
    email: mail,
    studentCode: `${prefix}-${Math.floor(1000 + Math.random() * 8000)}`,
  }
  state = {
    ...state,
    students: [...state.students, student],
    users: [
      ...state.users,
      { id: sid, name, email: mail, password: 'demo', role: 'student', schoolId },
    ],
    enrollments: classId
      ? [...state.enrollments, { classId, studentId: sid }]
      : state.enrollments,
  }
  emit()
}

export function enrollStudent(classId: string, studentId: string) {
  if (state.enrollments.some((e) => e.classId === classId && e.studentId === studentId)) return
  state = { ...state, enrollments: [...state.enrollments, { classId, studentId }] }
  emit()
}

export function importRosterCsv(classId: string, csv: string) {
  const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const start = lines[0]?.toLowerCase().includes('name') ? 1 : 0
  for (const line of lines.slice(start)) {
    const [name, email] = line.split(',').map((x) => x.trim())
    if (name) addStudent(name, email || studentEmailFor(name), classId)
  }
}

export function studentsInClass(classId: string) {
  const ids = state.enrollments.filter((e) => e.classId === classId).map((e) => e.studentId)
  return state.students.filter((st) => ids.includes(st.id))
}

export function updateAssignment(assignmentId: string, patch: Partial<Assignment>) {
  if (!isStaff()) return
  patchAssignment(assignmentId, patch)
}

function patchAssignment(assignmentId: string, patch: Partial<Assignment>) {
  state = {
    ...state,
    assignments: state.assignments.map((a) => (a.id === assignmentId ? { ...a, ...patch } : a)),
  }
  emit()
}

export function deleteAssignment(assignmentId: string) {
  if (!isStaff()) return
  state = {
    ...state,
    assignments: state.assignments.filter((a) => a.id !== assignmentId),
    scores: state.scores.filter((s) => s.assignmentId !== assignmentId),
  }
  emit()
}

export function addTest(classId: string, name: string, settings?: TestSettings) {
  if (!isStaff()) return ''
  const t: Test = {
    id: id('t'),
    classId,
    name,
    assignedTo: 'class',
    groupIds: [],
    questions: [],
    settings: { ...defaultTestSettings(), ...settings },
    available: true,
  }
  state = { ...state, tests: [...state.tests, t] }
  emit()
  return t.id
}

export function testAccess(test: Test): 'open' | 'closed' | 'scheduled' | 'ended' | 'bank' {
  if (test.bank && !test.classId) return 'bank'
  if (test.available === false) return 'closed'
  const now = Date.now()
  if (test.openAt) {
    const t = Date.parse(test.openAt)
    if (!Number.isNaN(t) && now < t) return 'scheduled'
  }
  if (test.closeAt) {
    const t = Date.parse(test.closeAt)
    if (!Number.isNaN(t) && now > t) return 'ended'
  }
  return 'open'
}

export function testAccessLabel(test: Test) {
  const code = testAccess(test)
  if (code === 'open') return 'Open'
  if (code === 'closed') return 'Closed'
  if (code === 'bank') return test.itemBank || 'In Test Bank'
  if (code === 'scheduled') return test.openAt ? `Opens ${fmtWhen(test.openAt)}` : 'Scheduled'
  return test.closeAt ? `Closed ${fmtWhen(test.closeAt)}` : 'Closed'
}

function fmtWhen(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export function updateTest(testId: string, patch: Partial<AppState['tests'][0]>) {
  if (!isStaff()) return
  state = { ...state, tests: state.tests.map((t) => (t.id === testId ? { ...t, ...patch } : t)) }
  emit()
}

export function assignBankTest(testId: string, classId: string) {
  if (!isStaff()) return ''
  const src = state.tests.find((t) => t.id === testId)
  if (!src) return ''
  const already = state.tests.find((t) => t.copiedFrom === src.id && t.classId === classId && !t.bank)
  if (already) return already.id
  const copy: Test = {
    ...JSON.parse(JSON.stringify(src)) as Test,
    id: id('t'),
    classId,
    bank: false,
    copiedFrom: src.id,
    assignedTo: 'class',
    available: true,
    groupIds: [],
  }
  state = { ...state, tests: [...state.tests, copy] }
  emit()
  return copy.id
}

export function bankTests() {
  return state.tests.filter((t) => t.bank && !t.classId)
}

export function testsForClass(classId: string, role?: string) {
  if (role === 'student' || role === 'parent') {
    return state.tests.filter((t) => t.classId === classId && !t.bank)
  }
  return state.tests.filter((t) => t.classId === classId || (t.bank && !t.classId))
}

export function deleteTest(testId: string) {
  if (!isStaff()) return
  state = {
    ...state,
    tests: state.tests.filter((t) => t.id !== testId),
    attempts: state.attempts.filter((a) => a.testId !== testId),
  }
  emit()
}

export function parseTimeLimitMinutes(limit?: string) {
  if (!limit || limit === 'None') return 0
  const n = parseInt(limit, 10)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function saveAttempt(
  testId: string,
  studentId: string,
  patch: {
    answers?: Record<string, string>
    drops?: Record<string, string>
    review?: Record<string, boolean>
    submitted?: boolean
    timedOut?: boolean
  },
) {
  const me = sessionUser()
  if (!me) return
  if (me.role === 'parent') return
  if (me.role === 'student' && me.id !== studentId) return
  const prev = state.attempts.find((a) => a.testId === testId && a.studentId === studentId)
  if (me.role === 'student' && prev?.submitted) return
  const timedOut = !!(patch.timedOut || prev?.timedOut)
  const next = {
    id: prev?.id || id('att'),
    testId,
    studentId,
    answers: patch.answers ?? prev?.answers ?? {},
    drops: patch.drops ?? prev?.drops ?? {},
    review: patch.review ?? prev?.review ?? {},
    submitted: patch.submitted ?? prev?.submitted ?? false,
    submittedAt: patch.submitted ? new Date().toISOString() : prev?.submittedAt,
    earned: prev?.earned,
    possible: prev?.possible,
    questionScores: prev?.questionScores,
    startedAt: prev?.startedAt || new Date().toISOString(),
    timedOut,
  }
  if (next.submitted) {
    const totals = scoreAttempt(testId, next)
    next.questionScores = totals.questionScores
    next.earned = totals.earned
    next.possible = totals.possible
  }
  let messages = state.messages
  if (next.submitted && timedOut && !prev?.timedOut) {
    const note = timeExpiredMessage(testId, studentId)
    if (note) messages = [...messages, note]
  }
  state = {
    ...state,
    attempts: [...state.attempts.filter((a) => !(a.testId === testId && a.studentId === studentId)), next],
    messages,
  }
  emit()
  const test = state.tests.find((t) => t.id === testId)
  const post = test?.settings?.postToGradebook !== false
  if (next.submitted && post) postTestScoreToGradebook(testId, studentId)
}

function timeExpiredMessage(testId: string, studentId: string) {
  const test = state.tests.find((t) => t.id === testId)
  const klass = state.classes.find((c) => c.id === test?.classId)
  if (!test || !klass?.teacherId) return null
  const student = state.users.find((u) => u.id === studentId)
  const subject = `Ran out of time: ${test.name}`
  if (state.messages.some((m) => m.toId === klass.teacherId && m.fromId === studentId && m.subject === subject)) {
    return null
  }
  return {
    id: id('m'),
    fromId: studentId,
    toId: klass.teacherId,
    subject,
    body: `${student?.name || 'A student'} ran out of time on ${test.name} in ${klass.name}. The test was submitted automatically with whatever answers were entered.`,
    at: new Date().toISOString(),
  }
}

export function scoreQuestion(
  q: AppState['tests'][0]['questions'][0],
  answers: Record<string, string>,
  drops: Record<string, string>,
): number | null {
  if (q.type === 'instructions') return 0
  if (q.type === 'essay' || q.type === 'short_answer' || q.type === 'file_upload') {
    return null
  }
  if (q.type === 'true_false') {
    return answers[q.id] === (q.tfAnswer || 'True') ? q.points : 0
  }
  if (q.type === 'multiple_choice') {
    const idx = q.options.findIndex((o) => o === answers[q.id])
    return (q.correct || []).includes(idx) ? q.points : 0
  }
  if (q.type === 'multiple_select') {
    const picked = (answers[q.id] || '').split('|').filter(Boolean)
    const correctOpts = (q.correct || []).map((i) => q.options[i])
    if (q.scoringType === 'additive' && correctOpts.length) {
      const hits = picked.filter((p) => correctOpts.includes(p)).length
      const extra = picked.filter((p) => !correctOpts.includes(p)).length
      return Math.max(0, Math.round(((hits - extra) / correctOpts.length) * q.points * 10) / 10)
    }
    const ok = picked.length === correctOpts.length && picked.every((p) => correctOpts.includes(p))
    return ok ? q.points : 0
  }
  if (q.type === 'matching') {
    const pairs = q.pairs || []
    if (!pairs.length) return 0
    const hits = pairs.filter((p) => drops[p.left] === p.right).length
    if (q.scoringType === 'additive') return Math.round((hits / pairs.length) * q.points * 10) / 10
    return hits === pairs.length ? q.points : 0
  }
  if (q.type === 'fill_blank') {
    if (q.autoScore === false) return null
    const given = (answers[q.id] || '').split('|')
    const norm = (s: string) => (q.caseSensitive ? s.trim() : s.trim().toLowerCase())
    const keys = q.options || []
    if (!keys.length) return 0
    const hits = keys.filter((opt, i) => norm(given[i] || '') === norm(opt)).length
    if (q.scoringType === 'additive') return Math.round((hits / keys.length) * q.points * 10) / 10
    return hits === keys.length ? q.points : 0
  }
  if (q.type === 'cloze') {
    if (q.autoScore === false) return null
    const keys = [...(q.prompt.match(/\[([^\]]*)\]/g) || [])].map((x) => x.slice(1, -1))
    const given = (answers[q.id] || '').split('|')
    const norm = (s: string) => (q.caseSensitive ? s.trim() : s.trim().toLowerCase())
    if (!keys.length) return 0
    const hits = keys.filter((opt, i) => norm(given[i] || '') === norm(opt)).length
    if (q.scoringType === 'additive') return Math.round((hits / keys.length) * q.points * 10) / 10
    return hits === keys.length ? q.points : 0
  }
  if (q.type === 'bucketing' || q.type === 'image_labels') {
    const pairs = q.pairs || []
    if (!pairs.length) return 0
    const hits = pairs.filter((p) => drops[p.left] === p.right).length
    if (q.scoringType === 'additive') return Math.round((hits / pairs.length) * q.points * 10) / 10
    return hits === pairs.length ? q.points : 0
  }
  if (q.type === 'ordering') {
    const given = (answers[q.id] || '').split('|')
    const ok = q.options.length > 0 && q.options.every((o, i) => given[i] === o)
    return ok ? q.points : 0
  }
  if (q.type === 'grid_in' || q.type === 'equation') {
    const want = (q.options[0] || '').trim()
    const got = (answers[q.id] || '').trim()
    if (!want) return 0
    if (got === want || equationPlain(got) === equationPlain(want)) return q.points
    const wn = equationNumeric(want) ?? Number(want)
    const gn = equationNumeric(got) ?? Number(got)
    if (Number.isFinite(wn) && Number.isFinite(gn) && Math.abs(wn - gn) < 1e-6) return q.points
    return 0
  }
  if (q.type === 'graph') {
    if (q.autoScore === false) return null
    return scoreGraph(q.graph || defaultGraphSpec(), answers[q.id] || '') ? q.points : 0
  }
  if (q.type === 'dropdown') {
    if (q.autoScore === false) return null
    const keys = dropdownTokens(q.prompt)
      .filter((p): p is Extract<typeof p, { kind: 'drop' }> => p.kind === 'drop')
      .map((p, i) => (q.options[i] || p.correct))
    const given = (answers[q.id] || '').split('|')
    if (!keys.length) return 0
    const hits = keys.filter((want, i) => (given[i] || '').trim() === want.trim()).length
    if (q.scoringType === 'additive') return Math.round((hits / keys.length) * q.points * 10) / 10
    return hits === keys.length ? q.points : 0
  }
  if (q.type === 'number_line') {
    if (q.autoScore === false) return null
    return scoreNumberLine(q.numberLine || defaultNumberLine(), answers[q.id] || '') ? q.points : 0
  }
  return null
}

export function scoreTest(testId: string, answers: Record<string, string>, drops: Record<string, string>) {
  return scoreAttempt(testId, { answers, drops, questionScores: {} })
}

export function scoreAttempt(
  testId: string,
  attempt: {
    answers: Record<string, string>
    drops: Record<string, string>
    questionScores?: Record<string, number>
  },
) {
  const test = state.tests.find((t) => t.id === testId)
  if (!test) return { earned: 0, possible: 0, pending: 0, questionScores: {} as Record<string, number> }
  const questionScores: Record<string, number> = { ...(attempt.questionScores || {}) }
  let earned = 0
  let possible = 0
  let pending = 0
  for (const q of test.questions) {
    if (q.type === 'instructions') continue
    possible += q.points
    if (questionScores[q.id] !== undefined) {
      earned += questionScores[q.id]
      continue
    }
    const sc = scoreQuestion(q, attempt.answers, attempt.drops)
    if (sc === null) {
      pending += 1
      continue
    }
    questionScores[q.id] = sc
    earned += sc
  }
  return {
    earned: Math.round(earned * 10) / 10,
    possible,
    pending,
    questionScores,
  }
}

export function questionAwarded(q: Question, attempt: Pick<TestAttempt, 'answers' | 'drops' | 'questionScores'>) {
  if (q.type === 'instructions') return 0
  if (attempt.questionScores && attempt.questionScores[q.id] !== undefined) return attempt.questionScores[q.id]
  return scoreQuestion(q, attempt.answers, attempt.drops)
}

export function postTestScoreToGradebook(testId: string, studentId: string) {
  const test = state.tests.find((t) => t.id === testId)
  const attempt = state.attempts.find((a) => a.testId === testId && a.studentId === studentId)
  if (!test || !attempt) return
  const possible = attempt.possible ?? scoreTest(testId, attempt.answers, attempt.drops).possible
  const earned = attempt.earned ?? scoreTest(testId, attempt.answers, attempt.drops).earned
  let asg = state.assignments.find((a) => a.testId === testId)
  if (!asg) {
    writeAssignment(test.classId, test.name, 'Tests', possible || 1, { testId })
    asg = state.assignments.find((a) => a.testId === testId)
  } else if (asg.points !== possible && possible) {
    patchAssignment(asg.id, { points: possible, name: test.name })
  }
  if (asg) writeScore(asg.id, studentId, earned)
}

export function addTestToGradebook(testId: string) {
  if (!isStaff()) return
  const test = state.tests.find((t) => t.id === testId)
  if (!test || !test.classId) return
  if (state.assignments.some((a) => a.testId === testId)) return
  const possible = test.questions.reduce((n, q) => (q.type === 'instructions' ? n : n + q.points), 0)
  writeAssignment(test.classId, test.name, 'Tests', possible || 1, { testId })
  state = {
    ...state,
    tests: state.tests.map((t) =>
      t.id === testId
        ? { ...t, settings: { ...defaultTestSettings(), ...t.settings, postToGradebook: true } }
        : t,
    ),
  }
  emit()
  for (const att of state.attempts.filter((a) => a.testId === testId && a.submitted)) {
    postTestScoreToGradebook(testId, att.studentId)
  }
}

export function setAttemptScore(testId: string, studentId: string, earned: number) {
  if (!isStaff()) return
  const attempt = state.attempts.find((a) => a.testId === testId && a.studentId === studentId)
  if (!attempt) return
  state = {
    ...state,
    attempts: state.attempts.map((a) =>
      a.testId === testId && a.studentId === studentId ? { ...a, earned } : a,
    ),
  }
  emit()
  const test = state.tests.find((t) => t.id === testId)
  if (test?.settings?.postToGradebook !== false) postTestScoreToGradebook(testId, studentId)
}

export function setQuestionScore(testId: string, studentId: string, questionId: string, points: number) {
  if (!isStaff()) return
  const attempt = state.attempts.find((a) => a.testId === testId && a.studentId === studentId)
  if (!attempt) return
  const pts = Math.round(Math.max(0, points) * 10) / 10
  const questionScores = { ...(attempt.questionScores || {}), [questionId]: pts }
  const totals = scoreAttempt(testId, { ...attempt, questionScores })
  state = {
    ...state,
    attempts: state.attempts.map((a) =>
      a.testId === testId && a.studentId === studentId
        ? { ...a, questionScores: totals.questionScores, earned: totals.earned, possible: totals.possible }
        : a,
    ),
  }
  emit()
  const test = state.tests.find((t) => t.id === testId)
  if (test?.settings?.postToGradebook !== false) postTestScoreToGradebook(testId, studentId)
}

export function addAssignment(
  classId: string,
  name: string,
  category: string,
  points: number,
  extra?: { testId?: string; extraCredit?: boolean; standardIds?: string[] },
) {
  if (!isStaff()) return
  writeAssignment(classId, name, category, points, extra)
}

function writeAssignment(
  classId: string,
  name: string,
  category: string,
  points: number,
  extra?: { testId?: string; extraCredit?: boolean; standardIds?: string[] },
) {
  const a: Assignment = {
    id: id('a'),
    classId,
    name,
    category,
    points,
    date: new Date().toISOString().slice(0, 10),
    testId: extra?.testId,
    extraCredit: extra?.extraCredit,
    standardIds: extra?.standardIds,
  }
  const students = state.enrollments.filter((e) => e.classId === classId).map((e) => e.studentId)
  state = {
    ...state,
    assignments: [...state.assignments, a],
    scores: [
      ...state.scores,
      ...students.map((studentId) => ({ assignmentId: a.id, studentId, points: null })),
    ],
  }
  emit()
}

export function copyAssignment(assignmentId: string, toClassId?: string) {
  if (!isStaff()) return
  const src = state.assignments.find((a) => a.id === assignmentId)
  if (!src) return
  addAssignment(toClassId || src.classId, `${src.name} (copy)`, src.category, src.points, {
    extraCredit: src.extraCredit,
    standardIds: src.standardIds,
  })
}

export function setScore(assignmentId: string, studentId: string, points: number | null) {
  if (!isStaff()) return
  writeScore(assignmentId, studentId, points)
}

function writeScore(assignmentId: string, studentId: string, points: number | null) {
  const prev = state.scores.find((s) => s.assignmentId === assignmentId && s.studentId === studentId)
  const rest = state.scores.filter((s) => !(s.assignmentId === assignmentId && s.studentId === studentId))
  state = { ...state, scores: [...rest, { assignmentId, studentId, points, mark: undefined, comment: prev?.comment }] }
  emit()
}

export function setScoreRaw(assignmentId: string, studentId: string, raw: string) {
  if (!isStaff()) return
  const prev = state.scores.find((s) => s.assignmentId === assignmentId && s.studentId === studentId)
  const rest = state.scores.filter((s) => !(s.assignmentId === assignmentId && s.studentId === studentId))
  const t = raw.trim()
  const up = t.toUpperCase()
  if (up === 'E' || up === 'M') {
    state = { ...state, scores: [...rest, { assignmentId, studentId, points: null, mark: up, comment: prev?.comment }] }
    emit()
    return
  }
  if (t === '') {
    state = { ...state, scores: [...rest, { assignmentId, studentId, points: null, comment: prev?.comment }] }
    emit()
    return
  }
  if (Number.isNaN(Number(t))) return
  state = {
    ...state,
    scores: [...rest, { assignmentId, studentId, points: Number(t), comment: prev?.comment }],
  }
  emit()
}

export function setScoreComment(assignmentId: string, studentId: string, comment: string) {
  if (!isStaff()) return
  const prev = state.scores.find((s) => s.assignmentId === assignmentId && s.studentId === studentId)
  const rest = state.scores.filter((s) => !(s.assignmentId === assignmentId && s.studentId === studentId))
  state = {
    ...state,
    scores: [...rest, { assignmentId, studentId, points: prev?.points ?? null, mark: prev?.mark, comment }],
  }
  emit()
}

export function setAttendance(classId: string, studentId: string, date: string, code: AttendanceCode) {
  if (!isStaff()) return
  const rest = state.attendance.filter(
    (a) => !(a.classId === classId && a.studentId === studentId && a.date === date),
  )
  state = { ...state, attendance: [...rest, { classId, studentId, date, code }] }
  emit()
}

export function addMarkingPeriod(name: string, kind: AppState['periods'][0]['kind']) {
  state = {
    ...state,
    periods: [
      ...state.periods,
      {
        id: id('mp'),
        schoolId: state.activeSchoolId,
        name,
        kind,
        start: new Date().toISOString().slice(0, 10),
        end: new Date().toISOString().slice(0, 10),
      },
    ],
  }
  emit()
}

export function deleteMarkingPeriod(pid: string) {
  state = { ...state, periods: state.periods.filter((p) => p.id !== pid) }
  emit()
}

export function addQuestion(testId: string, type: QuestionType, prompt: string, sectionId?: string) {
  if (!isStaff()) return ''
  const q: Question = {
    id: id('q'),
    type,
    prompt,
    options:
      type === 'true_false'
        ? ['True', 'False']
        : type === 'multiple_choice' || type === 'multiple_select'
          ? ['', '', '', '']
          : type === 'ordering' || type === 'image_labels'
            ? ['', '']
            : type === 'grid_in' || type === 'equation'
              ? ['']
              : type === 'bucketing'
                ? ['Bucket A', 'Bucket B']
                : [],
    correct: [],
    tfAnswer: type === 'true_false' ? 'True' : undefined,
    passageIds: [],
    points: type === 'instructions' ? 0 : 1,
    textLimit: 500,
    textLimitUnit: 'words',
    scoringType: 'perfect',
    autoScore: type === 'fill_blank' || type === 'matching' || type === 'cloze' || type === 'ordering' || type === 'grid_in' || type === 'equation' || type === 'bucketing' || type === 'image_labels' || type === 'graph' || type === 'dropdown' || type === 'number_line',
    graph: type === 'graph' ? defaultGraphSpec() : undefined,
    numberLine: type === 'number_line' ? defaultNumberLine() : undefined,
    pairs:
      type === 'matching'
        ? [{ left: '', right: '' }]
        : type === 'bucketing'
          ? [{ left: '', right: 'Bucket A' }]
          : type === 'image_labels'
            ? [
                { left: '1', right: '' },
                { left: '2', right: '' },
              ]
            : undefined,
    distractors: type === 'matching' ? [''] : undefined,
    imageUrl: type === 'image_labels' ? '' : undefined,
    sectionId,
  }
  state = {
    ...state,
    tests: state.tests.map((t) => {
      if (t.id !== testId) return t
      const sid = sectionId || t.sections?.[t.sections.length - 1]?.id
      return { ...t, questions: [...t.questions, { ...q, sectionId: sid }] }
    }),
  }
  emit()
  return q.id
}

export function deleteQuestion(testId: string, questionId: string) {
  if (!isStaff()) return
  state = {
    ...state,
    tests: state.tests.map((t) =>
      t.id === testId ? { ...t, questions: t.questions.filter((q) => q.id !== questionId) } : t,
    ),
  }
  emit()
}

export function updateQuestion(testId: string, questionId: string, patch: Partial<Question>) {
  if (!isStaff()) return
  state = {
    ...state,
    tests: state.tests.map((t) =>
      t.id === testId
        ? { ...t, questions: t.questions.map((q) => (q.id === questionId ? { ...q, ...patch } : q)) }
        : t,
    ),
  }
  emit()
}

export function addTestSection(testId: string, name?: string) {
  if (!isStaff()) return ''
  const test = state.tests.find((t) => t.id === testId)
  if (!test) return ''
  let sections = [...(test.sections || [])]
  let questions = test.questions
  if (!sections.length) {
    const first: TestSection = { id: id('sec'), name: 'Section 1', intro: '' }
    sections = [first]
    questions = questions.map((q) => ({ ...q, sectionId: q.sectionId || first.id }))
    if (!test.questions.length) {
      state = {
        ...state,
        tests: state.tests.map((t) => (t.id === testId ? { ...t, sections, questions } : t)),
      }
      emit()
      return first.id
    }
  }
  const next: TestSection = {
    id: id('sec'),
    name: name || `Section ${sections.length + 1}`,
    intro: '',
  }
  sections = [...sections, next]
  state = {
    ...state,
    tests: state.tests.map((t) => (t.id === testId ? { ...t, sections, questions } : t)),
  }
  emit()
  return next.id
}

export function updateTestSection(testId: string, sectionId: string, patch: Partial<TestSection>) {
  if (!isStaff()) return
  state = {
    ...state,
    tests: state.tests.map((t) =>
      t.id === testId
        ? { ...t, sections: (t.sections || []).map((s) => (s.id === sectionId ? { ...s, ...patch } : s)) }
        : t,
    ),
  }
  emit()
}

export function deleteTestSection(testId: string, sectionId: string) {
  if (!isStaff()) return
  state = {
    ...state,
    tests: state.tests.map((t) => {
      if (t.id !== testId) return t
      const sections = (t.sections || []).filter((s) => s.id !== sectionId)
      return {
        ...t,
        sections,
        questions: t.questions
          .filter((q) => q.sectionId !== sectionId)
          .map((q) => (sections.length ? q : { ...q, sectionId: undefined })),
      }
    }),
  }
  emit()
}

export function questionsForSection(test: Test, sectionId?: string) {
  if (!test.sections?.length) return test.questions
  if (!sectionId) return test.questions.filter((q) => !q.sectionId)
  return test.questions.filter((q) => q.sectionId === sectionId)
}

export function moveQuestion(testId: string, from: number, to: number) {
  if (!isStaff()) return
  state = {
    ...state,
    tests: state.tests.map((t) => {
      if (t.id !== testId) return t
      const questions = [...t.questions]
      if (from < 0 || to < 0 || from >= questions.length || to >= questions.length || from === to) return t
      const [item] = questions.splice(from, 1)
      questions.splice(to, 0, item)
      return { ...t, questions }
    }),
  }
  emit()
}

export function linkPassage(testId: string, questionId: string, passageId: string) {
  const t = state.tests.find((x) => x.id === testId)
  const q = t?.questions.find((x) => x.id === questionId)
  if (!q) return
  const ids = q.passageIds.includes(passageId) ? q.passageIds : [...q.passageIds, passageId]
  updateQuestion(testId, questionId, { passageIds: ids })
}

export function unlinkPassage(testId: string, questionId: string, passageId: string) {
  const t = state.tests.find((x) => x.id === testId)
  const q = t?.questions.find((x) => x.id === questionId)
  if (!q) return
  updateQuestion(testId, questionId, { passageIds: q.passageIds.filter((id) => id !== passageId) })
}

export function addPassage(input: {
  title: string
  grade: string
  subject: string
  paragraphs: string[]
  author?: string
  source?: string
  genre?: string
  imageUrl?: string
}) {
  const pid = id('p')
  state = {
    ...state,
    passages: [
      ...state.passages,
      {
        id: pid,
        title: input.title.trim() || 'Untitled passage',
        grade: input.grade,
        subject: input.subject,
        paragraphs: input.paragraphs.map((p) => p.trim()).filter(Boolean),
        author: input.author?.trim() || undefined,
        source: input.source?.trim() || undefined,
        genre: input.genre?.trim() || undefined,
        imageUrl: input.imageUrl || undefined,
      },
    ],
  }
  emit()
  return pid
}

export function updatePassage(passageId: string, patch: Partial<import('./types').Passage>) {
  if (!isStaff()) return
  state = {
    ...state,
    passages: state.passages.map((p) => (p.id === passageId ? { ...p, ...patch } : p)),
  }
  emit()
}

export function setComment(classId: string, studentId: string, text: string) {
  if (!isStaff()) return
  const existing = state.comments.find((c) => c.classId === classId && c.studentId === studentId)
  if (existing) {
    state = {
      ...state,
      comments: state.comments.map((c) => (c.id === existing.id ? { ...c, text } : c)),
    }
  } else {
    state = { ...state, comments: [...state.comments, { id: id('cm'), classId, studentId, text }] }
  }
  emit()
}

export function createTest(classId: string, name: string) {
  state = {
    ...state,
    tests: [...state.tests, { id: id('t'), classId, name, assignedTo: 'class', groupIds: [], questions: [], available: true }],
  }
  emit()
}

export function createTurnIn(
  classId: string,
  assignmentId: string,
  studentId: string,
  note: string,
  files?: { name: string; mime: string; dataUrl: string }[],
) {
  const me = sessionUser()
  if (!me) return
  if (me.role === 'parent') return
  if (me.role === 'student' && me.id !== studentId) return
  state = {
    ...state,
    turnIns: [
      ...state.turnIns,
      {
        id: id('ti'),
        classId,
        assignmentId,
        studentId,
        submittedAt: new Date().toISOString(),
        note,
        files: files?.length ? files : undefined,
      },
    ],
  }
  emit()
}

export function updateUser(userId: string, patch: Partial<AppState['users'][0]>) {
  state = {
    ...state,
    users: state.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)),
  }
  emit()
}

export function updateStudent(studentId: string, patch: Partial<AppState['students'][0]>) {
  state = {
    ...state,
    students: state.students.map((st) => (st.id === studentId ? { ...st, ...patch } : st)),
    users: state.users.map((u) =>
      u.id === studentId ? { ...u, name: patch.name ?? u.name, email: patch.email ?? u.email } : u,
    ),
  }
  emit()
}

export function unenrollStudent(classId: string, studentId: string) {
  state = {
    ...state,
    enrollments: state.enrollments.filter((e) => !(e.classId === classId && e.studentId === studentId)),
  }
  emit()
}

export function deleteStudent(studentId: string) {
  state = {
    ...state,
    students: state.students.filter((st) => st.id !== studentId),
    users: state.users.filter((u) => u.id !== studentId),
    enrollments: state.enrollments.filter((e) => e.studentId !== studentId),
    scores: state.scores.filter((sc) => sc.studentId !== studentId),
  }
  emit()
}

export function renameSchool(schoolId: string, name: string) {
  updateSchool(schoolId, { name })
}

export function updateLesson(lessonId: string, patch: Partial<AppState['lessons'][0]>) {
  state = { ...state, lessons: state.lessons.map((l) => (l.id === lessonId ? { ...l, ...patch } : l)) }
  emit()
}

export function deleteLesson(lessonId: string) {
  state = { ...state, lessons: state.lessons.filter((l) => l.id !== lessonId) }
  emit()
}

export function updateGroup(groupId: string, patch: Partial<AppState['groups'][0]>) {
  state = { ...state, groups: state.groups.map((g) => (g.id === groupId ? { ...g, ...patch } : g)) }
  emit()
}

export function deleteGroup(groupId: string) {
  state = { ...state, groups: state.groups.filter((g) => g.id !== groupId) }
  emit()
}

export function toggleGroupStudent(groupId: string, studentId: string) {
  state = {
    ...state,
    groups: state.groups.map((g) => {
      if (g.id !== groupId) return g
      const has = g.studentIds.includes(studentId)
      return { ...g, studentIds: has ? g.studentIds.filter((id) => id !== studentId) : [...g.studentIds, studentId] }
    }),
  }
  emit()
}

export function renameFile(fileId: string, name: string) {
  if (!isStaff()) return
  state = { ...state, files: state.files.map((f) => (f.id === fileId ? { ...f, name } : f)) }
  emit()
}

export function updateFile(fileId: string, patch: Partial<AppState['files'][0]>) {
  if (!isStaff()) return
  state = { ...state, files: state.files.map((f) => (f.id === fileId ? { ...f, ...patch } : f)) }
  emit()
}

export function deleteFile(fileId: string) {
  if (!isStaff()) return
  state = { ...state, files: state.files.filter((f) => f.id !== fileId) }
  emit()
}

export function updatePeriod(periodId: string, patch: Partial<AppState['periods'][0]>) {
  state = { ...state, periods: state.periods.map((p) => (p.id === periodId ? { ...p, ...patch } : p)) }
  emit()
}

export function updateAdmin(adminId: string, patch: Partial<AppState['admins'][0]>) {
  state = {
    ...state,
    admins: state.admins.map((a) => (a.id === adminId ? { ...a, ...patch } : a)),
    users: state.users.map((u) =>
      u.id === adminId ? { ...u, name: patch.name ?? u.name, email: patch.email ?? u.email } : u,
    ),
  }
  emit()
}

export function deleteComment(commentId: string) {
  state = { ...state, comments: state.comments.filter((c) => c.id !== commentId) }
  emit()
}

export function trashClass(classId: string, trash = true) {
  if (!isStaff()) return
  state = {
    ...state,
    classes: state.classes.map((c) => (c.id === classId ? { ...c, trash } : c)),
  }
  emit()
}

export function deleteSchool(schoolId: string) {
  const me = sessionUser()
  if (!me || me.role !== 'admin') return
  if (!schoolsForUser(me.id).some((sch) => sch.id === schoolId)) return
  if (state.schools.length <= 1) return
  const next = state.schools.find((s) => s.id !== schoolId)
  if (!next) return
  state = {
    ...state,
    schools: state.schools.filter((s) => s.id !== schoolId),
    activeSchoolId: state.activeSchoolId === schoolId ? next.id : state.activeSchoolId,
  }
  emit()
}

export function deleteTeacher(teacherId: string) {
  state = { ...state, users: state.users.filter((u) => u.id !== teacherId) }
  emit()
}

export function deleteMessage(messageId: string) {
  state = { ...state, messages: state.messages.filter((m) => m.id !== messageId) }
  emit()
}

export function deleteTurnIn(turnInId: string) {
  const me = sessionUser()
  const row = state.turnIns.find((t) => t.id === turnInId)
  if (!me || !row) return
  if (!isStaff() && row.studentId !== me.id) return
  state = { ...state, turnIns: state.turnIns.filter((t) => t.id !== turnInId) }
  emit()
}

export function addBehavior(
  studentId: string,
  kind: 'incident' | 'positive',
  note: string,
  classId?: string,
) {
  if (!isStaff()) return
  state = {
    ...state,
    behaviors: [
      ...state.behaviors,
      {
        id: id('b'),
        schoolId: state.activeSchoolId,
        studentId,
        classId,
        kind,
        note,
        date: new Date().toISOString().slice(0, 10),
      },
    ],
  }
  emit()
}

export function updateBehavior(noteId: string, patch: Partial<AppState['behaviors'][0]>) {
  state = {
    ...state,
    behaviors: state.behaviors.map((b) => (b.id === noteId ? { ...b, ...patch } : b)),
  }
  emit()
}

export function deleteBehavior(noteId: string) {
  state = { ...state, behaviors: state.behaviors.filter((b) => b.id !== noteId) }
  emit()
}

export function addEvent(classId: string, title: string, date: string) {
  if (!isStaff()) return
  state = { ...state, events: [...state.events, { id: id('ev'), classId, title, date }] }
  emit()
}

export function updateEvent(eventId: string, patch: Partial<AppState['events'][0]>) {
  if (!isStaff()) return
  state = { ...state, events: state.events.map((e) => (e.id === eventId ? { ...e, ...patch } : e)) }
  emit()
}

export function deleteEvent(eventId: string) {
  if (!isStaff()) return
  state = { ...state, events: state.events.filter((e) => e.id !== eventId) }
  emit()
}

export function addDiscussion(classId: string, text: string, extra?: { title?: string; parentId?: string }) {
  const me = sessionUser()
  if (!me || me.role === 'parent') return
  const parent = extra?.parentId ? state.discussions.find((d) => d.id === extra.parentId) : undefined
  if (extra?.parentId && !parent) return
  if (parent?.locked && !isStaff()) return
  if (!extra?.parentId && me.role === 'student') {
    const klass = state.classes.find((c) => c.id === classId)
    if (!klass?.allowDiscussionPosts) return
  }
  state = {
    ...state,
    discussions: [
      ...state.discussions,
      {
        id: id('d'),
        classId,
        byId: me.id,
        text,
        at: new Date().toISOString(),
        title: extra?.title,
        parentId: extra?.parentId,
      },
    ],
  }
  emit()
}

export function updateDiscussion(
  postId: string,
  patch: string | { text?: string; title?: string; pinned?: boolean; locked?: boolean },
) {
  const me = sessionUser()
  const post = state.discussions.find((d) => d.id === postId)
  if (!me || !post) return
  const next = typeof patch === 'string' ? { text: patch } : patch
  const staff = isStaff()
  if (!staff && me.id !== post.byId) return
  if (!staff && (next.pinned !== undefined || next.locked !== undefined)) return
  state = {
    ...state,
    discussions: state.discussions.map((d) =>
      d.id === postId
        ? {
            ...d,
            ...next,
            updatedAt: next.text !== undefined || next.title !== undefined ? new Date().toISOString() : d.updatedAt,
          }
        : d,
    ),
  }
  emit()
}

export function deleteDiscussion(postId: string) {
  const me = sessionUser()
  const post = state.discussions.find((d) => d.id === postId)
  if (!me || !post) return
  if (!isStaff() && me.id !== post.byId) return
  state = {
    ...state,
    discussions: state.discussions.filter((d) => d.id !== postId && d.parentId !== postId),
  }
  emit()
}

export function setSeating(classId: string, order: string[]) {
  const rest = state.seating.filter((x) => x.classId !== classId)
  state = { ...state, seating: [...rest, { classId, order }] }
  emit()
}

export function submitClassGrades(classId: string, submitted: boolean) {
  const periodId = state.activePeriodId
  const rest = state.gradeSubmits.filter((g) => !(g.classId === classId && g.periodId === periodId))
  state = {
    ...state,
    gradeSubmits: [
      ...rest,
      { classId, periodId, submitted, at: submitted ? new Date().toISOString() : undefined },
    ],
  }
  emit()
}

export function updateStandards(patch: Partial<AppState['standards']>) {
  state = { ...state, standards: { ...state.standards, ...patch } }
  emit()
}

export function addStandard(input: { code: string; description: string; subject: string; grade: string }) {
  if (!isStaff()) return
  const code = input.code.trim()
  if (!code) return
  const item: StandardItem = {
    id: id('st'),
    code,
    description: input.description.trim(),
    subject: input.subject,
    grade: input.grade,
  }
  updateStandards({ bank: [...(state.standards.bank || []), item] })
}

export function updateStandard(standardId: string, patch: Partial<StandardItem>) {
  if (!isStaff()) return
  updateStandards({
    bank: (state.standards.bank || []).map((s) => (s.id === standardId ? { ...s, ...patch } : s)),
  })
}

export function deleteStandard(standardId: string) {
  if (!isStaff()) return
  state = {
    ...state,
    standards: {
      ...state.standards,
      bank: (state.standards.bank || []).filter((s) => s.id !== standardId),
    },
    assignments: state.assignments.map((a) => ({
      ...a,
      standardIds: a.standardIds?.filter((id) => id !== standardId),
    })),
    tests: state.tests.map((t) => ({
      ...t,
      questions: t.questions.map((q) => ({
        ...q,
        standardIds: q.standardIds?.filter((id) => id !== standardId),
      })),
    })),
  }
  emit()
}

export function standardLabels(ids?: string[]) {
  const bank = state.standards.bank || []
  return (ids || [])
    .map((id) => bank.find((s) => s.id === id)?.code)
    .filter(Boolean)
    .join(', ')
}

export function copyQuestionToTest(fromTestId: string, questionId: string, toTestId: string, sectionId?: string) {
  if (!isStaff()) return ''
  const srcTest = state.tests.find((t) => t.id === fromTestId)
  const src = srcTest?.questions.find((q) => q.id === questionId)
  const dest = state.tests.find((t) => t.id === toTestId)
  if (!src || !dest) return ''
  return appendQuestionCopy(src, toTestId, sectionId)
}

export function copyBankQuestionToTest(bankQuestionId: string, toTestId: string, sectionId?: string) {
  if (!isStaff()) return ''
  const src = (state.questionBank || []).find((q) => q.id === bankQuestionId)
  if (!src) return ''
  return appendQuestionCopy(src, toTestId, sectionId)
}

function appendQuestionCopy(src: Question, toTestId: string, sectionId?: string) {
  const dest = state.tests.find((t) => t.id === toTestId)
  if (!dest) return ''
  const q: Question = {
    ...src,
    id: id('q'),
    sectionId: sectionId || dest.sections?.[dest.sections.length - 1]?.id || src.sectionId,
    standardIds: [...(src.standardIds || [])],
    options: [...(src.options || [])],
    passageIds: [...(src.passageIds || [])],
    pairs: src.pairs?.map((p) => ({ ...p })),
    distractors: src.distractors ? [...src.distractors] : undefined,
    choiceImages: src.choiceImages ? [...src.choiceImages] : undefined,
    correct: src.correct ? [...src.correct] : undefined,
  }
  state = {
    ...state,
    tests: state.tests.map((t) => (t.id === toTestId ? { ...t, questions: [...t.questions, q] } : t)),
  }
  emit()
  return q.id
}

export function renameCategory(oldName: string, newName: string) {
  if (!newName.trim()) return
  state = {
    ...state,
    gradeSettings: {
      ...state.gradeSettings,
      categories: state.gradeSettings.categories.map((c) =>
        c.name === oldName ? { ...c, name: newName } : c,
      ),
    },
    assignments: state.assignments.map((a) => (a.category === oldName ? { ...a, category: newName } : a)),
  }
  emit()
}

export function addCategory(name: string, weight = 0) {
  if (state.gradeSettings.categories.some((c) => c.name === name)) return
  updateSettings({
    categories: [...state.gradeSettings.categories, { name, weight }],
  })
}

export function deleteCategory(name: string) {
  updateSettings({
    categories: state.gradeSettings.categories.filter((c) => c.name !== name),
  })
}

export function linkParent(studentId: string, name: string, email: string) {
  const existing = state.users.find((u) => u.role === 'parent' && u.email === email)
  if (existing) {
    updateUser(existing.id, { childIds: [...new Set([...(existing.childIds || []), studentId])] })
    return
  }
  const pid = id('u_p')
  state = {
    ...state,
    users: [
      ...state.users,
      {
        id: pid,
        name,
        email,
        password: 'demo',
        role: 'parent',
        schoolId: state.activeSchoolId,
        childIds: [studentId],
      },
    ],
  }
  emit()
}

export function unlinkParent(parentId: string, studentId: string) {
  const u = state.users.find((x) => x.id === parentId)
  if (!u) return
  updateUser(parentId, { childIds: (u.childIds || []).filter((id) => id !== studentId) })
}

export function markAllPresent(classId: string, date: string) {
  if (!isStaff()) return
  const ids = state.enrollments.filter((e) => e.classId === classId).map((e) => e.studentId)
  let next = state.attendance.filter((a) => !(a.classId === classId && a.date === date))
  next = [...next, ...ids.map((studentId) => ({ classId, studentId, date, code: 'P' as const }))]
  state = { ...state, attendance: next }
  emit()
}

export function addLesson(
  classId: string,
  input: {
    title: string
    date?: string
    fromTemplate?: boolean
    duration?: string
    period?: string
    sections: { heading: string; body: string }[]
    standards?: string[]
    submitted?: boolean
    shareWithStudents?: boolean
  },
) {
  if (!isStaff()) return
  state = {
    ...state,
    lessons: [
      ...state.lessons,
      {
        id: id('lp'),
        classId,
        title: input.title,
        fromTemplate: !!input.fromTemplate,
        sections: input.sections.length ? input.sections : [{ heading: 'Notes', body: '' }],
        standards: input.standards || [],
        submitted: !!input.submitted,
        date: input.date || new Date().toISOString().slice(0, 10),
        period: input.period,
        duration: input.duration,
        shareWithStudents: input.shareWithStudents,
      },
    ],
  }
  emit()
}

export function addGroups(
  classId: string,
  items: { name: string; studentIds: string[]; visibleToStudents?: boolean }[],
) {
  if (!isStaff()) return
  if (!items.length) return
  state = {
    ...state,
    groups: [
      ...state.groups,
      ...items.map((g) => ({
        id: id('g'),
        classId,
        name: g.name,
        studentIds: g.studentIds,
        visibleToStudents: g.visibleToStudents,
      })),
    ],
  }
  emit()
}

export function addGroup(classId: string, name: string, studentIds: string[] = []) {
  addGroups(classId, [{ name, studentIds }])
}

export function addAdmin(name: string, email: string) {
  const me = sessionUser()
  const schoolIds = me && me.role === 'admin' ? assignedIdsFor(me) : [state.activeSchoolId].filter(Boolean)
  const aid = id('adm')
  state = {
    ...state,
    admins: [...state.admins, { id: aid, name, email }],
    users: [
      ...state.users,
      {
        id: aid,
        name,
        email: email || `${name.split(' ')[0].toLowerCase()}@opengrade.pro`,
        password: 'demo',
        role: 'admin',
        schoolId: schoolIds[0] || '',
        schoolIds,
      },
    ],
  }
  emit()
}

export function dropAdmin(idToDrop: string) {
  state = {
    ...state,
    admins: state.admins.filter((a) => a.id !== idToDrop),
    users: state.users.filter((u) => u.id !== idToDrop || u.role !== 'admin' || u.id === state.sessionUserId),
  }
  emit()
}

export function addMessage(toId: string, subject: string, body: string) {
  state = {
    ...state,
    messages: [
      ...state.messages,
      {
        id: id('m'),
        fromId: state.sessionUserId || 'u_teacher',
        toId,
        subject,
        body,
        at: new Date().toISOString(),
      },
    ],
  }
  emit()
}

export function addFile(input: {
  name: string
  source: RepoFile['source']
  classId?: string
  note?: string
  folder?: string
  mime?: string
  dataUrl?: string
  url?: string
  visibleToStudents?: boolean
  size?: number
}) {
  if (!isStaff()) return
  const me = sessionUser()
  state = {
    ...state,
    files: [
      ...state.files,
      {
        id: id('f'),
        name: input.name,
        source: input.source,
        classId: input.classId,
        note: input.note || '',
        folder: input.folder || (input.source === 'link' || input.source === 'drive' ? 'Links' : 'Handouts'),
        mime: input.mime,
        dataUrl: input.dataUrl,
        url: input.url,
        visibleToStudents: input.visibleToStudents !== false,
        byId: me?.id,
        at: new Date().toISOString(),
        size: input.size,
      },
    ],
  }
  emit()
}

export function updateSettings(patch: Partial<AppState['gradeSettings']>) {
  state = { ...state, gradeSettings: { ...state.gradeSettings, ...patch } }
  emit()
}

export function assignmentAverage(assignmentId: string) {
  const a = state.assignments.find((x) => x.id === assignmentId)
  if (!a) return null
  const rows = state.scores.filter((s) => s.assignmentId === assignmentId && s.mark !== 'E')
  if (!rows.length) return null
  const sum = rows.reduce((n, s) => n + (s.mark === 'M' ? 0 : s.points ?? 0), 0)
  return { avg: Math.round((sum / rows.length) * 10) / 10, possible: a.points }
}

export function letterFor(pct: number, klass?: { scale?: { letter: string; min: number }[] }) {
  const scale = klass?.scale?.length ? klass.scale : state.gradeSettings.scale
  const row = [...scale].sort((a, b) => b.min - a.min).find((s) => pct >= s.min)
  return row?.letter ?? 'F'
}

export function studentAverage(classId: string, studentId: string) {
  const asg = state.assignments.filter((a) => a.classId === classId)
  let earned = 0
  let possible = 0
  const byCat = new Map<string, { e: number; p: number }>()
  for (const a of asg) {
    const sc = state.scores.find((s) => s.assignmentId === a.id && s.studentId === studentId)
    if (sc?.mark === 'E') continue
    if (sc?.mark === 'M') {
      if (!a.extraCredit) {
        possible += a.points
        const cur = byCat.get(a.category) || { e: 0, p: 0 }
        cur.p += a.points
        byCat.set(a.category, cur)
      }
      continue
    }
    if (sc?.points == null) continue
    earned += sc.points
    possible += a.extraCredit ? 0 : a.points
    const cur = byCat.get(a.category) || { e: 0, p: 0 }
    cur.e += sc.points
    cur.p += a.extraCredit ? 0 : a.points
    byCat.set(a.category, cur)
  }
  if (!possible) return null
  if (state.gradeSettings.categories.length) {
    let wsum = 0
    let acc = 0
    for (const cat of state.gradeSettings.categories) {
      const c = byCat.get(cat.name)
      if (!c || !c.p) continue
      acc += (c.e / c.p) * cat.weight
      wsum += cat.weight
    }
    if (wsum) {
      const pct = (acc / wsum) * 100
      return state.gradeSettings.roundAverages ? Math.round(pct) : Math.round(pct * 10) / 10
    }
  }
  const pct = (earned / possible) * 100
  return state.gradeSettings.roundAverages ? Math.round(pct) : Math.round(pct * 10) / 10
}

export function attendanceCounts(classId: string, studentId: string) {
  const rows = state.attendance.filter((a) => a.classId === classId && a.studentId === studentId)
  const counts = { P: 0, A: 0, T: 0, E: 0, total: rows.length }
  for (const r of rows) counts[r.code] += 1
  return counts
}

export function missingAssignments(classId: string, studentId: string) {
  return state.assignments.filter((a) => {
    if (a.classId !== classId || a.extraCredit) return false
    const sc = state.scores.find((x) => x.assignmentId === a.id && x.studentId === studentId)
    return !sc || (sc.points == null && !sc.mark)
  })
}

export function schoolDashboardStats(schoolId: string) {
  const classes = state.classes.filter((c) => c.schoolId === schoolId && !c.trash && !c.archived)
  const classIds = new Set(classes.map((c) => c.id))
  const students = state.students.filter((st) => st.schoolId === schoolId)
  const studentIds = new Set(students.map((st) => st.id))
  const teachers = state.users.filter(
    (u) => u.role === 'teacher' && !u.archived && (u.schoolId === schoolId || u.schoolIds?.includes(schoolId)),
  )
  const admins = state.users.filter(
    (u) => u.role === 'admin' && (u.schoolId === schoolId || u.schoolIds?.includes(schoolId)),
  )
  const parents = state.users.filter(
    (u) => u.role === 'parent' && (u.childIds || []).some((id) => studentIds.has(id)),
  )

  const loggedStudents = students.filter((st) => {
    const u = state.users.find((x) => x.id === st.id)
    if (u?.lastLoginAt) return true
    return state.attempts.some((a) => a.studentId === st.id)
  }).length
  const neverStudents = Math.max(0, students.length - loggedStudents)

  const bands = { succeeding: 0, struggling: 0, failing: 0, none: 0 }
  for (const st of students) {
    const avgs = classes
      .filter((c) => state.enrollments.some((e) => e.classId === c.id && e.studentId === st.id))
      .map((c) => studentAverage(c.id, st.id))
      .filter((n): n is number => n != null)
    if (!avgs.length) {
      bands.none += 1
      continue
    }
    const avg = avgs.reduce((a, b) => a + b, 0) / avgs.length
    if (avg >= 80) bands.succeeding += 1
    else if (avg >= 60) bands.struggling += 1
    else bands.failing += 1
  }

  let missing = 0
  let recorded = 0
  for (const a of state.assignments.filter((x) => classIds.has(x.classId) && !x.extraCredit)) {
    const roster = state.enrollments.filter((e) => e.classId === a.classId).map((e) => e.studentId)
    for (const sid of roster) {
      const sc = state.scores.find((x) => x.assignmentId === a.id && x.studentId === sid)
      if (!sc || (sc.points == null && !sc.mark)) missing += 1
      else recorded += 1
    }
  }

  const loggedParents = parents.filter((u) => !!u.lastLoginAt).length

  const today = new Date().toISOString().slice(0, 10)
  let attRows = state.attendance.filter((a) => classIds.has(a.classId) && a.date === today)
  if (!attRows.length) {
    const dates = [...new Set(state.attendance.filter((a) => classIds.has(a.classId)).map((a) => a.date))].sort()
    const latest = dates[dates.length - 1]
    if (latest) attRows = state.attendance.filter((a) => classIds.has(a.classId) && a.date === latest)
  }
  const att = { P: 0, A: 0, T: 0, E: 0, date: attRows[0]?.date || today }
  for (const r of attRows) att[r.code] += 1

  return {
    students: students.length,
    teachers: teachers.length,
    admins: admins.length,
    classes: classes.length,
    parents: parents.length,
    loggedStudents,
    neverStudents,
    bands,
    missing,
    recorded,
    loggedParents,
    neverParents: Math.max(0, parents.length - loggedParents),
    attendance: att,
  }
}

export { id }
