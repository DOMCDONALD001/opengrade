import type { AppState, Question, StandardItem, Test, TestSettings } from './types'
import { DEMO_DENIM_ID } from './released-g8'

export const PARCC_BANK = 'PARCC Item Bank'

function stdId(code: string) {
  return `st_${code.replace(/[^A-Za-z0-9]+/g, '_').toLowerCase()}`
}

export function parccStandards(): StandardItem[] {
  const rows: [string, string, string, string][] = [
    ['3.OA.3', 'Math', '3rd Grade', 'Use multiplication and division within 100 to solve word problems.'],
    ['3.OA.4', 'Math', '3rd Grade', 'Determine the unknown whole number in a multiplication or division equation.'],
    ['3.OA.8', 'Math', '3rd Grade', 'Solve two-step word problems using the four operations.'],
    ['3.MD.1', 'Math', '3rd Grade', 'Tell and write time to the nearest minute and measure time intervals.'],
    ['3.MD.2', 'Math', '3rd Grade', 'Measure and estimate liquid volumes and masses of objects.'],
    ['3.MD.5', 'Math', '3rd Grade', 'Recognize area as an attribute of plane figures and understand concepts of area.'],
    ['3.NF.3a', 'Math', '3rd Grade', 'Understand two fractions as equivalent if they are the same size.'],
    ['3.NF.3b', 'Math', '3rd Grade', 'Recognize and generate simple equivalent fractions.'],
    ['3.C.6', 'Math', '3rd Grade', 'PARCC evidence statement: reasoning with multiplication and division.'],
    ['3.D.2', 'Math', '3rd Grade', 'PARCC evidence statement: modeling with operations and measurement.'],
    ['4.MD.1', 'Math', '4th Grade', 'Know relative sizes of measurement units and convert from larger to smaller units.'],
    ['4.MD.3', 'Math', '4th Grade', 'Apply the area and perimeter formulas for rectangles in real-world problems.'],
    ['4.MD.5', 'Math', '4th Grade', 'Recognize angles as geometric shapes and understand angle measure.'],
    ['4.OA.3', 'Math', '4th Grade', 'Solve multistep word problems with whole numbers using the four operations.'],
    ['4.OA.5', 'Math', '4th Grade', 'Generate a number or shape pattern that follows a given rule.'],
    ['4.NBT.6', 'Math', '4th Grade', 'Find whole-number quotients and remainders with up to four-digit dividends.'],
    ['4.NF.4b', 'Math', '4th Grade', 'Multiply a fraction by a whole number using visual models and equations.'],
    ['4.G.1', 'Math', '4th Grade', 'Draw points, lines, line segments, rays, angles, and perpendicular and parallel lines.'],
    ['4.G.3', 'Math', '4th Grade', 'Recognize a line of symmetry for a two-dimensional figure.'],
    ['4.C.4', 'Math', '4th Grade', 'PARCC evidence statement: reasoning about fractions or geometry.'],
    ['4.C.5', 'Math', '4th Grade', 'PARCC evidence statement: constructed-response reasoning.'],
    ['4.Int.2', 'Math', '4th Grade', 'PARCC integrated evidence statement for grade 4.'],
    ['5.G.3', 'Math', '5th Grade', 'Understand that attributes belonging to a category of two-dimensional figures also belong to all subcategories.'],
    ['5.G.4', 'Math', '5th Grade', 'Classify two-dimensional figures in a hierarchy based on properties.'],
    ['5.OA.2', 'Math', '5th Grade', 'Write simple expressions that record calculations with numbers.'],
    ['5.NF.4a', 'Math', '5th Grade', 'Interpret the product of a fraction and a whole number or fraction.'],
    ['5.NF.7c', 'Math', '5th Grade', 'Solve real-world problems involving division of unit fractions.'],
    ['5.NBT.4', 'Math', '5th Grade', 'Use place value understanding to round decimals to any place.'],
    ['5.MD.1', 'Math', '5th Grade', 'Convert among different-sized standard measurement units.'],
    ['5.C.2', 'Math', '5th Grade', 'PARCC evidence statement: constructed-response reasoning.'],
    ['5.D.2', 'Math', '5th Grade', 'PARCC evidence statement: modeling with fractions or measurement.'],
    ['6.NS.4', 'Math', '6th Grade', 'Find the greatest common factor and least common multiple of two whole numbers.'],
    ['6.NS.6b', 'Math', '6th Grade', 'Understand signs of numbers in ordered pairs as locations in quadrants.'],
    ['6.RP.2', 'Math', '6th Grade', 'Understand the concept of a unit rate a/b associated with a ratio a:b.'],
    ['6.RP.3c', 'Math', '6th Grade', 'Find a percent of a quantity as a rate per 100.'],
    ['6.SP.1', 'Math', '6th Grade', 'Recognize a statistical question as one that anticipates variability.'],
    ['6.EE.5', 'Math', '6th Grade', 'Understand solving an equation or inequality as a process of answering which values make it true.'],
    ['6.EE.2c', 'Math', '6th Grade', 'Evaluate expressions at specific values of their variables.'],
    ['6.G.1', 'Math', '6th Grade', 'Find the area of right triangles, other triangles, special quadrilaterals, and polygons.'],
    ['6.C.9', 'Math', '6th Grade', 'PARCC evidence statement: constructed-response reasoning.'],
    ['6.D.1', 'Math', '6th Grade', 'PARCC evidence statement: modeling with ratios or geometry.'],
    ['7.EE.4a', 'Math', '7th Grade', 'Solve word problems leading to equations of the form px + q = r.'],
    ['7.NS.1b', 'Math', '7th Grade', 'Understand p + q as the number located a distance |q| from p.'],
    ['7.RP.2b', 'Math', '7th Grade', 'Identify the constant of proportionality in tables, graphs, equations, diagrams, and verbal descriptions.'],
    ['7.G.1', 'Math', '7th Grade', 'Solve problems involving scale drawings of geometric figures.'],
    ['7.G.2', 'Math', '7th Grade', 'Draw geometric shapes with given conditions.'],
    ['7.G.3', 'Math', '7th Grade', 'Describe the two-dimensional figures that result from slicing three-dimensional figures.'],
    ['7.SP.2', 'Math', '7th Grade', 'Use data from a random sample to draw inferences about a population.'],
    ['7.SP.4', 'Math', '7th Grade', 'Use measures of center and variability to draw informal comparative inferences.'],
    ['7.SP.5', 'Math', '7th Grade', 'Understand that the probability of a chance event is a number between 0 and 1.'],
    ['7.C.8', 'Math', '7th Grade', 'PARCC evidence statement: constructed-response reasoning.'],
    ['8.NS.1', 'Math', '8th Grade', 'Know that numbers that are not rational are called irrational.'],
    ['8.NS.2', 'Math', '8th Grade', 'Use rational approximations of irrational numbers to compare sizes.'],
    ['8.SP.2', 'Math', '8th Grade', 'Know that straight lines are widely used to model relationships between two quantitative variables.'],
    ['8.EE.6', 'Math', '8th Grade', 'Use similar triangles to explain why the slope m is the same between any two distinct points.'],
    ['8.EE.C', 'Math', '8th Grade', 'Analyze and solve linear equations and pairs of simultaneous linear equations.'],
    ['8.G.8', 'Math', '8th Grade', 'Apply the Pythagorean Theorem to find the distance between two points.'],
    ['8.G.9', 'Math', '8th Grade', 'Know the formulas for the volumes of cones, cylinders, and spheres and use them to solve problems.'],
    ['8.C.2', 'Math', '8th Grade', 'PARCC evidence statement: constructed-response reasoning.'],
    ['8.D.2', 'Math', '8th Grade', 'PARCC evidence statement: modeling with functions or geometry.'],
    ['8.D.3', 'Math', '8th Grade', 'PARCC evidence statement: modeling with equations or volume.'],
    ['5-ESS1-2', 'Science', '5th Grade', 'Represent data to reveal patterns of daily changes in length and direction of shadows, day and night, and the seasonal appearance of some stars in the night sky.'],
    ['5-PS1-2', 'Science', '5th Grade', 'Measure and graph quantities to provide evidence that the total weight of matter is conserved.'],
    ['5-LS2-1', 'Science', '5th Grade', 'Develop a model to describe the movement of matter among plants, animals, decomposers, and the environment.'],
    ['HS-ESS1-5', 'Science', '9th Grade', 'Evaluate evidence of the past and current movements of continental and oceanic crust.'],
    ['HS-PS1-1', 'Science', '9th Grade', 'Use the periodic table to predict the relative properties of elements based on the patterns of electrons.'],
    ['HS-LS3-3', 'Science', '9th Grade', 'Apply concepts of statistics and probability to explain the variation and distribution of expressed traits.'],
  ]
  return rows.map(([code, subject, grade, description]) => ({
    id: stdId(code),
    code,
    description,
    subject,
    grade,
  }))
}

const ABCD = ['A', 'B', 'C', 'D']
const ABCDEF = ['A', 'B', 'C', 'D', 'E', 'F']

function letters(key: string) {
  return key
    .split(/[+,]/)
    .map((x) => x.trim().toUpperCase())
    .filter((x) => /^[A-F]$/.test(x))
    .map((x) => x.charCodeAt(0) - 65)
}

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

function settings(subject: string, grade: string, calculator: boolean): TestSettings {
  return {
    subject,
    gradeMin: grade,
    gradeMax: grade,
    timeLimit: 'None',
    crossOut: true,
    hideNav: false,
    hideLetters: false,
    randomize: false,
    showInstructions: true,
    highlighter: true,
    notepad: true,
    magnifier: false,
    calculator,
    protractor: subject === 'Math',
    answerViewing: 'Show answers after teacher review',
    postToGradebook: true,
    passageLayout: 'above',
  }
}

function bankTest(
  id: string,
  name: string,
  subject: string,
  grade: string,
  calculator: boolean,
  intro: string,
  questions: Question[],
): Test {
  return {
    id,
    classId: '',
    name,
    assignedTo: 'class',
    groupIds: [],
    available: false,
    bank: true,
    itemBank: PARCC_BANK,
    ownerId: DEMO_DENIM_ID,
    settings: settings(subject, grade, calculator),
    sections: [
      {
        id: `${id}_sec`,
        name: 'Released items',
        intro,
      },
    ],
    questions: questions.map((q) => ({ ...q, sectionId: `${id}_sec` })),
  }
}

type Spec = {
  uin: string
  std: string
  pts: number
  kind: 'mc' | 'ms' | 'fib' | 'cr'
  key: string
  img: string
  part?: string
}

function fromSpec(prefix: string, spec: Spec, i: number): Question {
  const label = spec.part ? `${spec.uin} ${spec.part}` : spec.uin
  const stem = `Released item ${label} (${spec.std}). Use the official item figure, then record your answer.`
  const rationale = `${spec.uin} · ${spec.std} · ${spec.key}`
  const id = `${prefix}_${String(i + 1).padStart(2, '0')}`
  if (spec.kind === 'mc') {
    return Q({
      id,
      type: 'multiple_choice',
      prompt: stem,
      options: ABCD,
      correct: letters(spec.key),
      points: spec.pts,
      imageUrl: spec.img,
      rationale,
      standardIds: [stdId(spec.std)],
    })
  }
  if (spec.kind === 'ms') {
    return Q({
      id,
      type: 'multiple_select',
      prompt: `${stem} Select all that apply.`,
      options: ABCDEF,
      correct: letters(spec.key),
      points: spec.pts,
      imageUrl: spec.img,
      rationale,
      standardIds: [stdId(spec.std)],
    })
  }
  if (spec.kind === 'fib') {
    return Q({
      id,
      type: 'grid_in',
      prompt: stem,
      options: [spec.key],
      points: spec.pts,
      imageUrl: spec.img,
      rationale,
      numericOnly: true,
      standardIds: [stdId(spec.std)],
    })
  }
  return Q({
    id,
    type: 'essay',
    prompt: `${stem} Write a complete response. This item is scored with the released rubric.`,
    points: spec.pts,
    imageUrl: spec.img,
    rationale,
    autoScore: false,
    textLimit: 400,
    textLimitUnit: 'words',
    standardIds: [stdId(spec.std)],
  })
}

const mathIntro =
  'These items are from the New Meridian / CCSSO Spring 2021 released item set (PARCC). The figure is the official item page. Mark the matching letter, enter a number, or write a constructed response. Source: resources.newmeridiancorp.org/released-items'

function mathSet(id: string, grade: string, calc: boolean, specs: Spec[]) {
  return bankTest(
    id,
    `PARCC Grade ${grade.replace(/\D/g, '')} Math — Spring 2021`,
    'Math',
    grade,
    calc,
    mathIntro,
    specs.map((spec, i) => fromSpec(id, spec, i)),
  )
}

const g3 = mathSet('t_parcc_m3_2021', '3rd Grade', false, [
  { uin: 'M02429', std: '3.OA.3', pts: 1, kind: 'fib', key: '7', img: '/parcc/g3/p02.jpg' },
  { uin: 'M300613', std: '3.OA.8', pts: 1, kind: 'mc', key: 'A', img: '/parcc/g3/p02.jpg', part: 'Part A' },
  { uin: 'M300613', std: '3.OA.8', pts: 1, kind: 'fib', key: '54', img: '/parcc/g3/p02.jpg', part: 'Part B' },
  { uin: 'M300579', std: '3.MD.1', pts: 1, kind: 'mc', key: 'C', img: '/parcc/g3/p03.jpg' },
  { uin: 'VF558265', std: '3.OA.4', pts: 1, kind: 'fib', key: '4', img: '/parcc/g3/p03.jpg' },
  { uin: 'M300615', std: '3.MD.2', pts: 1, kind: 'mc', key: 'B', img: '/parcc/g3/p04.jpg', part: 'Part A' },
  { uin: 'M300615', std: '3.MD.2', pts: 1, kind: 'fib', key: '800', img: '/parcc/g3/p04.jpg', part: 'Part B' },
  { uin: 'M300560D', std: '3.C.6', pts: 4, kind: 'cr', key: 'See rubric', img: '/parcc/g3/p05.jpg' },
  { uin: 'M300594', std: '3.NF.3a', pts: 1, kind: 'ms', key: 'A,D,E', img: '/parcc/g3/p06.jpg' },
  { uin: 'M300601', std: '3.MD.5', pts: 1, kind: 'ms', key: 'B,D', img: '/parcc/g3/p07.jpg' },
  { uin: 'M300258', std: '3.D.2', pts: 1, kind: 'fib', key: '15', img: '/parcc/g3/p08.jpg', part: 'Part A' },
  { uin: 'M300258', std: '3.D.2', pts: 1, kind: 'mc', key: 'B', img: '/parcc/g3/p08.jpg', part: 'Part B' },
  { uin: 'M300258', std: '3.D.2', pts: 2, kind: 'cr', key: 'See rubric', img: '/parcc/g3/p09.jpg', part: 'Part C' },
  { uin: 'M300258', std: '3.D.2', pts: 2, kind: 'cr', key: 'See rubric', img: '/parcc/g3/p10.jpg', part: 'Part D' },
  { uin: 'M300595', std: '3.NF.3b', pts: 1, kind: 'fib', key: '4', img: '/parcc/g3/p11.jpg' },
])

const g4 = mathSet('t_parcc_m4_2021', '4th Grade', false, [
  { uin: 'M400309', std: '4.MD.3', pts: 1, kind: 'fib', key: '110', img: '/parcc/g4/p02.jpg' },
  { uin: 'M400569', std: '4.OA.5', pts: 1, kind: 'fib', key: '36', img: '/parcc/g4/p02.jpg' },
  { uin: 'VF490086', std: '4.NBT.6', pts: 1, kind: 'fib', key: '8', img: '/parcc/g4/p02.jpg' },
  { uin: 'M400665', std: '4.OA.3', pts: 2, kind: 'ms', key: 'A,D', img: '/parcc/g4/p03.jpg' },
  { uin: 'VF497997', std: '4.G.3', pts: 1, kind: 'mc', key: 'C', img: '/parcc/g4/p04.jpg' },
  { uin: '4223-M04140', std: '4.C.5', pts: 4, kind: 'cr', key: 'See rubric', img: '/parcc/g4/p05.jpg' },
  { uin: 'M00927', std: '4.MD.5', pts: 1, kind: 'ms', key: 'A,D,F', img: '/parcc/g4/p07.jpg' },
  { uin: 'M400595', std: '4.NF.4b', pts: 1, kind: 'mc', key: 'D', img: '/parcc/g4/p08.jpg' },
  { uin: 'M400250', std: '4.C.4', pts: 3, kind: 'cr', key: 'See rubric', img: '/parcc/g4/p09.jpg' },
  { uin: 'M400260P', std: '4.MD.1', pts: 1, kind: 'ms', key: 'B,E', img: '/parcc/g4/p10.jpg' },
  { uin: 'M400552', std: '4.Int.2', pts: 1, kind: 'fib', key: '672', img: '/parcc/g4/p11.jpg' },
  { uin: 'M400620', std: '4.G.1', pts: 1, kind: 'ms', key: 'C,E', img: '/parcc/g4/p11.jpg' },
])

const g5 = mathSet('t_parcc_m5_2021', '5th Grade', false, [
  { uin: 'M500539', std: '5.G.4', pts: 1, kind: 'ms', key: 'A,C', img: '/parcc/g5/p02.jpg' },
  { uin: 'M500012', std: '5.C.2', pts: 3, kind: 'cr', key: 'See rubric', img: '/parcc/g5/p02.jpg' },
  { uin: 'M500459', std: '5.OA.2', pts: 1, kind: 'mc', key: 'D', img: '/parcc/g5/p03.jpg' },
  { uin: 'M500028PD', std: '5.D.2', pts: 1, kind: 'ms', key: 'A,F', img: '/parcc/g5/p04.jpg', part: 'Part A' },
  { uin: 'M500028PD', std: '5.D.2', pts: 1, kind: 'mc', key: 'B', img: '/parcc/g5/p04.jpg', part: 'Part B' },
  { uin: 'M500028PD', std: '5.D.2', pts: 4, kind: 'cr', key: 'See rubric', img: '/parcc/g5/p05.jpg', part: 'Part C' },
  { uin: 'M01530', std: '5.NF.4a', pts: 1, kind: 'ms', key: 'C,E', img: '/parcc/g5/p06.jpg' },
  { uin: 'M500376P', std: '5.NF.7c', pts: 1, kind: 'mc', key: 'D', img: '/parcc/g5/p06.jpg' },
  { uin: 'M500350', std: '5.MD.1', pts: 1, kind: 'fib', key: '700', img: '/parcc/g5/p07.jpg' },
  { uin: 'VH095272', std: '5.G.3', pts: 1, kind: 'mc', key: 'C', img: '/parcc/g5/p07.jpg' },
  { uin: 'M500496', std: '5.NBT.4', pts: 1, kind: 'mc', key: 'A', img: '/parcc/g5/p07.jpg' },
  { uin: 'M500544', std: '5.MD.1', pts: 1, kind: 'fib', key: '7', img: '/parcc/g5/p08.jpg', part: 'blank 1' },
  { uin: 'M500544', std: '5.MD.1', pts: 1, kind: 'fib', key: '5', img: '/parcc/g5/p08.jpg', part: 'blank 2' },
])

const g6 = mathSet('t_parcc_m6_2021', '6th Grade', true, [
  { uin: 'M600336', std: '6.NS.4', pts: 1, kind: 'mc', key: 'C', img: '/parcc/g6/p02.jpg' },
  { uin: 'M600339', std: '6.NS.6b', pts: 1, kind: 'mc', key: 'B', img: '/parcc/g6/p02.jpg' },
  { uin: 'M25404', std: '6.RP.2', pts: 1, kind: 'fib', key: '36', img: '/parcc/g6/p03.jpg' },
  { uin: 'M600435', std: '6.SP.1', pts: 1, kind: 'mc', key: 'D', img: '/parcc/g6/p03.jpg' },
  { uin: 'M600013', std: '6.EE.5', pts: 1, kind: 'mc', key: 'D', img: '/parcc/g6/p03.jpg' },
  { uin: '5064-M25389', std: '6.C.9', pts: 4, kind: 'cr', key: 'See rubric', img: '/parcc/g6/p04.jpg' },
  { uin: 'VH238413', std: '6.RP.3c', pts: 1, kind: 'mc', key: 'B', img: '/parcc/g6/p05.jpg' },
  { uin: 'VH139064', std: '6.D.1', pts: 3, kind: 'cr', key: 'See rubric', img: '/parcc/g6/p06.jpg' },
  { uin: 'M600010', std: '6.EE.2c', pts: 1, kind: 'fib', key: '14', img: '/parcc/g6/p06.jpg' },
  { uin: '5151-M25906', std: '6.G.1', pts: 1, kind: 'fib', key: '225', img: '/parcc/g6/p07.jpg', part: 'Part A' },
  { uin: '5151-M25906', std: '6.G.1', pts: 1, kind: 'mc', key: 'C', img: '/parcc/g6/p07.jpg', part: 'Part B' },
])

const g7 = mathSet('t_parcc_m7_2021', '7th Grade', true, [
  { uin: 'VH155721', std: '7.EE.4a', pts: 1, kind: 'mc', key: 'A', img: '/parcc/g7/p02.jpg' },
  { uin: 'M21365P', std: '7.NS.1b', pts: 1, kind: 'mc', key: 'B', img: '/parcc/g7/p02.jpg' },
  { uin: 'VH142035', std: '7.RP.2b', pts: 1, kind: 'fib', key: '2', img: '/parcc/g7/p03.jpg' },
  { uin: 'VH077691', std: '7.G.1', pts: 1, kind: 'mc', key: 'B', img: '/parcc/g7/p03.jpg', part: 'Part A' },
  { uin: 'VH077691', std: '7.G.1', pts: 1, kind: 'fib', key: '36', img: '/parcc/g7/p04.jpg', part: 'Part B' },
  { uin: 'M700337', std: '7.G.2', pts: 1, kind: 'mc', key: 'D', img: '/parcc/g7/p04.jpg', part: 'Part A' },
  { uin: 'M700337', std: '7.G.2', pts: 1, kind: 'mc', key: 'B', img: '/parcc/g7/p04.jpg', part: 'Part B' },
  { uin: 'M700306', std: '7.G.3', pts: 1, kind: 'mc', key: 'B', img: '/parcc/g7/p05.jpg' },
  { uin: 'M700038', std: '7.SP.2', pts: 1, kind: 'fib', key: '201', img: '/parcc/g7/p06.jpg', part: 'Part A' },
  { uin: 'M700038', std: '7.SP.2', pts: 1, kind: 'mc', key: 'C', img: '/parcc/g7/p06.jpg', part: 'Part B' },
  { uin: 'M21017', std: '7.SP.4', pts: 1, kind: 'mc', key: 'B', img: '/parcc/g7/p07.jpg' },
  { uin: 'M20832P', std: '7.SP.5', pts: 1, kind: 'mc', key: 'C', img: '/parcc/g7/p08.jpg' },
  { uin: 'M25264', std: '7.C.8', pts: 4, kind: 'cr', key: 'See rubric', img: '/parcc/g7/p09.jpg' },
])

const g8 = mathSet('t_parcc_m8_2021', '8th Grade', true, [
  { uin: 'M800227', std: '8.NS.1', pts: 1, kind: 'mc', key: 'A', img: '/parcc/g8/p02.jpg' },
  { uin: 'M800399', std: '8.NS.2', pts: 1, kind: 'mc', key: 'B', img: '/parcc/g8/p02.jpg' },
  { uin: 'M800267', std: '8.SP.2', pts: 1, kind: 'mc', key: 'D', img: '/parcc/g8/p03.jpg' },
  { uin: 'VF491643', std: '8.C.2', pts: 3, kind: 'cr', key: 'See rubric', img: '/parcc/g8/p04.jpg' },
  { uin: 'VH239108', std: '8.D.2', pts: 2, kind: 'cr', key: 'See rubric', img: '/parcc/g8/p05.jpg', part: 'Part A' },
  { uin: 'VH239108', std: '8.D.2', pts: 2, kind: 'cr', key: 'See rubric', img: '/parcc/g8/p06.jpg', part: 'Part B' },
  { uin: 'VH239108', std: '8.D.2', pts: 2, kind: 'cr', key: 'See rubric', img: '/parcc/g8/p07.jpg', part: 'Part C' },
  { uin: 'M800273', std: '8.EE.6', pts: 1, kind: 'mc', key: 'C', img: '/parcc/g8/p08.jpg' },
  { uin: 'M800291', std: '8.EE.C', pts: 1, kind: 'mc', key: 'A', img: '/parcc/g8/p09.jpg', part: 'Part A' },
  { uin: 'M800291', std: '8.EE.C', pts: 1, kind: 'fib', key: '6', img: '/parcc/g8/p09.jpg', part: 'Part B' },
  { uin: 'M800330', std: '8.D.3', pts: 3, kind: 'cr', key: 'See rubric', img: '/parcc/g8/p10.jpg' },
  { uin: 'M800103', std: '8.G.8', pts: 1, kind: 'fib', key: '6.5', img: '/parcc/g8/p11.jpg' },
  { uin: 'M800389', std: '8.G.9', pts: 1, kind: 'mc', key: 'A', img: '/parcc/g8/p12.jpg', part: 'Part A' },
  { uin: 'M800389', std: '8.G.9', pts: 1, kind: 'fib', key: '24', img: '/parcc/g8/p12.jpg', part: 'Part B' },
  { uin: 'M800389', std: '8.G.9', pts: 1, kind: 'fib', key: '268', img: '/parcc/g8/p12.jpg', part: 'Part C' },
  { uin: 'M800389', std: '8.G.9', pts: 1, kind: 'mc', key: 'D', img: '/parcc/g8/p12.jpg', part: 'Part D' },
])

const sciIntro =
  'New Meridian science practice assessment (PARCC-style released items). Some items use a figure. Constructed responses are scored by the teacher. Source: resources.newmeridiancorp.org/released-items'

const sci5 = bankTest('t_parcc_sci5', 'PARCC Grade 5 Science Practice', 'Science', '5th Grade', false, sciIntro, [
  Q({
    id: 'sci5_01ab',
    type: 'essay',
    points: 2,
    prompt:
      'Phases of the Moon, Parts A and B. Jeremy sees the Sun and Moon together in the afternoon. Using the figure, complete the Earth–Sun and Earth–Moon models: what is at the center, and what is in orbit? Write both models.',
    imageUrl: '/parcc/sci5/p02.jpg',
    rationale: 'Sun at center with Earth in orbit; Earth at center with Moon in orbit.',
    textLimit: 200,
    textLimitUnit: 'words',
    standardIds: [stdId('5-ESS1-2')],
  }),
  Q({
    id: 'sci5_01c',
    type: 'multiple_choice',
    prompt:
      'Phases of the Moon, Part C. Which statement best describes the systems modeled in Part A and Part B and how they interact?',
    options: [
      'The Moon/Sun system orbits Earth.',
      'The Earth/Sun system orbits the Moon.',
      'The Earth/Moon system orbits the Sun.',
    ],
    correct: [2],
    imageUrl: '/parcc/sci5/p02.jpg',
    rationale: 'C — the Earth/Moon system orbits the Sun.',
    standardIds: [stdId('5-ESS1-2')],
  }),
  Q({
    id: 'sci5_02',
    type: 'multiple_choice',
    prompt:
      'Jeremy wonders how the Moon can be bright enough to see in the day, and why it is the brightest object at night. What can Jeremy conclude?',
    options: [
      'The Moon produces its own bright light.',
      'The Moon has an orbit that moves it closer to the Sun.',
      'The Moon is much larger than other objects visible from Earth.',
      'The Moon is closer to Earth than are other visible objects in the sky.',
    ],
    correct: [3],
    imageUrl: '/parcc/sci5/p03.jpg',
    rationale: 'D',
    standardIds: [stdId('5-ESS1-2')],
  }),
  Q({
    id: 'sci5_03',
    type: 'essay',
    points: 2,
    prompt:
      'Where would the Moon have to be positioned for Jeremy to see a fully lit moon or a fully dark moon? Describe the Full Moon and New Moon positions using the figure (Earth–Sun model).',
    imageUrl: '/parcc/sci5/p04.jpg',
    rationale: 'Full Moon opposite the Sun; New Moon between Earth and Sun.',
    textLimit: 200,
    textLimitUnit: 'words',
    standardIds: [stdId('5-ESS1-2')],
  }),
  Q({
    id: 'sci5_04a',
    type: 'essay',
    points: 1,
    prompt:
      'Part A. Using the Earth–Sun figure, which side of Earth is experiencing day and which side is experiencing night? Describe where you would place each label.',
    imageUrl: '/parcc/sci5/p05.jpg',
    rationale: 'Night on the left side of Earth and day on the right side (Sun on the right).',
    textLimit: 120,
    textLimitUnit: 'words',
    standardIds: [stdId('5-ESS1-2')],
  }),
  Q({
    id: 'sci5_04b',
    type: 'multiple_choice',
    prompt: 'What causes a person on Earth to experience day and night?',
    options: [
      'Earth spins on its own axis, which causes the Sun to rise and set.',
      'Earth revolves around the Sun, which causes the Sun to rise and set.',
      'The Sun spins on its own axis, which causes the Sun to rise and set.',
      'The Sun revolves around Earth, which causes the Sun to rise and set.',
    ],
    correct: [0],
    imageUrl: '/parcc/sci5/p05.jpg',
    rationale: 'A',
    standardIds: [stdId('5-ESS1-2')],
  }),
  Q({
    id: 'sci5_05',
    type: 'essay',
    points: 2,
    prompt: 'How is the Moon visible from Earth during the daytime? Provide an explanation.',
    imageUrl: '/parcc/sci5/p06.jpg',
    textLimit: 250,
    textLimitUnit: 'words',
    standardIds: [stdId('5-ESS1-2')],
  }),
  Q({
    id: 'sci5_06',
    type: 'essay',
    points: 2,
    prompt:
      'Max wonders if a cooler of ice will weigh less once the ice melts. What data must Max collect? Explain, and include when he should collect the data.',
    imageUrl: '/parcc/sci5/p07.jpg',
    textLimit: 250,
    textLimitUnit: 'words',
    standardIds: [stdId('5-PS1-2')],
  }),
  Q({
    id: 'sci5_07states',
    type: 'essay',
    points: 2,
    prompt:
      'Which diagrams best represent the states of the water before and after the ice melts? Using the figure, label the molecular diagrams “before investigation” and “after investigation.”',
    imageUrl: '/parcc/sci5/p08.jpg',
    rationale: 'Before: ice (solid). After: liquid water.',
    textLimit: 150,
    textLimitUnit: 'words',
    standardIds: [stdId('5-PS1-2')],
  }),
  Q({
    id: 'sci5_07',
    type: 'multiple_select',
    prompt: 'Why does Max observe that the level of the liquid water is lower than the level of the ice? Select two.',
    options: [
      'Liquid water evaporates more quickly than ice sublimates.',
      'Liquid water takes up less space than water in its solid state.',
      'Liquid water contains fewer molecules than water in its solid state.',
      'Liquid water changes its shape to fill a container, and ice does not.',
    ],
    correct: [1, 3],
    imageUrl: '/parcc/sci5/p09.jpg',
    rationale: 'B and D',
    standardIds: [stdId('5-PS1-2')],
  }),
  Q({
    id: 'sci5_graphs',
    type: 'essay',
    points: 2,
    prompt:
      'What is likely to happen with the weight, temperature, and volume of the ice and cooler over time? Using the figure, describe the line you would draw on each graph.',
    imageUrl: '/parcc/sci5/p10.jpg',
    rationale: 'Weight: horizontal. Volume: down diagonal. Temperature: up diagonal toward 0°C.',
    textLimit: 200,
    textLimitUnit: 'words',
    standardIds: [stdId('5-PS1-2')],
  }),
  Q({
    id: 'sci5_08a',
    type: 'multiple_choice',
    prompt: 'Will the cooler weigh less once the ice has melted?',
    options: ['Yes', 'No'],
    correct: [1],
    imageUrl: '/parcc/sci5/p11.jpg',
    rationale: 'B No — mass is conserved.',
    standardIds: [stdId('5-PS1-2')],
  }),
  Q({
    id: 'sci5_08b',
    type: 'multiple_choice',
    prompt: 'Which reasoning statement best supports the answer to Part A?',
    options: [
      'The ice inside the cooler has more air dissolved in it now than it will when it melts into water.',
      'The water molecules inside the cooler will become more energetic and move more than the ice molecules.',
      'The volume of water inside the cooler will change because the amount of thermal energy will increase.',
      'The number of molecules before and after the phase change inside the cooler will remain the same.',
    ],
    correct: [3],
    imageUrl: '/parcc/sci5/p11.jpg',
    rationale: 'D',
    standardIds: [stdId('5-PS1-2')],
  }),
  Q({
    id: 'sci5_09',
    type: 'multiple_choice',
    prompt: 'Which model shows the flow of matter through the food web in the parakeet’s ecosystem?',
    options: [
      'falcon → parakeet → bacteria and fungi → berries',
      'berries → bacteria and fungi → mouse → parakeet',
      'bacteria and fungi → grasses with seeds → berries → parakeet',
      'grasses with seeds → grasshopper → parakeet → bacteria and fungi',
    ],
    correct: [3],
    imageUrl: '/parcc/sci5/p12.jpg',
    rationale: 'D',
    standardIds: [stdId('5-LS2-1')],
  }),
  Q({
    id: 'sci5_roles',
    type: 'essay',
    points: 2,
    prompt:
      'Using the food-web figure, label each organism as a producer, consumer, or decomposer. Write the role for grass, grasshopper, parakeet, falcon, and bacteria/fungi.',
    imageUrl: '/parcc/sci5/p13.jpg',
    rationale: 'Grass: producer. Grasshopper, parakeet, falcon: consumers. Bacteria and fungi: decomposers.',
    textLimit: 150,
    textLimitUnit: 'words',
    standardIds: [stdId('5-LS2-1')],
  }),
  Q({
    id: 'sci5_10',
    type: 'multiple_select',
    prompt: 'As parakeets eat ripened berries, some berries may fall to the ground. What will likely happen? Select two.',
    options: [
      'Mice will eat the fallen berries.',
      'Mice will leave the berries for the falcons to eat.',
      'Decomposers will protect the berries from being eaten.',
      'Decomposers will break down the berries for consumers to eat.',
      'Decomposers will break down the berries and return nutrients to the soil.',
    ],
    correct: [0, 4],
    imageUrl: '/parcc/sci5/p14.jpg',
    rationale: 'A, E',
    standardIds: [stdId('5-LS2-1')],
  }),
  Q({
    id: 'sci5_11',
    type: 'multiple_choice',
    prompt: 'Which observation is best shown by Nancy’s grass-growth data?',
    options: [
      'The grass will grow taller as it gets more sunlight.',
      'The grass will increase in mass as it gets more sunlight.',
      'The grass will become healthier as it gets more sunlight.',
      'The grass will spread into a wider area as it gets more sunlight.',
    ],
    correct: [1],
    imageUrl: '/parcc/sci5/p15.jpg',
    rationale: 'B',
    standardIds: [stdId('5-LS2-1')],
  }),
  Q({
    id: 'sci5_12',
    type: 'essay',
    points: 2,
    prompt: 'How will planting more grasses support the needs of the growing parakeet population in the exhibit? Explain.',
    imageUrl: '/parcc/sci5/p16.jpg',
    textLimit: 250,
    textLimitUnit: 'words',
    standardIds: [stdId('5-LS2-1')],
  }),
])

const scihs = bankTest('t_parcc_scihs', 'PARCC High School Science Practice', 'Science', '9th Grade', false, sciIntro, [
  Q({
    id: 'scihs_01',
    type: 'essay',
    points: 1,
    prompt:
      'Hawaiian Islands. Kamalani wants to find the location of the oldest islands in the chain. Using the figure, where should she look? Describe the hotspot on the map.',
    imageUrl: '/parcc/scihs/p02.jpg',
    rationale: 'Top-left hotspot — toward Kaua‘i / the oldest islands.',
    textLimit: 120,
    textLimitUnit: 'words',
    standardIds: [stdId('HS-ESS1-5')],
  }),
  Q({
    id: 'scihs_volcano',
    type: 'multiple_choice',
    prompt: 'Why is the island of Hawai‘i the only island in the state of Hawaii with an active volcano?',
    options: [
      'The island of Hawai‘i is closer to the oceanic crust, which allows magma to flow through to the surface.',
      'The island of Hawai‘i is the largest island of the Hawaiian chain, and only large islands can support active volcanoes.',
      'The island of Hawai‘i is the youngest in the island chain, and volcanoes can form only on young islands, not old islands.',
      'The island of Hawai‘i sits over a large plume of hot magma, which pushes through the oceanic crust and forms the island.',
    ],
    correct: [3],
    imageUrl: '/parcc/scihs/p03.jpg',
    rationale: 'D',
    standardIds: [stdId('HS-ESS1-5')],
  }),
  Q({
    id: 'scihs_largest',
    type: 'essay',
    points: 2,
    prompt: 'Why is the youngest island of the Hawaiian Island chain the largest island? Explain.',
    imageUrl: '/parcc/scihs/p04.jpg',
    textLimit: 250,
    textLimitUnit: 'words',
    standardIds: [stdId('HS-ESS1-5')],
  }),
  Q({
    id: 'scihs_02',
    type: 'essay',
    points: 2,
    prompt: 'Based on the ages of the Hawaiian Islands, in which direction is the oceanic plate moving? Explain using the map.',
    imageUrl: '/parcc/scihs/p05.jpg',
    rationale: 'Toward the northwest (arrow toward Kaua‘i / top left).',
    textLimit: 150,
    textLimitUnit: 'words',
    standardIds: [stdId('HS-ESS1-5')],
  }),
  Q({
    id: 'scihs_03a',
    type: 'grid_in',
    prompt: 'Preserving the Declaration, Part A. How many electrons are in the outer shell of an oxygen atom?',
    options: ['6'],
    numericOnly: true,
    imageUrl: '/parcc/scihs/p06.jpg',
    rationale: '6',
    standardIds: [stdId('HS-PS1-1')],
  }),
  Q({
    id: 'scihs_03b',
    type: 'essay',
    points: 2,
    prompt: 'Why would a preservation committee choose to remove oxygen from the display case? Provide an explanation.',
    imageUrl: '/parcc/scihs/p06.jpg',
    rationale: 'Oxygen is reactive and tends to gain electrons / oxidize the iron ink.',
    textLimit: 250,
    textLimitUnit: 'words',
    standardIds: [stdId('HS-PS1-1')],
  }),
  Q({
    id: 'scihs_04a',
    type: 'essay',
    points: 1,
    prompt:
      'Part A. Which diagram best represents the transfer of electrons during the reaction between substances in the display case? Describe the diagram you would select from the figure.',
    imageUrl: '/parcc/scihs/p08.jpg',
    rationale: 'A',
    textLimit: 120,
    textLimitUnit: 'words',
    standardIds: [stdId('HS-PS1-1')],
  }),
  Q({
    id: 'scihs_04b',
    type: 'multiple_choice',
    prompt: 'Why did the ink on the Declaration of Independence fade over time?',
    options: [
      'The oxygen in the display case replaced the iron ink.',
      'The iron ink removed the oxygen from the display case.',
      'The iron ink evaporated into the oxygen in the display case.',
      'The oxygen in the display case chemically altered the iron ink.',
    ],
    correct: [3],
    imageUrl: '/parcc/scihs/p08.jpg',
    rationale: 'D',
    standardIds: [stdId('HS-PS1-1')],
  }),
  Q({
    id: 'scihs_argon',
    type: 'essay',
    points: 2,
    prompt:
      'What are the similarities and differences between argon atoms and helium atoms? Using the figure and periodic table, sort the statements into only argon, both, and only helium.',
    imageUrl: '/parcc/scihs/p09.jpg',
    rationale: 'Argon: 18 electrons. Both: full outer shell, nonreactive, noble gas. Helium: 2 electrons.',
    textLimit: 200,
    textLimitUnit: 'words',
    standardIds: [stdId('HS-PS1-1')],
  }),
  Q({
    id: 'scihs_05',
    type: 'grid_in',
    prompt:
      'Breeding cats. A male with long fur (ff) and a female with short fur (Ff) are crossed. What is the probability (%) of offspring with long fur? Type the number only.',
    options: ['50'],
    numericOnly: true,
    imageUrl: '/parcc/scihs/p10.jpg',
    rationale: '50',
    standardIds: [stdId('HS-LS3-3')],
  }),
  Q({
    id: 'scihs_white',
    type: 'grid_in',
    prompt:
      'What is the probability (%) of the parent cats having offspring with solid white coats? Type the number only, without a percent sign.',
    options: ['50'],
    numericOnly: true,
    imageUrl: '/parcc/scihs/p11.jpg',
    rationale: '50',
    standardIds: [stdId('HS-LS3-3')],
  }),
  Q({
    id: 'scihs_06',
    type: 'multiple_choice',
    prompt:
      'The first litter are all long fur and grey-and-white coats (recessive traits). How can all of the offspring express the recessive traits?',
    options: [
      'The offspring only receive dominant genes from their mother.',
      'The offspring randomly receive half their genes from each parent.',
      'The offspring receive the genes that both parents choose to give them.',
      'The offspring receive the genes that express the most desirable traits from both parents.',
    ],
    correct: [1],
    imageUrl: '/parcc/scihs/p12.jpg',
    rationale: 'B',
    standardIds: [stdId('HS-LS3-3')],
  }),
  Q({
    id: 'scihs_07',
    type: 'essay',
    points: 2,
    prompt: 'How can all four offspring have different combinations of fur length and fur color?',
    imageUrl: '/parcc/scihs/p13.jpg',
    textLimit: 250,
    textLimitUnit: 'words',
    standardIds: [stdId('HS-LS3-3')],
  }),
  Q({
    id: 'scihs_traits',
    type: 'essay',
    points: 1,
    prompt:
      'A male with short fur (FF) and a white coat (Gg) is bred with the female (Ff, Gg). Which combinations of traits would Joshua expect? List the possible offspring traits from the figure.',
    imageUrl: '/parcc/scihs/p14.jpg',
    rationale: 'Short fur with grey and white; short fur with solid white.',
    textLimit: 120,
    textLimitUnit: 'words',
    standardIds: [stdId('HS-LS3-3')],
  }),
  Q({
    id: 'scihs_08a',
    type: 'multiple_choice',
    prompt:
      'A male with short fur (FF) and white coat (Gg) is bred with the female (Ff, Gg). Can Joshua expect offspring with long fur and a grey-and-white coat?',
    options: ['Yes', 'No'],
    correct: [1],
    imageUrl: '/parcc/scihs/p15.jpg',
    rationale: 'B No',
    standardIds: [stdId('HS-LS3-3')],
  }),
  Q({
    id: 'scihs_08b',
    type: 'multiple_choice',
    prompt: 'Which statement explains whether Joshua can expect offspring with all of the desired traits?',
    options: [
      'The female can contribute F and f to its offspring, and therefore some of its offspring can have long fur.',
      'The female can contribute G and g to its offspring, and therefore some of its offspring can have a grey and white coat.',
      'The male can only contribute F to its offspring, and therefore all of its offspring will have short fur.',
      'The male can contribute G and g to its offspring, and therefore some of its offspring can have a grey and white coat.',
    ],
    correct: [2],
    imageUrl: '/parcc/scihs/p15.jpg',
    rationale: 'C',
    standardIds: [stdId('HS-LS3-3')],
  }),
])

export function parccBankTests(): Test[] {
  return [g3, g4, g5, g6, g7, g8, sci5, scihs]
}

function needsRefresh(existing: Test, fresh: Test) {
  if (!existing.bank || existing.classId) return true
  if (existing.itemBank !== PARCC_BANK) return true
  if (existing.name !== fresh.name) return true
  if (existing.questions.length !== fresh.questions.length) return true
  return false
}

function parccQuestionItems(tests: Test[]): Question[] {
  return tests
    .filter((t) => t.itemBank === PARCC_BANK && t.bank && !t.classId)
    .flatMap((t) =>
      t.questions.map((q) => ({
        ...q,
        id: `qb_${t.id}_${q.id}`,
        itemBank: PARCC_BANK,
        sourceSet: t.name,
        sectionId: undefined,
      })),
    )
}

export function injectParccBank(s: AppState): AppState {
  const fresh = parccBankTests()
  let tests = s.tests
  let changed = false
  for (const t of fresh) {
    const existing = tests.find((x) => x.id === t.id)
    if (!existing) {
      tests = [...tests, t]
      changed = true
    } else if (needsRefresh(existing, t)) {
      tests = tests.map((x) => (x.id === t.id ? t : x))
      changed = true
    }
  }
  const tagged = tests.map((t) => {
    if (t.id !== 't_g8_2019') return t
    if (!t.bank || t.classId) return t
    if (t.itemBank === PARCC_BANK) return t
    changed = true
    return { ...t, itemBank: PARCC_BANK }
  })
  tests = tagged
  const extra = parccStandards()
  const bank = s.standards?.bank || []
  const have = new Set(bank.map((x) => x.id))
  const add = extra.filter((x) => !have.has(x.id))
  const freshQ = parccQuestionItems(tests)
  const kept = (s.questionBank || []).filter((q) => q.itemBank !== PARCC_BANK)
  const currentParcc = (s.questionBank || []).filter((q) => q.itemBank === PARCC_BANK)
  const qChanged = currentParcc.length !== freshQ.length || currentParcc.some((q, i) => q.id !== freshQ[i]?.id)
  if (qChanged) changed = true
  if (!changed && !add.length) return s
  return {
    ...s,
    tests,
    questionBank: qChanged ? [...kept, ...freshQ] : s.questionBank || [],
    standards: add.length ? { ...s.standards, bank: [...bank, ...add] } : s.standards,
  }
}
