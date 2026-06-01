/**
 * Static Question Bank — Fallback when AI is unavailable (offline mode)
 * Organized by subject, difficulty, and age range
 */

import type { QuestionData } from '../store/gameStore'

interface BankQuestion {
  question: string
  options: string[]
  correctIndex: number
  hint: string
  explanation: string
  topic: string
  ageMin: number
  ageMax: number
}

const mathQuestions: BankQuestion[] = [
  // Ages 5-6
  { question: '🍎 If you have 3 apples and get 2 more, how many do you have?', options: ['4', '5', '6', '3'], correctIndex: 1, hint: 'Count on your fingers! 3... then add 2 more.', explanation: '3 + 2 = 5. When we add, we put groups together!', topic: 'addition', ageMin: 5, ageMax: 6 },
  { question: '🐱 How many legs do 2 cats have together?', options: ['4', '6', '8', '10'], correctIndex: 2, hint: 'Each cat has 4 legs. Count them twice!', explanation: 'Each cat has 4 legs. 4 + 4 = 8 legs!', topic: 'multiplication', ageMin: 5, ageMax: 6 },
  { question: '🔴 What shape has 3 sides?', options: ['Square', 'Triangle', 'Circle', 'Rectangle'], correctIndex: 1, hint: 'Think of a slice of pizza!', explanation: 'A triangle always has exactly 3 sides and 3 corners!', topic: 'shapes', ageMin: 5, ageMax: 6 },
  { question: '🧸 You have 5 teddy bears. You give 2 away. How many are left?', options: ['2', '4', '3', '1'], correctIndex: 2, hint: 'Start at 5 and count back 2.', explanation: '5 - 2 = 3. When we take away, the number gets smaller!', topic: 'subtraction', ageMin: 5, ageMax: 6 },
  // Ages 7-8
  { question: '🌟 What is 7 × 3?', options: ['18', '21', '24', '28'], correctIndex: 1, hint: 'Think of it as 7 + 7 + 7!', explanation: '7 × 3 = 21. Multiplication is like adding the same number multiple times!', topic: 'multiplication', ageMin: 7, ageMax: 8 },
  { question: '🍕 A pizza has 8 slices. You eat 1/4. How many slices did you eat?', options: ['1', '2', '3', '4'], correctIndex: 1, hint: '1/4 means dividing into 4 equal parts. 8 ÷ 4 = ?', explanation: '1/4 of 8 = 8 ÷ 4 = 2 slices. Fractions divide things into equal parts!', topic: 'fractions', ageMin: 7, ageMax: 8 },
  { question: '⏰ If you start homework at 3:30 and finish at 4:15, how long did it take?', options: ['35 minutes', '45 minutes', '55 minutes', '1 hour'], correctIndex: 1, hint: 'Count from 3:30 to 4:00 first, then add the rest!', explanation: '3:30 to 4:00 = 30 min, plus 4:00 to 4:15 = 15 min. Total: 45 minutes!', topic: 'time', ageMin: 7, ageMax: 8 },
  { question: '🎲 What is 156 + 287?', options: ['343', '433', '443', '453'], correctIndex: 2, hint: 'Add ones first (6+7=13), then tens, then hundreds!', explanation: '156 + 287 = 443. Remember to carry over when digits add up to more than 9!', topic: 'addition', ageMin: 7, ageMax: 8 },
  // Ages 9-10
  { question: '📐 What is the area of a rectangle that is 8cm long and 5cm wide?', options: ['13 cm²', '26 cm²', '40 cm²', '45 cm²'], correctIndex: 2, hint: 'Area = length × width', explanation: 'Area = 8 × 5 = 40 cm². For rectangles, multiply length by width!', topic: 'geometry', ageMin: 9, ageMax: 10 },
  { question: '🔢 What is 3/4 + 1/4?', options: ['4/8', '1', '4/4', 'Both B and C'], correctIndex: 3, hint: 'When denominators are the same, just add the top numbers!', explanation: '3/4 + 1/4 = 4/4 = 1. When fractions have the same denominator, add the numerators!', topic: 'fractions', ageMin: 9, ageMax: 10 },
  { question: '📊 The average of 4, 8, and 6 is...?', options: ['4', '5', '6', '7'], correctIndex: 2, hint: 'Add all numbers, then divide by how many numbers there are!', explanation: '(4 + 8 + 6) ÷ 3 = 18 ÷ 3 = 6. Mean = sum ÷ count!', topic: 'statistics', ageMin: 9, ageMax: 10 },
  // Ages 11-12
  { question: '🧮 Solve: 3x + 5 = 20. What is x?', options: ['3', '4', '5', '6'], correctIndex: 2, hint: 'First subtract 5 from both sides, then divide by 3!', explanation: '3x + 5 = 20 → 3x = 15 → x = 5. Undo operations in reverse order!', topic: 'algebra', ageMin: 11, ageMax: 12 },
  { question: '📈 What is 35% of 200?', options: ['35', '60', '70', '75'], correctIndex: 2, hint: '35% = 35/100. Multiply by 200!', explanation: '35% of 200 = (35/100) × 200 = 70. Percent means "per hundred"!', topic: 'percentages', ageMin: 11, ageMax: 12 },
]

const scienceQuestions: BankQuestion[] = [
  // Ages 5-6
  { question: '🌈 What are the 3 primary colors?', options: ['Red, Blue, Yellow', 'Red, Green, Blue', 'Pink, Purple, Orange', 'Black, White, Gray'], correctIndex: 0, hint: 'Think of paint mixing! These colors make all other colors.', explanation: 'Red, blue, and yellow are primary colors — you can mix them to make every other color!', topic: 'colors', ageMin: 5, ageMax: 6 },
  { question: '🐶 Which animal says "Moo"?', options: ['Dog', 'Cat', 'Cow', 'Duck'], correctIndex: 2, hint: 'This big animal gives us milk!', explanation: 'Cows say "Moo"! They live on farms and give us milk.', topic: 'animals', ageMin: 5, ageMax: 6 },
  { question: '☀️ What makes the sky bright during the day?', options: ['The Moon', 'Stars', 'The Sun', 'Clouds'], correctIndex: 2, hint: 'It\'s a big, hot ball of light!', explanation: 'The Sun is our closest star! It gives us light and warmth during the day.', topic: 'weather', ageMin: 5, ageMax: 6 },
  // Ages 7-8
  { question: '🌱 What do plants need to make food?', options: ['Just water', 'Sunlight, water, and CO₂', 'Only soil', 'Darkness'], correctIndex: 1, hint: 'Plants use a special process called photosynthesis!', explanation: 'Photosynthesis uses sunlight + water + carbon dioxide to make sugar (food) for the plant!', topic: 'plants', ageMin: 7, ageMax: 8 },
  { question: '🧲 Which material will a magnet pick up?', options: ['Wood', 'Plastic', 'Iron nail', 'Paper'], correctIndex: 2, hint: 'Magnets attract metals that contain iron!', explanation: 'Magnets attract ferromagnetic materials like iron, steel, nickel, and cobalt!', topic: 'magnets', ageMin: 7, ageMax: 8 },
  { question: '💧 What happens to water when it boils?', options: ['It freezes', 'It becomes steam (gas)', 'It stays the same', 'It becomes ice'], correctIndex: 1, hint: 'When water gets very hot (100°C), it changes state!', explanation: 'Boiling turns liquid water into water vapor (steam). This is called evaporation!', topic: 'water-cycle', ageMin: 7, ageMax: 8 },
  // Ages 9-10
  { question: '⚡ What completes an electrical circuit?', options: ['A gap in the wire', 'A closed loop of wire + battery', 'Only a battery', 'Magnets'], correctIndex: 1, hint: 'Electricity needs a complete path to flow!', explanation: 'A circuit needs: a power source (battery), conductors (wire), and a complete loop with no gaps!', topic: 'electricity', ageMin: 9, ageMax: 10 },
  { question: '🪐 Which planet is closest to the Sun?', options: ['Venus', 'Earth', 'Mercury', 'Mars'], correctIndex: 2, hint: 'It\'s the smallest planet too! Named after a speedy Roman god.', explanation: 'Mercury is closest to the Sun! It\'s small and has extreme temperatures.', topic: 'solar-system', ageMin: 9, ageMax: 10 },
  { question: '🦁 In a food chain, what is a "producer"?', options: ['Lion', 'Rabbit', 'Grass', 'Mushroom'], correctIndex: 2, hint: 'Producers make their own food using sunlight!', explanation: 'Plants are producers — they make food from sunlight via photosynthesis. Animals eat them!', topic: 'ecosystems', ageMin: 9, ageMax: 10 },
  // Ages 11-12
  { question: '🔬 What is the powerhouse of the cell?', options: ['Nucleus', 'Mitochondria', 'Cell membrane', 'Ribosome'], correctIndex: 1, hint: 'This organelle converts food into energy (ATP)!', explanation: 'Mitochondria generate ATP (energy) through cellular respiration. Every cell needs energy!', topic: 'cells', ageMin: 11, ageMax: 12 },
  { question: '⚗️ What is H₂O?', options: ['Hydrogen gas', 'Oxygen', 'Water', 'Carbon dioxide'], correctIndex: 2, hint: 'H₂O means 2 hydrogen atoms + 1 oxygen atom bonded together!', explanation: 'H₂O is water! The chemical formula tells us: 2 hydrogen atoms + 1 oxygen atom.', topic: 'chemistry', ageMin: 11, ageMax: 12 },
]

const logicQuestions: BankQuestion[] = [
  // Ages 5-6
  { question: '🟡 What comes next? 🔴🔵🔴🔵🔴...', options: ['🔴', '🔵', '🟡', '🟢'], correctIndex: 1, hint: 'Look at the pattern! Red, blue, red, blue, red...', explanation: 'It\'s an AB pattern! Red-Blue repeats, so blue comes next!', topic: 'patterns', ageMin: 5, ageMax: 6 },
  { question: '🧩 Which one does NOT belong? 🐕 🐈 🐟 🐇', options: ['Dog', 'Cat', 'Fish', 'Rabbit'], correctIndex: 2, hint: 'Three of these live on land...', explanation: 'Fish lives in water, while dogs, cats, and rabbits are land animals!', topic: 'sorting', ageMin: 5, ageMax: 6 },
  // Ages 7-8
  { question: '🔢 What is the next number? 2, 4, 6, 8, ...', options: ['9', '10', '11', '12'], correctIndex: 1, hint: 'Each number goes up by the same amount!', explanation: 'The pattern adds 2 each time: 2, 4, 6, 8, 10. These are even numbers!', topic: 'sequences', ageMin: 7, ageMax: 8 },
  { question: '🤖 You tell a robot: "Step forward 3 times, turn right, step forward 2 times." How many total steps?', options: ['3', '4', '5', '6'], correctIndex: 2, hint: 'Add up all the "step forward" instructions!', explanation: '3 steps + 2 steps = 5 total steps. The turn doesn\'t count as a step!', topic: 'coding', ageMin: 7, ageMax: 8 },
  { question: '🧠 If all Zorks are blue, and Pip is a Zork, what color is Pip?', options: ['Red', 'Green', 'Blue', 'We don\'t know'], correctIndex: 2, hint: 'ALL Zorks are blue. Pip IS a Zork. So...', explanation: 'If all Zorks are blue, and Pip is a Zork, then Pip must be blue! This is logical deduction.', topic: 'logic', ageMin: 7, ageMax: 8 },
  // Ages 9-10
  { question: '🔄 What is the next number? 1, 1, 2, 3, 5, 8, ...', options: ['10', '11', '12', '13'], correctIndex: 3, hint: 'Each number is the sum of the two before it!', explanation: '5 + 8 = 13. This is the Fibonacci sequence — each number = sum of the two before it!', topic: 'sequences', ageMin: 9, ageMax: 10 },
  { question: '🗺️ You need to cross a river. You can swim (10 min), take the bridge (15 min but safe), or wait for a boat (5 min wait + 3 min ride). Fastest way?', options: ['Swim', 'Bridge', 'Boat', 'All the same'], correctIndex: 2, hint: 'Calculate total time for each option!', explanation: 'Boat: 5 + 3 = 8 min. Swim: 10 min. Bridge: 15 min. Boat is fastest at 8 minutes!', topic: 'strategy', ageMin: 9, ageMax: 10 },
  // Ages 11-12
  { question: '💻 A loop runs 4 times and prints "Hi" each time. How many "Hi"s appear?', options: ['1', '3', '4', '8'], correctIndex: 2, hint: 'A loop repeats the code inside it exactly the number of times specified!', explanation: 'The loop runs 4 times, printing "Hi" each time = 4 "Hi"s. Loops repeat instructions!', topic: 'algorithms', ageMin: 11, ageMax: 12 },
  { question: '🎲 If you flip a fair coin twice, what\'s the probability of getting 2 heads?', options: ['1/2', '1/3', '1/4', '1/8'], correctIndex: 2, hint: 'Multiply the probability of each independent event!', explanation: 'P(heads) = 1/2. For two flips: 1/2 × 1/2 = 1/4. Each flip is independent!', topic: 'probability', ageMin: 11, ageMax: 12 },
]

const languageQuestions: BankQuestion[] = [
  // Ages 5-6
  { question: '🔤 What letter does "Ball" start with?', options: ['A', 'B', 'C', 'D'], correctIndex: 1, hint: 'Say "Ball" slowly — what sound does it start with?', explanation: 'Ball starts with "B"! The /b/ sound is made by pressing your lips together.', topic: 'letters', ageMin: 5, ageMax: 6 },
  { question: '🎵 Which word rhymes with "Cat"?', options: ['Dog', 'Hat', 'Cup', 'Car'], correctIndex: 1, hint: 'Rhyming words end with the same sound! Cat... at...', explanation: 'Cat and Hat both end in "-at"! Rhyming words share the same ending sound.', topic: 'phonics', ageMin: 5, ageMax: 6 },
  // Ages 7-8
  { question: '📝 Which spelling is correct?', options: ['becuz', 'becaus', 'because', 'becuase'], correctIndex: 2, hint: 'Sound it out: be-cause', explanation: '"Because" is the correct spelling. It\'s a tricky word — try remembering: Big Elephants Can Always Understand Small Elephants!', topic: 'spelling', ageMin: 7, ageMax: 8 },
  { question: '📖 "The dog quickly ran home." What is the verb?', options: ['dog', 'quickly', 'ran', 'home'], correctIndex: 2, hint: 'A verb is an action word — what is being DONE?', explanation: '"Ran" is the verb (action word). The dog is DOING the running!', topic: 'grammar', ageMin: 7, ageMax: 8 },
  { question: '🔀 What is the opposite of "hot"?', options: ['warm', 'cold', 'cool', 'frozen'], correctIndex: 1, hint: 'Think of the most opposite meaning!', explanation: '"Cold" is the antonym (opposite) of "hot". Antonyms are words with opposite meanings!', topic: 'vocabulary', ageMin: 7, ageMax: 8 },
  // Ages 9-10
  { question: '✍️ Which sentence uses a comma correctly?', options: ['I like, pizza.', 'I like pizza, pasta, and salad.', 'I, like pizza.', 'I like pizza pasta, and salad.'], correctIndex: 1, hint: 'Commas separate items in a list!', explanation: 'Use commas between items in a list: item1, item2, and item3. This is called the "serial comma"!', topic: 'grammar', ageMin: 9, ageMax: 10 },
  { question: '📚 "The wind whispered through the trees." This is an example of...', options: ['Simile', 'Personification', 'Metaphor', 'Alliteration'], correctIndex: 1, hint: 'The wind is doing something only humans can do!', explanation: 'Personification gives human qualities to non-human things. Wind can\'t actually whisper — that\'s a human action!', topic: 'literary-devices', ageMin: 9, ageMax: 10 },
  { question: '🔤 What does the prefix "un-" mean in "unhappy"?', options: ['Very', 'Not', 'Again', 'Before'], correctIndex: 1, hint: 'If happy means glad, unhappy means...', explanation: 'The prefix "un-" means "not" or "opposite of". Unhappy = not happy!', topic: 'vocabulary', ageMin: 9, ageMax: 10 },
  // Ages 11-12
  { question: '📝 "She said that she would come." This is an example of...', options: ['Direct speech', 'Reported speech', 'Active voice', 'Passive voice'], correctIndex: 1, hint: 'The words are being reported by someone else, not quoted directly!', explanation: 'Reported (indirect) speech tells what someone said without quoting them directly. Direct would be: She said, "I will come."', topic: 'grammar', ageMin: 11, ageMax: 12 },
  { question: '📖 What does "benevolent" mean?', options: ['Evil', 'Kind and generous', 'Brave', 'Confused'], correctIndex: 1, hint: '"Bene" is a Latin root meaning "good" or "well"!', explanation: 'Benevolent means kind and well-meaning. "Bene" (good) + "volent" (wishing) = good-wishing!', topic: 'vocabulary', ageMin: 11, ageMax: 12 },
]

const allQuestions: Record<string, BankQuestion[]> = {
  math: mathQuestions,
  science: scienceQuestions,
  logic: logicQuestions,
  language: languageQuestions,
}

// Track asked questions to avoid repeats
const askedQuestionIds = new Set<string>()

export function getStaticQuestion(
  subject: string,
  difficulty: string,
  age: number
): QuestionData {
  const bank = allQuestions[subject] || mathQuestions
  
  // Filter by age range
  const ageFiltered = bank.filter(q => age >= q.ageMin && age <= q.ageMax)
  const pool = ageFiltered.length > 0 ? ageFiltered : bank

  // Avoid repeats: filter out already-asked questions
  const unseenKey = (q: BankQuestion) => `${subject}_${q.question}`
  let unseen = pool.filter(q => !askedQuestionIds.has(unseenKey(q)))
  
  // If all questions asked, reset and start over
  if (unseen.length === 0) {
    pool.forEach(q => askedQuestionIds.delete(unseenKey(q)))
    unseen = pool
  }

  // Pick random from unseen
  const q = unseen[Math.floor(Math.random() * unseen.length)]
  askedQuestionIds.add(unseenKey(q))

  return {
    id: `static_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    question: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    hint: q.hint,
    explanation: q.explanation,
    subject,
    topic: q.topic,
    difficulty: difficulty as 'easy' | 'medium' | 'hard',
  }
}
