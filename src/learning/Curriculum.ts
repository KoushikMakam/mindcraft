/**
 * Age-adaptive curriculum system
 * Defines what topics and difficulty levels are appropriate for each age group.
 * The AI Question Engine uses this to generate appropriate content.
 */

export interface TopicConfig {
  id: string
  name: string
  description: string
  subtopics: string[]
}

export interface CurriculumLevel {
  ageRange: [number, number]
  grade: string
  math: TopicConfig[]
  science: TopicConfig[]
  logic: TopicConfig[]
  language: TopicConfig[]
}

export const curriculum: CurriculumLevel[] = [
  {
    ageRange: [5, 6],
    grade: 'K-1',
    math: [
      { id: 'counting', name: 'Counting', description: 'Count objects 1-100', subtopics: ['count to 20', 'count to 50', 'count to 100', 'skip counting by 2s'] },
      { id: 'basic-add', name: 'Addition', description: 'Add numbers up to 10', subtopics: ['add within 5', 'add within 10', 'add with pictures'] },
      { id: 'basic-sub', name: 'Subtraction', description: 'Subtract within 10', subtopics: ['subtract within 5', 'subtract within 10', 'take away'] },
      { id: 'shapes-basic', name: 'Shapes', description: 'Identify basic shapes', subtopics: ['circle', 'square', 'triangle', 'rectangle'] },
    ],
    science: [
      { id: 'animals-basic', name: 'Animals', description: 'Animal types and sounds', subtopics: ['farm animals', 'wild animals', 'pet animals', 'animal sounds'] },
      { id: 'colors', name: 'Colors', description: 'Identify and mix colors', subtopics: ['primary colors', 'mixing colors', 'colors in nature'] },
      { id: 'senses', name: '5 Senses', description: 'Learn about our senses', subtopics: ['sight', 'hearing', 'touch', 'smell', 'taste'] },
      { id: 'weather-basic', name: 'Weather', description: 'Types of weather', subtopics: ['sunny', 'rainy', 'cloudy', 'windy'] },
    ],
    logic: [
      { id: 'sorting', name: 'Sorting', description: 'Sort by color, size, shape', subtopics: ['sort by color', 'sort by size', 'sort by shape'] },
      { id: 'patterns-basic', name: 'Patterns', description: 'AB, ABC patterns', subtopics: ['AB patterns', 'ABC patterns', 'color patterns'] },
      { id: 'matching', name: 'Matching', description: 'Match pairs', subtopics: ['match same', 'match opposites', 'match pairs'] },
    ],
    language: [
      { id: 'letters', name: 'Letters', description: 'Alphabet recognition', subtopics: ['uppercase', 'lowercase', 'letter sounds'] },
      { id: 'simple-words', name: 'Simple Words', description: '3-4 letter words', subtopics: ['CVC words', 'sight words', 'rhyming words'] },
      { id: 'phonics', name: 'Phonics', description: 'Letter sounds', subtopics: ['beginning sounds', 'ending sounds', 'vowel sounds'] },
    ],
  },
  {
    ageRange: [7, 8],
    grade: '2-3',
    math: [
      { id: 'multiplication', name: 'Multiplication', description: 'Times tables up to 10', subtopics: ['2x table', '3x table', '5x table', '10x table', 'mixed tables'] },
      { id: 'division-intro', name: 'Division', description: 'Divide within 100', subtopics: ['divide by 2', 'divide by 5', 'divide by 10', 'remainders'] },
      { id: 'fractions-intro', name: 'Fractions', description: 'Halves, thirds, quarters', subtopics: ['half', 'quarter', 'third', 'comparing fractions'] },
      { id: 'addition-3digit', name: 'Big Addition', description: 'Add up to 999', subtopics: ['add 2-digit', 'add 3-digit', 'carry over', 'word problems'] },
      { id: 'time-money', name: 'Time & Money', description: 'Tell time, count money', subtopics: ['clock reading', 'elapsed time', 'counting coins', 'making change'] },
      { id: 'measurement', name: 'Measurement', description: 'Length, weight, capacity', subtopics: ['centimeters', 'meters', 'kilograms', 'liters'] },
    ],
    science: [
      { id: 'plants', name: 'Plants', description: 'How plants grow', subtopics: ['parts of a plant', 'photosynthesis basics', 'seed growth', 'types of plants'] },
      { id: 'human-body', name: 'Human Body', description: 'Body systems basics', subtopics: ['skeleton', 'muscles', 'digestion', 'heart and blood'] },
      { id: 'magnets', name: 'Magnets & Forces', description: 'Push, pull, magnets', subtopics: ['push and pull', 'magnetic materials', 'poles', 'gravity'] },
      { id: 'weather-water', name: 'Water Cycle', description: 'Weather and water', subtopics: ['evaporation', 'condensation', 'precipitation', 'clouds'] },
      { id: 'habitats', name: 'Habitats', description: 'Where animals live', subtopics: ['forest', 'ocean', 'desert', 'arctic'] },
    ],
    logic: [
      { id: 'sequences', name: 'Sequences', description: 'Number and shape sequences', subtopics: ['number sequences', 'shape sequences', 'growing patterns'] },
      { id: 'sudoku-4x4', name: 'Sudoku 4×4', description: 'Simple sudoku grids', subtopics: ['fill missing numbers', 'row rules', 'column rules'] },
      { id: 'coding-basics', name: 'Coding Basics', description: 'Sequence of instructions', subtopics: ['step by step', 'loops', 'if-then'] },
      { id: 'odd-one-out', name: 'Odd One Out', description: 'Find what doesn\'t belong', subtopics: ['by shape', 'by number', 'by category'] },
    ],
    language: [
      { id: 'spelling-common', name: 'Spelling', description: 'Common word spelling', subtopics: ['sight words', 'double letters', 'silent letters', 'vowel pairs'] },
      { id: 'sentences', name: 'Sentences', description: 'Build correct sentences', subtopics: ['capital letters', 'full stops', 'question marks', 'word order'] },
      { id: 'vocabulary-2', name: 'Vocabulary', description: 'Expanding word knowledge', subtopics: ['synonyms', 'antonyms', 'homophones', 'compound words'] },
      { id: 'reading-comp', name: 'Reading', description: 'Short passage comprehension', subtopics: ['main idea', 'details', 'sequence', 'prediction'] },
    ],
  },
  {
    ageRange: [9, 10],
    grade: '4-5',
    math: [
      { id: 'long-division', name: 'Long Division', description: 'Divide larger numbers', subtopics: ['2-digit divisor', '3-digit dividend', 'with remainders', 'word problems'] },
      { id: 'decimals', name: 'Decimals', description: 'Decimal operations', subtopics: ['place value', 'add decimals', 'subtract decimals', 'multiply decimals'] },
      { id: 'fractions-ops', name: 'Fraction Operations', description: 'Add, subtract, compare fractions', subtopics: ['add fractions', 'subtract fractions', 'equivalent fractions', 'mixed numbers'] },
      { id: 'geometry-area', name: 'Geometry', description: 'Area, perimeter, angles', subtopics: ['perimeter', 'area of rectangles', 'area of triangles', 'angles'] },
      { id: 'data-graphs', name: 'Data & Graphs', description: 'Read and create graphs', subtopics: ['bar graphs', 'line graphs', 'mean average', 'probability'] },
      { id: 'factors-multiples', name: 'Factors & Multiples', description: 'HCF, LCM, prime numbers', subtopics: ['factors', 'multiples', 'prime numbers', 'HCF and LCM'] },
    ],
    science: [
      { id: 'ecosystems', name: 'Ecosystems', description: 'Food chains, biodiversity', subtopics: ['food chains', 'food webs', 'producers/consumers', 'decomposers'] },
      { id: 'electricity', name: 'Electricity', description: 'Circuits and conductors', subtopics: ['simple circuits', 'conductors/insulators', 'series/parallel', 'switches'] },
      { id: 'solar-system', name: 'Solar System', description: 'Planets, moon, sun', subtopics: ['planets order', 'earth and moon', 'sun', 'day and night', 'seasons'] },
      { id: 'states-matter', name: 'States of Matter', description: 'Solid, liquid, gas changes', subtopics: ['properties', 'melting/freezing', 'evaporation/condensation', 'water cycle'] },
      { id: 'forces-motion', name: 'Forces & Motion', description: 'Gravity, friction, air resistance', subtopics: ['gravity', 'friction', 'air resistance', 'balanced forces'] },
      { id: 'light-sound', name: 'Light & Sound', description: 'How light and sound travel', subtopics: ['reflection', 'refraction', 'shadows', 'sound waves', 'pitch'] },
    ],
    logic: [
      { id: 'sudoku-6x6', name: 'Sudoku 6×6', description: 'Intermediate sudoku', subtopics: ['6x6 grids', 'logic elimination', 'naked pairs'] },
      { id: 'coding-loops', name: 'Coding: Loops', description: 'Repeat and loop patterns', subtopics: ['for loops', 'while conditions', 'nested loops', 'debug errors'] },
      { id: 'logic-gates', name: 'Logic Puzzles', description: 'If/then, AND/OR reasoning', subtopics: ['if-then', 'AND logic', 'OR logic', 'NOT logic'] },
      { id: 'spatial', name: 'Spatial Reasoning', description: '3D shapes, rotations, mirrors', subtopics: ['3D shapes', 'nets of cubes', 'rotation', 'mirror reflection'] },
      { id: 'strategy', name: 'Strategy', description: 'Planning and optimization', subtopics: ['shortest path', 'resource planning', 'puzzle solving', 'step optimization'] },
    ],
    language: [
      { id: 'grammar-adv', name: 'Grammar', description: 'Parts of speech, tenses', subtopics: ['nouns/verbs/adjectives', 'past/present/future', 'adverbs', 'prepositions'] },
      { id: 'spelling-adv', name: 'Advanced Spelling', description: 'Tricky patterns and rules', subtopics: ['prefixes', 'suffixes', 'ie/ei rules', 'silent letters', 'homophones'] },
      { id: 'writing', name: 'Writing', description: 'Paragraphs and stories', subtopics: ['topic sentences', 'supporting details', 'conclusions', 'story structure'] },
      { id: 'vocabulary-adv', name: 'Vocabulary', description: 'Advanced word knowledge', subtopics: ['root words', 'prefixes/suffixes meaning', 'context clues', 'idioms'] },
      { id: 'comprehension', name: 'Comprehension', description: 'Deeper text understanding', subtopics: ['inference', 'author purpose', 'compare/contrast', 'summarize'] },
    ],
  },
  {
    ageRange: [11, 12],
    grade: '6-7',
    math: [
      { id: 'algebra-intro', name: 'Algebra', description: 'Variables and equations', subtopics: ['variables', 'simple equations', 'expressions', 'inequalities'] },
      { id: 'ratios', name: 'Ratios & Proportions', description: 'Ratio, rate, percent', subtopics: ['ratios', 'proportions', 'percentages', 'rate problems'] },
      { id: 'integers', name: 'Integers', description: 'Negative numbers operations', subtopics: ['number line', 'add integers', 'subtract integers', 'multiply/divide'] },
      { id: 'geometry-adv', name: 'Advanced Geometry', description: 'Volume, surface area, transformations', subtopics: ['volume', 'surface area', 'transformations', 'coordinate geometry'] },
      { id: 'statistics', name: 'Statistics', description: 'Mean, median, mode, range', subtopics: ['mean', 'median', 'mode', 'range', 'data interpretation'] },
    ],
    science: [
      { id: 'cells', name: 'Cells', description: 'Cell structure and function', subtopics: ['plant cells', 'animal cells', 'organelles', 'cell division'] },
      { id: 'chemistry-basic', name: 'Chemistry', description: 'Elements, compounds, reactions', subtopics: ['elements', 'compounds', 'mixtures', 'simple reactions'] },
      { id: 'energy', name: 'Energy', description: 'Types and transformations', subtopics: ['kinetic/potential', 'thermal', 'electrical', 'energy transfer'] },
      { id: 'earth-systems', name: 'Earth Systems', description: 'Geology, atmosphere', subtopics: ['rock cycle', 'plate tectonics', 'atmosphere layers', 'climate'] },
      { id: 'reproduction', name: 'Life Cycles', description: 'Reproduction and growth', subtopics: ['plant reproduction', 'animal life cycles', 'genetics basics', 'adaptation'] },
    ],
    logic: [
      { id: 'algorithms', name: 'Algorithms', description: 'Step-by-step problem solving', subtopics: ['flowcharts', 'sorting algorithms', 'search algorithms', 'efficiency'] },
      { id: 'coding-functions', name: 'Coding: Functions', description: 'Modular thinking', subtopics: ['functions', 'parameters', 'return values', 'decomposition'] },
      { id: 'probability', name: 'Probability', description: 'Chance and likelihood', subtopics: ['simple probability', 'experiments', 'combinations', 'tree diagrams'] },
      { id: 'critical-thinking', name: 'Critical Thinking', description: 'Analyze and evaluate', subtopics: ['arguments', 'evidence', 'fallacies', 'bias'] },
    ],
    language: [
      { id: 'essay-writing', name: 'Essay Writing', description: 'Structured arguments', subtopics: ['thesis statement', 'body paragraphs', 'evidence', 'conclusion'] },
      { id: 'literary-devices', name: 'Literary Devices', description: 'Metaphor, simile, etc.', subtopics: ['metaphor', 'simile', 'personification', 'alliteration'] },
      { id: 'advanced-grammar', name: 'Advanced Grammar', description: 'Complex sentences', subtopics: ['clauses', 'passive voice', 'reported speech', 'conditionals'] },
      { id: 'vocabulary-roots', name: 'Word Roots', description: 'Latin and Greek roots', subtopics: ['Latin roots', 'Greek roots', 'etymology', 'academic vocabulary'] },
    ],
  },
]

/**
 * Get curriculum for a specific age
 */
export function getCurriculumForAge(age: number): CurriculumLevel {
  const level = curriculum.find(
    (c) => age >= c.ageRange[0] && age <= c.ageRange[1]
  )
  // Default to grade 4-5 if age not found
  return level || curriculum[2]
}

/**
 * Get AI prompt context for generating questions at the right level
 */
export function getAIPromptContext(age: number, subject: string, topic?: string): string {
  const level = getCurriculumForAge(age)
  const subjectTopics = level[subject as keyof Pick<CurriculumLevel, 'math' | 'science' | 'logic' | 'language'>]
  
  if (!subjectTopics) return ''

  const topicConfig = topic
    ? (subjectTopics as TopicConfig[]).find((t) => t.id === topic)
    : undefined

  return `
Student age: ${age} years old (${level.grade})
Subject: ${subject}
${topicConfig ? `Topic: ${topicConfig.name} - ${topicConfig.description}` : ''}
${topicConfig ? `Subtopics to cover: ${topicConfig.subtopics.join(', ')}` : ''}
Difficulty should match grade ${level.grade} curriculum standards.
Questions must be age-appropriate, encouraging, and fun.
Use simple language. Avoid scary or stressful framing.
`.trim()
}
