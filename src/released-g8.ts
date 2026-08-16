import type { AppState, Klass, Question, Test } from './types'

export const DEMO_DENIM_EMAIL = 'demo@denim.com'
export const DEMO_DENIM_ID = 'u_denim'
export const G8_CLASS_ID = 'c_g8math'
export const G8_TEST_ID = 't_g8_2019'

const fig = (name: string) => `/g8-2019/${name}`

function Q(p: Partial<Question> & Pick<Question, 'id' | 'type' | 'prompt'>): Question {
  const constructed = p.type === 'essay' || p.type === 'short_answer'
  return {
    options: [],
    passageIds: [],
    points: 1,
    autoScore: constructed ? false : true,
    ...p,
  }
}

const secSel = 'sec_g8_sel'
const secShort = 'sec_g8_short'
const secModel = 'sec_g8_model'

export function grade8ReleasedTest(): Test {
  return {
    id: G8_TEST_ID,
    classId: '',
    name: 'Grade 8 Math — Spring 2019 Released Items',
    assignedTo: 'class',
    groupIds: [],
    available: false,
    bank: true,
    itemBank: 'PARCC Item Bank',
    ownerId: DEMO_DENIM_ID,
    settings: {
      subject: 'Math',
      gradeMin: '8th Grade',
      gradeMax: '8th Grade',
      timeLimit: 'None',
      crossOut: true,
      hideNav: false,
      hideLetters: false,
      randomize: false,
      showInstructions: true,
      highlighter: true,
      notepad: true,
      magnifier: false,
      calculator: true,
      protractor: false,
      answerViewing: 'Show answers after teacher review',
      postToGradebook: true,
      passageLayout: 'above',
    },
    sections: [
      {
        id: secSel,
        name: 'Selected Response',
        intro:
          'This section is from the CCSSO Spring 2019 Grade 8 Mathematics released items. Some items have more than one correct answer. A calculator is available in the toolbar.',
      },
      {
        id: secShort,
        name: 'Short Constructed Response',
        intro:
          'Enter numbers in the boxes and write explanations where asked. When you finish this section you will move on automatically.',
      },
      {
        id: secModel,
        name: 'Modeling and Reasoning',
        intro:
          'These items ask you to model a situation, compute, and explain. Written responses are scored by your teacher using the released rubrics.',
      },
    ],
    questions: [
      Q({
        id: 'q_g8_01',
        sectionId: secSel,
        type: 'multiple_select',
        prompt:
          'Each set of ordered pairs (x, y) represents a relationship with input x and output y. Which relationship is a function? Select all that apply.',
        options: [
          '{(0, 1), (0, 2), (0, 3)}',
          '{(1, 1), (2, 2), (3, 3)}',
          '{(1, 1), (2, 1), (3, 1)}',
          '{(1, 1), (2, 2), (2, -2)}',
          '{(1, -1), (2, -2), (3, -3)}',
        ],
        correct: [1, 2, 4],
        rationale: 'VH174637 · 8.F.1-1 · B, C, E — a function has exactly one output for each input.',
      }),
      Q({
        id: 'q_g8_02',
        sectionId: secSel,
        type: 'multiple_select',
        prompt: 'Which of the expressions have a value of 4? Select each correct answer.',
        options: ['∛64', '∛8', '√16', '√64', '√4'],
        correct: [0, 2],
        rationale: 'VH007830 · 8.EE.2 · A, C',
      }),
      Q({
        id: 'q_g8_03',
        sectionId: secSel,
        type: 'multiple_select',
        prompt: 'Which equations represent a linear function? Select each correct equation.',
        options: ['y = 2x', 'y = 7x² + 9', '2x − (1/2)y = 8', '7 − y = x', 'y = x³ + 6', '4y = 4x', '2y = x'],
        correct: [0, 2, 3, 5, 6],
        rationale: 'M20873 · 8.F.3-1 · A, C, D, F, G',
      }),
      Q({
        id: 'q_g8_04',
        sectionId: secSel,
        type: 'multiple_choice',
        prompt: 'Which of these numbers is equivalent to 22/3?',
        options: ['0.136', '0.136 with 36 repeating', '7.3', '7.3 repeating'],
        correct: [3],
        rationale: 'VH059564 · 8.NS.1 · D · 22/3 = 7.333…',
      }),
      Q({
        id: 'q_g8_05',
        sectionId: secSel,
        type: 'grid_in',
        prompt: 'In the equation 9⁷ / 9ⁿ = 9², what is the value of n?',
        options: ['5'],
        rationale: 'VF523722 · 8.EE.1 · 5',
      }),
      Q({
        id: 'q_g8_06',
        sectionId: secSel,
        type: 'multiple_choice',
        prompt:
          'A system of equations is shown:\n3x + 2y = 5\ny = 2/3\n\nWhich statement describes the solution to this system?',
        options: [
          'The system has no solution.',
          'The system has exactly 1 solution.',
          'The system has exactly 2 solutions.',
          'The system has infinitely many solutions.',
        ],
        correct: [1],
        rationale: 'M21618 · 8.EE.8b-3 · B',
      }),
      Q({
        id: 'q_g8_07',
        sectionId: secSel,
        type: 'multiple_select',
        prompt:
          'The owner of a canoe-rental shop is comparing average monthly rainfall, in inches, to the number of canoe rentals per month. Which sentences correctly describe the data? Select each correct answer.',
        imageUrl: fig('q07-canoe.png'),
        options: [
          'The data have a linear association.',
          'The data have a nonlinear association.',
          'The data have a positive association.',
          'The data have a negative association.',
          'The data have at least one outlier.',
          'The data do not have any outliers.',
        ],
        correct: [0, 3, 4],
        rationale: 'M20383P · 8.SP.1 · A, D, E',
      }),
      Q({
        id: 'q_g8_08',
        sectionId: secSel,
        type: 'multiple_choice',
        prompt:
          'A bathtub filled with water has a slow leak. The graph shows y, the amount of water in cups that leaks in x hours. What is the flow rate of the leak?',
        imageUrl: fig('q08-bathtub.png'),
        options: ['1/4 cup per hour', '2/3 cup per hour', '4/3 cups per hour', '3/2 cups per hour'],
        correct: [1],
        rationale: 'M22324 · 8.EE.5-1 · B · the line passes through (3, 2), so slope = 2/3.',
      }),
      Q({
        id: 'q_g8_09a',
        sectionId: secShort,
        type: 'multiple_choice',
        prompt:
          'The perimeter of triangle DEF is 81 units. The length of side DE is twice the length of side EF, and the length of side DF is 4 units less than the length of side DE.\n\nPart A. Let s represent the length, in units, of side EF. Which equation can be used to find the value of s?',
        options: ['s + 2s + 4 = 81', 's + 2s − 4 = 81', 's + 2s + 2s + 4 = 81', 's + 2s + 2s − 4 = 81'],
        correct: [3],
        rationale: 'VH074487 Part A · D',
      }),
      Q({
        id: 'q_g8_09b',
        sectionId: secShort,
        type: 'grid_in',
        prompt: 'Part B. What will be the length, in units, of side EF?',
        options: ['17'],
        rationale: 'VH074487 Part B · 17 · 8.EE.C.Int.1',
      }),
      Q({
        id: 'q_g8_10',
        sectionId: secShort,
        type: 'essay',
        points: 3,
        textLimit: 250,
        textLimitUnit: 'words',
        imageUrl: fig('q10-pools.png'),
        prompt:
          'Estimate the number of gallons of water in Lap Pool A. Express your answer in scientific notation. Explain how you determined your estimate.',
        rationale:
          'VH024103 · 8.D.4 · 3 pts. Sample: Pool A is about 1/2 the length and 3/10 the width of Pool B, so about 3/20 of 6.6×10⁵, or 9.9×10⁴ gallons.',
      }),
      Q({
        id: 'q_g8_11a',
        sectionId: secShort,
        type: 'multiple_choice',
        imageUrl: fig('q11-table.png'),
        prompt:
          'Function A is a linear function that passes through the points in the table. Function B is y = 2x + 1.\n\nThe slope of Function A is _____ the slope of Function B.',
        options: ['greater than', 'less than', 'equal to'],
        correct: [1],
        rationale: 'VH139356 · 8.F.2 · slope of A is 1/3, slope of B is 2.',
      }),
      Q({
        id: 'q_g8_11b',
        sectionId: secShort,
        type: 'multiple_choice',
        prompt: 'The y-intercept of Function A is _____ the y-intercept of Function B.',
        options: ['greater than', 'less than', 'equal to'],
        correct: [0],
        rationale: 'VH139356 · y-intercept of A is 5, of B is 1.',
      }),
      Q({
        id: 'q_g8_12',
        sectionId: secShort,
        type: 'multiple_choice',
        prompt:
          'A truck scale cannot weigh objects less than 70 kilograms or greater than 34,000 kilograms. Which measurement could be a reading from this scale?',
        options: ['7.5 × 10⁰ kilograms', '6.2 × 10¹ kilograms', '4.5 × 10³ kilograms', '2.3 × 10⁵ kilograms'],
        correct: [2],
        rationale: 'M21301 · 8.EE.4-2 · C · 4,500 kg is between 70 and 34,000.',
      }),
      Q({
        id: 'q_g8_13',
        sectionId: secModel,
        type: 'essay',
        points: 4,
        textLimit: 300,
        textLimitUnit: 'words',
        prompt:
          'Two rival companies began the same year. The equations model the number of employees y at these companies x years after they began.\n\nCompany R: y = 3x + 24\nCompany T: y = 4x + 10\n\nCompany R stated, “We have 42 employees, the same number of employees as company T has this year.” Determine if company R’s claim is possible. Explain your reasoning.\n\nCompany T stated, “After 15 years, we will have the same number of employees as company R.” Determine if company T’s claim is possible. Explain your reasoning.',
        rationale:
          'M20195 · 8.C.4-1 · 4 pts. Neither claim is possible. R has 42 employees after 6 years; T has 42 after 8 years. After 15 years R has 69 employees and T has 70.',
      }),
      Q({
        id: 'q_g8_14a',
        sectionId: secModel,
        type: 'multiple_choice',
        prompt:
          'The average price of a movie ticket from 1960 to 1990 can be modeled by y = 0.12x + 0.48, where y is the average price in dollars and x is the number of years since 1960.\n\nPart A. What does the slope of the graph represent?',
        options: [
          'the average price of a movie ticket in 1960',
          'the average price of a movie ticket in 1990',
          'the increase in the average price of a movie ticket each year from 1960 to 1990',
          'the total increase in the average price of a movie ticket every 30 years',
        ],
        correct: [2],
        rationale: 'VF650877 Part A · C · 8.SP.3',
      }),
      Q({
        id: 'q_g8_14b',
        sectionId: secModel,
        type: 'multiple_choice',
        prompt: 'Part B. For which year does the equation predict the average price of a movie ticket to be $3.00?',
        options: ['1979', '1981', '1983', '1985'],
        correct: [1],
        rationale: 'VF650877 Part B · B · 0.12x + 0.48 = 3 → x = 21 → 1981.',
      }),
      Q({
        id: 'q_g8_15',
        sectionId: secModel,
        type: 'essay',
        points: 3,
        textLimit: 250,
        textLimitUnit: 'words',
        prompt:
          'A 10-ounce box of cereal costs $3. A 20-ounce box of the same cereal costs $5. A third box of the same cereal costs $8.\n\nWrite a linear equation that expresses the price of a box as a function of the number of ounces. Calculate the number of ounces in the third box. Show your work or explain your answer.',
        rationale: 'M21703 · 8.D.1 · 3 pts. p = (1/5)x + 1; third box is 35 ounces.',
      }),
      Q({
        id: 'q_g8_16a',
        sectionId: secModel,
        type: 'grid_in',
        imageUrl: fig('q16-cone.png'),
        prompt:
          'The cone has a circular base with radius 6 inches perpendicular to the height. The volume is 414.7 cubic inches.\n\nPart A. What is the height h of the cone to the nearest whole inch?',
        options: ['11'],
        rationale: '1095-M20627 Part A · 11 · 8.G.9',
      }),
      Q({
        id: 'q_g8_16b',
        sectionId: secModel,
        type: 'grid_in',
        prompt:
          'Part B. If the radius is doubled and the height is changed to 8 inches, find the volume of the new cone. Round to the nearest whole cubic inch.',
        options: ['1206'],
        rationale: '1095-M20627 Part B · 1206',
      }),
      Q({
        id: 'q_g8_17a',
        sectionId: secModel,
        type: 'multiple_choice',
        useImages: true,
        prompt:
          'The equation of line s is y = −3x + 2. The equation of line t is y = (1/2)x − 3. Line s and line t form a system of equations. The solution is at point P.\n\nPart A. Which graph correctly shows line s, line t, and point P?',
        options: [fig('q17-a.png'), fig('q17-b.png'), fig('q17-c.png'), fig('q17-d.png')],
        correct: [0],
        rationale: 'VH074629 Part A · A · 8.C.1-2',
      }),
      Q({
        id: 'q_g8_17b',
        sectionId: secModel,
        type: 'essay',
        points: 2,
        textLimit: 200,
        textLimitUnit: 'words',
        prompt:
          'Part B. Can an equation of a line share more than one solution with line s? If yes, explain and provide an example. If no, explain and list any assumptions you have made.',
        rationale:
          'VH074629 Part B · 2 pts. Yes — equivalent equations coincide (infinitely many solutions), e.g. 3y = −9x + 6.',
      }),
      Q({
        id: 'q_g8_18a',
        sectionId: secModel,
        type: 'multiple_choice',
        prompt:
          'A store sells almonds for $8 per pound and peanuts for $14 per pound. A customer paid $31.50 for a 3-pound mixture. The system is:\nx + y = 3\n8x + 14y = 31.5\n\nPart A. What does the variable x represent?',
        options: [
          'the number of dollars the customer paid for almonds',
          'the number of dollars the customer paid for peanuts',
          'the number of pounds of almonds the customer purchased',
          'the number of pounds of peanuts the customer purchased',
        ],
        correct: [2],
        rationale: 'VH075398 Part A · C · 8.EE.8c',
      }),
      Q({
        id: 'q_g8_18b',
        sectionId: secModel,
        type: 'multiple_choice',
        prompt: 'Part B. What does the term 14y represent in this system of equations?',
        options: [
          'the total number of dollars the customer paid for almonds',
          'the total number of dollars the customer paid for peanuts',
          'the number of dollars the customer paid for 1 pound of almonds',
          'the number of dollars the customer paid for 1 pound of peanuts',
        ],
        correct: [1],
        rationale: 'VH075398 Part B · B',
      }),
      Q({
        id: 'q_g8_18c',
        sectionId: secModel,
        type: 'grid_in',
        prompt: 'Part C. What is the value of x in the system of equations?',
        options: ['1.75'],
        rationale: 'VH075398 Part C · 1.75',
      }),
      Q({
        id: 'q_g8_18d',
        sectionId: secModel,
        type: 'multiple_choice',
        prompt: 'Part D. The customer bought an additional pound of almonds. Which system represents this change?',
        options: [
          'x + y = 3\n8x + 14y = 31.5',
          'x + y = 3\n8x + 14y = 39.5',
          'x + y = 4\n8x + 14y = 39.5',
          'x + y = 4\n8x + 14y = 45.5',
        ],
        correct: [2],
        rationale: 'VH075398 Part D · C',
      }),
    ],
  }
}

export function grade8MathClass(schoolId: string): Klass {
  return {
    id: G8_CLASS_ID,
    name: '8th Grade Math',
    period: '1',
    subject: 'Math',
    schoolId,
    teacherId: DEMO_DENIM_ID,
    yearLabel: '2025-2026 GP 1 Quarter 1',
    website: '8th Grade Math class site',
    archived: false,
    trash: false,
    alerts: 0,
    gradeLevel: '8th Grade',
  }
}

export function injectReleasedMath(s: AppState): AppState {
  const schoolId = s.schools.find((sch) => sch.id === 'sch_lincoln')?.id || s.schools[0]?.id || 'sch_lincoln'
  let users = s.users
  if (!users.some((u) => u.email.toLowerCase() === DEMO_DENIM_EMAIL)) {
    users = [
      ...users,
      {
        id: DEMO_DENIM_ID,
        name: 'Denim Demo',
        email: DEMO_DENIM_EMAIL,
        password: 'demo',
        role: 'teacher',
        schoolId,
      },
    ]
  }
  let classes = s.classes
  if (!classes.some((c) => c.id === G8_CLASS_ID)) {
    classes = [...classes, grade8MathClass(schoolId)]
  }
  const studentIds = s.students.filter((st) => st.schoolId === schoolId).map((st) => st.id)
  let enrollments = s.enrollments
  for (const studentId of studentIds) {
    if (!enrollments.some((e) => e.classId === G8_CLASS_ID && e.studentId === studentId)) {
      enrollments = [...enrollments, { classId: G8_CLASS_ID, studentId }]
    }
  }
  let tests = s.tests
  const fresh = grade8ReleasedTest()
  const existing = tests.find((t) => t.id === G8_TEST_ID)
  if (!existing) {
    tests = [...tests, fresh]
  } else if (!existing.bank || existing.classId) {
    tests = tests.map((t) => (t.id === G8_TEST_ID ? { ...fresh, questions: existing.questions.length ? existing.questions : fresh.questions } : t))
  }
  if (
    users === s.users &&
    classes === s.classes &&
    enrollments === s.enrollments &&
    tests === s.tests
  ) {
    return s
  }
  return { ...s, users, classes, enrollments, tests }
}
