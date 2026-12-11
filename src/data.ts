export type Status = 'Draft' | 'Published' | 'Edited – unpublished changes'

export const lessonColors = [
  { name: 'Blue', value: '#4f7cf0' },
  { name: 'Green', value: '#34a874' },
  { name: 'Teal', value: '#22a2a8' },
  { name: 'Purple', value: '#8b63e0' },
  { name: 'Pink', value: '#e0609e' },
  { name: 'Orange', value: '#ef8838' },
  { name: 'Amber', value: '#d99a1e' },
  { name: 'Red', value: '#e05656' },
  { name: 'Indigo', value: '#5b5fd6' },
  { name: 'Slate', value: '#64748b' },
]

// Bloom's taxonomy levels used by quiz questions (level 1–6 = this order).
export const BLOOM_LEVELS = ['Remember', 'Understand', 'Apply', 'Analyse', 'Evaluate', 'Create'] as const
export type Bloom = (typeof BLOOM_LEVELS)[number]
// A quiz question. Text, options, hints and "why" lines may use <sup>/<sub> (rendered by MathText).
export type QuizQuestion = {
  id: number
  level: number // Bloom level number (1–6); kept in step with `bloom`
  bloom?: Bloom
  text: string
  options: string[]
  correct: number
  why?: string[] // one short line per option: why it is right / wrong
  hint: string // hint 1
  hint2?: string
  explanation: string
  attempted: number
  counts: number[]
}

// Lesson 1 "Powers" quiz: 18 questions, 3 per Bloom level.
const demoQuestions: QuizQuestion[] = [
  { id: 1, level: 1, bloom: 'Remember', text: 'What is the value of 3<sup>4</sup>?', options: ['12', '81', '64', '7'], correct: 1, why: ['That is 3 × 4; the exponent is not multiplied by the base.', '3 × 3 × 3 × 3 = 81.', '64 is 4<sup>3</sup>, the base and exponent were swapped.', 'That is 3 + 4.'], hint: 'Multiply 3 by itself.', hint2: '3 × 3 = 9, 9 × 3 = 27 … one more time.', explanation: '3 × 3 × 3 × 3 = 81.', attempted: 28, counts: [3, 23, 1, 1] },
  { id: 2, level: 1, bloom: 'Remember', text: 'In 6<sup>5</sup>, which number is the base?', options: ['5', '6', '30', '11'], correct: 1, why: ['5 is the exponent.', '6 is the number being multiplied.', '30 is 6 × 5, not part of the notation.', '11 is 6 + 5.'], hint: 'The base is the number being multiplied.', hint2: 'It\'s the big number, not the small raised one.', explanation: '6 is the number being multiplied.', attempted: 28, counts: [3, 23, 1, 1] },
  { id: 3, level: 1, bloom: 'Remember', text: 'What is any non-zero number to the power of 0?', options: ['0', '1', 'The number itself', 'It is undefined'], correct: 1, why: ['Power 0 does not mean “times 0”.', 'a<sup>0</sup> = 1, because a<sup>n</sup> ÷ a<sup>n</sup> = 1.', 'That is power 1.', 'It is defined for every non-zero number.'], hint: 'Think about 5<sup>3</sup> ÷ 5<sup>3</sup>.', hint2: 'Any number divided by itself is…?', explanation: 'a<sup>0</sup> = 1, because a<sup>n</sup> ÷ a<sup>n</sup> = 1.', attempted: 27, counts: [3, 22, 1, 1] },
  { id: 4, level: 2, bloom: 'Understand', text: 'Which shows 2<sup>5</sup> correctly?', options: ['2 × 5', '2 × 2 × 2 × 2 × 2', '5 × 5', '2 + 2 + 2 + 2 + 2'], correct: 1, why: ['That multiplies base by exponent.', 'Five 2s multiplied.', 'That is 5<sup>2</sup>.', 'That is repeated addition (= 10).'], hint: 'The exponent tells how many times the base is used as a factor.', hint2: 'Count five 2s, joined by ×.', explanation: 'Five 2s multiplied.', attempted: 27, counts: [4, 20, 2, 1] },
  { id: 5, level: 2, bloom: 'Understand', text: 'Why is 2<sup>−2</sup> equal to ¼?', options: ['A negative exponent makes the answer negative', '2<sup>−2</sup> = 1 ÷ 2<sup>2</sup> = 1 ÷ 4', '2 ÷ 2 ÷ 2 = ¼', '−2 × 2 = −4, then flip it'], correct: 1, why: ['Negative powers give fractions, not negative numbers.', 'A negative power means “one over” the positive power.', '2 ÷ 2 ÷ 2 = ½, not ¼.', 'The exponent is not multiplied by the base.'], hint: 'A negative power means “one over”.', hint2: 'First find 2<sup>2</sup>.', explanation: 'A negative power means “one over” the positive power.', attempted: 27, counts: [4, 20, 2, 1] },
  { id: 6, level: 2, bloom: 'Understand', text: 'Which statement about 10<sup>6</sup> is true?', options: ['It equals 60', 'It is 1 followed by 6 zeros', 'It is 6 followed by 10 zeros', 'It is 10 followed by 6 zeros'], correct: 1, why: ['That is 10 × 6.', '10<sup>6</sup> = 1 000 000.', 'Base and exponent are mixed up.', 'That would be 10<sup>7</sup>.'], hint: '10<sup>2</sup> = 100, 10<sup>3</sup> = 1000.', hint2: 'Count the zeros in the pattern.', explanation: '10<sup>6</sup> = 1 000 000.', attempted: 26, counts: [4, 19, 2, 1] },
  { id: 7, level: 3, bloom: 'Apply', text: 'Simplify 2<sup>3</sup> × 2<sup>4</sup>.', options: ['2<sup>7</sup>', '2<sup>12</sup>', '4<sup>7</sup>', '2<sup>1</sup>'], correct: 0, why: ['Same base, so add exponents: 3 + 4 = 7.', 'Exponents were multiplied.', 'Bases must not be multiplied.', 'Exponents were subtracted.'], hint: 'Same base – what do you do to the exponents when multiplying?', hint2: 'Add them.', explanation: 'Same base, so add exponents: 3 + 4 = 7.', attempted: 26, counts: [17, 4, 3, 2] },
  { id: 8, level: 3, bloom: 'Apply', text: 'Simplify 9<sup>6</sup> ÷ 9<sup>2</sup>.', options: ['9<sup>3</sup>', '9<sup>4</sup>', '9<sup>8</sup>', '1<sup>4</sup>'], correct: 1, why: ['Exponents were divided.', 'Subtract exponents: 6 − 2 = 4.', 'Exponents were added.', 'Bases must not be divided.'], hint: 'Dividing powers with the same base…', hint2: 'Subtract the exponents.', explanation: 'Subtract exponents: 6 − 2 = 4.', attempted: 26, counts: [4, 17, 3, 2] },
  { id: 9, level: 3, bloom: 'Apply', text: 'Simplify (5<sup>2</sup>)<sup>3</sup>.', options: ['5<sup>5</sup>', '5<sup>6</sup>', '5<sup>8</sup>', '15<sup>2</sup>'], correct: 1, why: ['Exponents were added.', 'Power of a power: 2 × 3 = 6.', 'That is 2<sup>3</sup> = 8, not 2 × 3.', 'The base does not change to 15.'], hint: 'Power of a power.', hint2: 'Multiply the exponents.', explanation: 'Power of a power: 2 × 3 = 6.', attempted: 25, counts: [4, 16, 3, 2] },
  { id: 10, level: 4, bloom: 'Analyse', text: 'Which expression is NOT equal to 2<sup>6</sup>?', options: ['2<sup>3</sup> × 2<sup>3</sup>', '(2<sup>2</sup>)<sup>3</sup>', '2<sup>8</sup> ÷ 2<sup>2</sup>', '2<sup>2</sup> × 3<sup>2</sup>'], correct: 3, why: ['3 + 3 = 6, so it equals 2<sup>6</sup>.', '2 × 3 = 6, equals 2<sup>6</sup>.', '8 − 2 = 6, equals 2<sup>6</sup>.', 'Different bases; it equals 4 × 9 = 36, not 64.'], hint: 'Simplify each option.', hint2: 'Check which one has a different base.', explanation: 'Different bases; it equals 4 × 9 = 36, not 64.', attempted: 25, counts: [6, 3, 2, 14] },
  { id: 11, level: 4, bloom: 'Analyse', text: 'A student wrote 3<sup>2</sup> × 3<sup>3</sup> = 9<sup>5</sup>. What was the mistake?', options: ['They multiplied the bases', 'They added the exponents', 'They subtracted the exponents', 'There is no mistake'], correct: 0, why: ['The base should stay 3; the answer is 3<sup>5</sup>.', 'Adding exponents was the correct step.', 'They did not subtract.', '9<sup>5</sup> is much larger than 3<sup>5</sup>.'], hint: 'Compare the base before and after.', hint2: 'Should the base change when multiplying powers?', explanation: 'The base should stay 3; the answer is 3<sup>5</sup>.', attempted: 25, counts: [14, 6, 3, 2] },
  { id: 12, level: 4, bloom: 'Analyse', text: 'Which is the largest?', options: ['2<sup>5</sup>', '5<sup>2</sup>', '3<sup>3</sup>', '4<sup>2</sup>'], correct: 0, why: ['2<sup>5</sup> = 32, the largest.', '5<sup>2</sup> = 25.', '3<sup>3</sup> = 27.', '4<sup>2</sup> = 16.'], hint: 'Work out each value.', hint2: '2<sup>5</sup> = 2 × 2 × 2 × 2 × 2.', explanation: '2<sup>5</sup> = 32, the largest.', attempted: 24, counts: [13, 6, 3, 2] },
  { id: 13, level: 5, bloom: 'Evaluate', text: 'Nimal says 4<sup>0</sup> = 0. Is he correct?', options: ['Yes, power 0 always gives 0', 'No, 4<sup>0</sup> = 1', 'No, 4<sup>0</sup> = 4', 'Yes, zero times anything is 0'], correct: 1, why: ['Power 0 gives 1, not 0.', 'Any non-zero number to the power 0 is 1.', '4 is 4<sup>1</sup>.', 'The exponent 0 does not mean “multiply by 0”.'], hint: 'Use 4<sup>2</sup> ÷ 4<sup>2</sup>.', hint2: 'What is any number divided by itself?', explanation: 'Any non-zero number to the power 0 is 1.', attempted: 24, counts: [6, 11, 4, 3] },
  { id: 14, level: 5, bloom: 'Evaluate', text: 'Which is the best way to simplify 7<sup>8</sup> ÷ 7<sup>5</sup>?', options: ['Work out 7<sup>8</sup> and 7<sup>5</sup>, then divide', 'Subtract exponents to get 7<sup>3</sup>', 'Divide exponents to get 7<sup>1.6</sup>', 'Divide bases to get 1<sup>3</sup>'], correct: 1, why: ['It works but is slow and easy to get wrong.', 'Quick and exact using the division law.', 'Exponents are not divided.', 'Bases are not divided.'], hint: 'Which law is fastest here?', hint2: 'Same base, division → subtract.', explanation: 'Quick and exact using the division law.', attempted: 24, counts: [6, 11, 4, 3] },
  { id: 15, level: 5, bloom: 'Evaluate', text: 'Sara says 2<sup>−3</sup> is a negative number. Which is the best response?', options: ['She\'s right: negative powers give negative answers', 'She\'s wrong: 2<sup>−3</sup> = 1/8, which is positive', 'She\'s right: 2<sup>−3</sup> = −8', 'She\'s wrong: 2<sup>−3</sup> = 8'], correct: 1, why: ['Negative powers give fractions.', '2<sup>−3</sup> = 1 ÷ 2<sup>3</sup> = 1/8.', 'The sign of the answer does not change.', '8 is 2<sup>3</sup>, not 2<sup>−3</sup>.'], hint: 'Rewrite 2<sup>−3</sup> using “one over”.', hint2: '1 ÷ 2<sup>3</sup> = ?', explanation: '2<sup>−3</sup> = 1 ÷ 2<sup>3</sup> = 1/8.', attempted: 23, counts: [6, 10, 4, 3] },
  { id: 16, level: 6, bloom: 'Create', text: 'Which expression could you build that equals 3<sup>8</sup>?', options: ['3<sup>2</sup> × 3<sup>4</sup>', '(3<sup>4</sup>)<sup>2</sup>', '3<sup>10</sup> ÷ 3<sup>5</sup>', '3<sup>4</sup> + 3<sup>4</sup>'], correct: 1, why: ['That is 3<sup>6</sup>.', '4 × 2 = 8.', 'That is 3<sup>5</sup>.', 'Adding powers does not add exponents; this is 2 × 3<sup>4</sup>.'], hint: 'Check each option with the laws.', hint2: 'Which law multiplies exponents?', explanation: '4 × 2 = 8.', attempted: 23, counts: [7, 8, 5, 3] },
  { id: 17, level: 6, bloom: 'Create', text: 'In a science problem you need one million written as a power of 10. What do you write?', options: ['10<sup>5</sup>', '10<sup>6</sup>', '10<sup>7</sup>', '6<sup>10</sup>'], correct: 1, why: ['10<sup>5</sup> = 100 000.', '1 000 000 has 6 zeros.', '10<sup>7</sup> = 10 000 000.', 'Base and exponent are swapped.'], hint: 'Count the zeros in 1 000 000.', hint2: '10<sup>n</sup> has n zeros.', explanation: '1 000 000 has 6 zeros.', attempted: 23, counts: [7, 8, 5, 3] },
  { id: 18, level: 6, bloom: 'Create', text: 'Design an expression with base 2 that equals 1. Which works?', options: ['2<sup>5</sup> ÷ 2<sup>5</sup>', '2<sup>5</sup> × 2<sup>0</sup>', '2<sup>1</sup> × 2<sup>−2</sup>', '(2<sup>1</sup>)<sup>2</sup>'], correct: 0, why: ['5 − 5 = 0, and 2<sup>0</sup> = 1.', 'That is 2<sup>5</sup> = 32.', 'That is 2<sup>−1</sup> = ½.', 'That is 2<sup>2</sup> = 4.'], hint: 'Which exponent gives 1?', hint2: 'Make the exponent 0.', explanation: '5 − 5 = 0, and 2<sup>0</sup> = 1.', attempted: 22, counts: [7, 7, 5, 3] },
]

// Small helpers for the demo subparts below.
type DemoVersion = { number: number; status: Status; date: string; content: string }
const v = (number: number, status: Status, date: string, content: string): DemoVersion => ({ number, status, date, content })
const sp = (id: string, n: number, title: string, versions: DemoVersion[]) => ({
  id,
  title: `Subpart ${n} – ${title}`,
  status: versions[0].status,
  versions,
})

// Demo timestamps relative to now, so the demo chats always look recent.
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600000).toISOString()

export const demoData = {
  subjects: [
    { id: 'maths', name: 'Maths', fullName: 'Mathematics', color: '#4466e8', tint: '#eef1ff', students: 32, icon: '∑' },
    { id: 'science', name: 'Science', fullName: 'Science', color: '#27a36a', tint: '#eaf8f1', students: 29, icon: '⚗' },
    { id: 'technology', name: 'Technology', fullName: 'Technology', color: '#ee8d31', tint: '#fff3e7', students: 26, icon: '⌘' },
    { id: 'it', name: 'IT', fullName: 'Information Technology', color: '#8757d7', tint: '#f3edfc', students: 30, icon: '</>' },
  ],
  syllabus: {
    maths: [
      { topic: 1, name: 'Powers and Indices' },
      { topic: 2, name: 'Fractions' },
      { topic: 3, name: 'Percentages' },
      { topic: 4, name: 'Algebraic Expressions' },
      { topic: 5, name: 'Equations' },
      { topic: 6, name: 'Angles' },
      { topic: 7, name: 'Triangles' },
      { topic: 8, name: 'Area and Perimeter' },
      { topic: 9, name: 'Volume' },
      { topic: 10, name: 'Data Representation' },
    ],
    science: [
      { topic: 1, name: 'Importance of Microorganisms' },
      { topic: 2, name: 'Animal Classification' },
      { topic: 3, name: 'Diversity and Functions of Plant Parts' },
      { topic: 4, name: 'Properties of Matter' },
      { topic: 5, name: 'Sound' },
      { topic: 6, name: 'Magnets' },
      { topic: 7, name: 'Measurements Associated with Electricity' },
      { topic: 8, name: 'Changes in Matter' },
    ],
    technology: [],
    it: [],
  } as Record<string, { topic: number; name: string }[]>,
  lessons: {
    maths: [
      { id: 'powers', title: 'Powers', topic: 1, hours: 6, color: '#34a874' },
      { id: 'fractions', title: 'Fractions', topic: 2, hours: 5, color: '#4f7cf0' },
      { id: 'percentages', title: 'Percentages', topic: 3, hours: 4, color: '#ef8838' },
      { id: 'algebraic-expressions', title: 'Algebraic Expressions', topic: 4, hours: 6, color: '#8b63e0' },
      { id: 'equations', title: 'Equations', topic: 5, hours: 7, color: '#22a2a8' },
      { id: 'angles', title: 'Angles', topic: 6, hours: 3, color: '#e0609e' },
    ],
    science: [
      { id: 'microorganisms', title: 'Importance of Microorganisms', topic: 1, hours: 6, color: '#22a2a8' },
      { id: 'properties-matter', title: 'Properties of Matter', topic: 4, hours: 5, color: '#ef8838' },
    ],
    technology: [
      { id: 'design', title: 'Design Process', topic: 1, hours: 5 },
      { id: 'systems', title: 'Systems', topic: 2, hours: 4 },
    ],
    it: [
      { id: 'computing', title: 'Computing Basics', topic: 1, hours: 5 },
      { id: 'networks', title: 'Networks', topic: 2, hours: 4 },
    ],
  },
  students: [
    { id: 1, name: 'Anuki Fernando', initials: 'AF', completion: 100, score: 17, lastActive: 'Today, 10:24', status: 'Completed' },
    { id: 2, name: 'Binu Jayasinghe', initials: 'BJ', completion: 82, score: 14, lastActive: 'Today, 09:12', status: 'In progress' },
    { id: 3, name: 'Chamara Silva', initials: 'CS', completion: 64, score: 12, lastActive: 'Yesterday', status: 'In progress' },
    { id: 4, name: 'Dinithi Perera', initials: 'DP', completion: 100, score: 18, lastActive: 'Yesterday', status: 'Completed' },
    { id: 5, name: 'Eshan Wijeratne', initials: 'EW', completion: 35, score: 8, lastActive: '22 Nov', status: 'In progress' },
    { id: 6, name: 'Fathima Rizvi', initials: 'FR', completion: 76, score: 15, lastActive: '21 Nov', status: 'In progress' },
    { id: 7, name: 'Gayan Rathnayake', initials: 'GR', completion: 0, score: 0, lastActive: '—', status: 'Not started' },
    { id: 8, name: 'Hiruni De Zoysa', initials: 'HD', completion: 92, score: 16, lastActive: 'Today, 08:40', status: 'In progress' },
    { id: 9, name: 'Isuru Bandara', initials: 'IB', completion: 0, score: 0, lastActive: '—', status: 'Not started' },
    { id: 10, name: 'Janani Abeysekara', initials: 'JA', completion: 48, score: 11, lastActive: '20 Nov', status: 'In progress' },
  ],
  // Grade 8 Maths → Lesson 1 "Powers": all three subparts are published.
  subparts: [
    {
      id: 'intro',
      title: 'Subpart 1 – Introduction to Powers',
      status: 'Published' as Status,
      versions: [
        { number: 3, status: 'Published' as Status, date: '24 Nov', content: '<h1>Introduction to Powers</h1><p><strong>Powers</strong> are a short way to write repeated multiplication of the same number.</p><p>Instead of writing 2 × 2 × 2 × 2 × 2, we write 2<sup>5</sup>.</p><h2>Base and exponent</h2><p>In 2<sup>5</sup>, the number 2 is the <strong>base</strong> and 5 is the <strong>exponent</strong> (also called the index or power).</p><ul><li>The base is the number being multiplied.</li><li>The exponent tells us how many times the base is used as a factor.</li></ul><blockquote class="callout"><p><strong>Remember:</strong> The exponent is NOT multiplied by the base. 2<sup>5</sup> is 2 × 2 × 2 × 2 × 2 = 32, not 2 × 5 = 10.</p></blockquote><h2>Reading powers</h2><table><thead><tr><th>Power</th><th>Read as</th><th>Expanded</th><th>Value</th></tr></thead><tbody><tr><td>3<sup>2</sup></td><td>three squared</td><td>3 × 3</td><td>9</td></tr><tr><td>2<sup>3</sup></td><td>two cubed</td><td>2 × 2 × 2</td><td>8</td></tr><tr><td>5<sup>4</sup></td><td>five to the power of four</td><td>5 × 5 × 5 × 5</td><td>625</td></tr><tr><td>10<sup>3</sup></td><td>ten to the power of three</td><td>10 × 10 × 10</td><td>1000</td></tr></tbody></table><blockquote class="callout callout-example"><p><strong>Example:</strong> Write 7 × 7 × 7 × 7 as a power. The base is 7 and it appears 4 times, so the answer is 7<sup>4</sup>.</p></blockquote><blockquote class="callout callout-tip"><p><strong>Tip:</strong> Powers of 10 are easy: 10<sup>n</sup> is 1 followed by n zeros. So 10<sup>6</sup> = 1&nbsp;000&nbsp;000.</p></blockquote>' },
        { number: 2, status: 'Draft' as Status, date: '22 Nov', content: '<h1>Powers</h1><p><strong>Powers means…</strong> repeated multiplication using the same factor.</p><p>We use a small raised number, called an exponent, to show how many factors there are.</p>' },
        { number: 1, status: 'Published' as Status, date: '20 Nov', content: '<h1>Introduction to Powers</h1><p>Powers are a short way to write repeated multiplication.</p>' },
      ],
    },
    { id: 'laws', title: 'Subpart 2 – Laws of Indices', status: 'Published' as Status, versions: [{ number: 2, status: 'Published' as Status, date: '23 Nov', content: '<h1>Laws of Indices</h1><p>When powers have the <strong>same base</strong>, we can use simple rules to multiply and divide them.</p><h2>Law 1 – Multiplying powers</h2><p>Add the exponents: a<sup>m</sup> × a<sup>n</sup> = a<sup>m+n</sup></p><blockquote class="callout callout-example"><p><strong>Example:</strong> 3<sup>2</sup> × 3<sup>4</sup> = 3<sup>2+4</sup> = 3<sup>6</sup>. Check: (3 × 3) × (3 × 3 × 3 × 3) = six 3s.</p></blockquote><h2>Law 2 – Dividing powers</h2><p>Subtract the exponents: a<sup>m</sup> ÷ a<sup>n</sup> = a<sup>m−n</sup></p><blockquote class="callout callout-example"><p><strong>Example:</strong> 5<sup>7</sup> ÷ 5<sup>3</sup> = 5<sup>7−3</sup> = 5<sup>4</sup></p></blockquote><h2>Law 3 – Power of a power</h2><p>Multiply the exponents: (a<sup>m</sup>)<sup>n</sup> = a<sup>m×n</sup></p><blockquote class="callout callout-example"><p><strong>Example:</strong> (2<sup>3</sup>)<sup>2</sup> = 2<sup>3×2</sup> = 2<sup>6</sup> = 64</p></blockquote><blockquote class="callout callout-warning"><p><strong>Warning:</strong> These laws only work when the bases are the same. 2<sup>3</sup> × 3<sup>2</sup> cannot be simplified to one power.</p></blockquote><h2>Summary</h2><table><thead><tr><th>Law</th><th>Rule</th><th>Example</th></tr></thead><tbody><tr><td>Multiply</td><td>a<sup>m</sup> × a<sup>n</sup> = a<sup>m+n</sup></td><td>x<sup>2</sup> × x<sup>5</sup> = x<sup>7</sup></td></tr><tr><td>Divide</td><td>a<sup>m</sup> ÷ a<sup>n</sup> = a<sup>m−n</sup></td><td>y<sup>8</sup> ÷ y<sup>3</sup> = y<sup>5</sup></td></tr><tr><td>Power of a power</td><td>(a<sup>m</sup>)<sup>n</sup> = a<sup>mn</sup></td><td>(p<sup>2</sup>)<sup>4</sup> = p<sup>8</sup></td></tr></tbody></table>' }, { number: 1, status: 'Published' as Status, date: '21 Nov', content: '<h1>Laws of Indices</h1><p>Explore the rules that make calculations with powers simpler.</p>' }] },
    { id: 'negative', title: 'Subpart 3 – Zero and Negative Powers', status: 'Published' as Status, versions: [{ number: 1, status: 'Published' as Status, date: '24 Nov', content: '<h1>Zero and Negative Powers</h1><h2>The zero power</h2><p>Any non-zero number to the power of 0 equals 1: a<sup>0</sup> = 1</p><p>Why? Using Law 2: 4<sup>3</sup> ÷ 4<sup>3</sup> = 4<sup>3−3</sup> = 4<sup>0</sup>. But any number divided by itself is 1, so 4<sup>0</sup> = 1.</p><blockquote class="callout"><p><strong>Remember:</strong> 7<sup>0</sup> = 1, 100<sup>0</sup> = 1, and x<sup>0</sup> = 1 (when x ≠ 0).</p></blockquote><h2>Negative powers</h2><p>A negative exponent means “one over” the positive power: a<sup>−n</sup> = 1 ÷ a<sup>n</sup></p><table><thead><tr><th>Power</th><th>Meaning</th><th>Value</th></tr></thead><tbody><tr><td>2<sup>−1</sup></td><td>1 ÷ 2<sup>1</sup></td><td>½</td></tr><tr><td>2<sup>−2</sup></td><td>1 ÷ 2<sup>2</sup></td><td>¼</td></tr><tr><td>10<sup>−3</sup></td><td>1 ÷ 10<sup>3</sup></td><td>1/1000</td></tr></tbody></table><blockquote class="callout callout-warning"><p><strong>Warning:</strong> A negative power does NOT make the answer negative. 2<sup>−2</sup> = ¼, not −4.</p></blockquote><blockquote class="callout callout-tip"><p><strong>Tip:</strong> Look for the pattern: 2<sup>3</sup> = 8, 2<sup>2</sup> = 4, 2<sup>1</sup> = 2, 2<sup>0</sup> = 1, 2<sup>−1</sup> = ½. Each step down divides by 2.</p></blockquote>' }] },
  ],
  questions: demoQuestions,
  // Subparts for the extra Maths lessons (Powers uses `subparts` above).
  // Equations has one published part; Angles is all draft, so students don't see it yet.
  lessonSubparts: {
    fractions: [
      sp('fractions-1', 1, 'Equivalent and Simplified Fractions', [
        v(2, 'Published', '2 Dec', '<h1>Equivalent and Simplified Fractions</h1><p>A fraction shows parts of a whole. The <strong>numerator</strong> (top) counts the parts we have, and the <strong>denominator</strong> (bottom) shows how many equal parts make the whole.</p><p><strong>Equivalent fractions</strong> have the same value. Multiply or divide the numerator and denominator by the same non-zero number: 1/2 = 2/4 = 3/6.</p><p>A fraction is in its <strong>simplest form</strong> when the numerator and denominator have no common factor other than 1.</p><h2>Worked example</h2><p>Simplify 18/24. The highest common factor of 18 and 24 is 6. 18 ÷ 6 = 3 and 24 ÷ 6 = 4, so 18/24 = <strong>3/4</strong>.</p>'),
        v(1, 'Draft', '28 Nov', '<h1>Equivalent Fractions</h1><p>Equivalent fractions have the same value, such as 1/2 and 2/4.</p>'),
      ]),
      sp('fractions-2', 2, 'Adding and Subtracting Fractions', [
        v(1, 'Published', '4 Dec', '<h1>Adding and Subtracting Fractions</h1><p>To add or subtract fractions, the denominators must be the same.</p><p>If they are different, rewrite both fractions using the <strong>lowest common multiple</strong> (LCM) of the denominators. Then add or subtract the numerators only, and simplify the answer if you can.</p><h2>Worked example</h2><p>Work out 2/3 + 1/4. The LCM of 3 and 4 is 12. 2/3 = 8/12 and 1/4 = 3/12, so 8/12 + 3/12 = <strong>11/12</strong>.</p>'),
      ]),
      sp('fractions-3', 3, 'Multiplying and Dividing Fractions', [
        v(1, 'Draft', '6 Dec', '<h1>Multiplying and Dividing Fractions</h1><p>To multiply fractions, multiply the numerators together and the denominators together.</p><p>To divide by a fraction, multiply by its <strong>reciprocal</strong> (turn the second fraction upside down).</p><h2>Worked example</h2><p>3/4 ÷ 1/2 = 3/4 × 2/1 = 6/4 = <strong>3/2</strong> (or 1½).</p>'),
      ]),
    ],
    percentages: [
      sp('percentages-1', 1, 'Percentages, Fractions and Decimals', [
        v(1, 'Published', '27 Nov', '<h1>Percentages, Fractions and Decimals</h1><p>“Per cent” means “out of 100”. So 35% means 35 out of 100, or 35/100.</p><p>To change a percentage to a decimal, divide by 100: 35% = 0.35. To change a fraction to a percentage, multiply by 100: 3/4 × 100 = 75%.</p><h2>Worked example</h2><p>Write 2/5 as a percentage. 2/5 × 100 = 200/5 = <strong>40%</strong>.</p>'),
      ]),
      sp('percentages-2', 2, 'Finding a Percentage of an Amount', [
        v(2, 'Published', '3 Dec', '<h1>Finding a Percentage of an Amount</h1><p>To find a percentage of an amount, change the percentage to a fraction or a decimal and multiply.</p><p>A quick mental method: find 10% by dividing by 10, then build up the percentage you need.</p><h2>Worked example</h2><p>Find 15% of Rs. 800. 10% of 800 = 80 and 5% of 800 = 40. So 15% = 80 + 40 = <strong>Rs. 120</strong>.</p>'),
        v(1, 'Published', '27 Nov', '<h1>Finding a Percentage of an Amount</h1><p>Change the percentage to a decimal and multiply: 15% of 800 = 0.15 × 800 = 120.</p>'),
      ]),
      sp('percentages-3', 3, 'Percentage Increase and Decrease', [
        v(1, 'Draft', '7 Dec', '<h1>Percentage Increase and Decrease</h1><p>To increase an amount by a percentage, find that percentage of the amount and add it. To decrease, find it and subtract it.</p><h2>Worked example</h2><p>A bag costs Rs. 2,000 and the price drops by 20%. 20% of 2,000 = 400, so the new price is 2,000 − 400 = <strong>Rs. 1,600</strong>.</p>'),
      ]),
    ],
    'algebraic-expressions': [
      sp('algebra-1', 1, 'Terms, Variables and Coefficients', [
        v(1, 'Published', '30 Nov', '<h1>Terms, Variables and Coefficients</h1><p>In algebra, a letter such as x stands for an unknown number. It is called a <strong>variable</strong>.</p><p>An <strong>expression</strong> is made of terms joined by + or −, for example 3x + 5. The number in front of a variable is its <strong>coefficient</strong> (here 3), and a number on its own is a <strong>constant</strong> (here 5).</p><h2>Worked example</h2><p>In 4a − 7b + 2, the terms are 4a, −7b and 2. The coefficient of b is <strong>−7</strong>.</p>'),
      ]),
      sp('algebra-2', 2, 'Collecting Like Terms', [
        v(1, 'Published', '5 Dec', '<h1>Collecting Like Terms</h1><p><strong>Like terms</strong> have exactly the same variable part, such as 3x and 5x. Only like terms can be added or subtracted.</p><p>Collect each kind of term separately. Constants are collected together too.</p><h2>Worked example</h2><p>Simplify 5x + 3y − 2x + y. The x terms: 5x − 2x = 3x. The y terms: 3y + y = 4y. Answer: <strong>3x + 4y</strong>.</p>'),
      ]),
      sp('algebra-3', 3, 'Expanding Brackets', [
        v(1, 'Draft', '8 Dec', '<h1>Expanding Brackets</h1><p>To expand a bracket, multiply every term inside the bracket by the term outside it.</p><h2>Worked example</h2><p>3(2x − 4) = 3 × 2x − 3 × 4 = <strong>6x − 12</strong>.</p>'),
      ]),
    ],
    equations: [
      sp('equations-1', 1, 'What Is an Equation?', [
        v(1, 'Published', '1 Dec', '<h1>What Is an Equation?</h1><p>An <strong>equation</strong> says that two expressions are equal, for example x + 5 = 12. Solving it means finding the value of the variable that makes it true.</p><p>Keep the equation balanced: whatever you do to one side, do the same to the other side.</p><h2>Worked example</h2><p>Solve x + 5 = 12. Subtract 5 from both sides: x = 12 − 5, so <strong>x = 7</strong>. Check: 7 + 5 = 12 ✓</p>'),
      ]),
      sp('equations-2', 2, 'Solving Two-Step Equations', [
        v(1, 'Draft', '6 Dec', '<h1>Solving Two-Step Equations</h1><p>Some equations need two steps. Undo any addition or subtraction first, then undo the multiplication or division.</p><h2>Worked example</h2><p>Solve 3x − 4 = 11. Add 4 to both sides: 3x = 15. Divide both sides by 3: <strong>x = 5</strong>. Check: 3 × 5 − 4 = 11 ✓</p>'),
      ]),
    ],
    angles: [
      sp('angles-1', 1, 'Types of Angles', [
        v(1, 'Draft', '5 Dec', '<h1>Types of Angles</h1><p>An angle measures an amount of turn, in degrees (°).</p><p>An <strong>acute</strong> angle is less than 90°, a <strong>right</strong> angle is exactly 90°, an <strong>obtuse</strong> angle is between 90° and 180°, and a <strong>reflex</strong> angle is between 180° and 360°.</p><h2>Worked example</h2><p>An angle of 135° is between 90° and 180°, so it is <strong>obtuse</strong>.</p>'),
      ]),
      sp('angles-2', 2, 'Angles on a Line and at a Point', [
        v(1, 'Draft', '8 Dec', '<h1>Angles on a Line and at a Point</h1><p>Angles on a straight line add up to 180°. Angles around a point add up to 360°.</p><p>When two straight lines cross, the <strong>vertically opposite</strong> angles are equal.</p><h2>Worked example</h2><p>Two angles on a straight line are 65° and x. So x = 180° − 65° = <strong>115°</strong>.</p>'),
      ]),
    ],
  } as Record<string, ReturnType<typeof sp>[]>,
  // Published quizzes for two of the extra Maths lessons.
  lessonQuizzes: {
    fractions: [
      { id: 201, level: 1, text: 'In the fraction 3/8, what is the denominator?', options: ['3', '8', '11'], correct: 1, hint: 'The denominator is the bottom number.', explanation: 'The denominator 8 shows the whole is split into 8 equal parts.', attempted: 22, counts: [4, 17, 1] },
      { id: 202, level: 1, text: 'Which fraction is equivalent to 1/2?', options: ['2/3', '3/6', '2/5'], correct: 1, hint: 'Multiply the top and bottom by the same number.', explanation: '1/2 = (1 × 3)/(2 × 3) = 3/6.', attempted: 22, counts: [3, 18, 1] },
      { id: 203, level: 2, text: 'Why is 4/6 not in its simplest form?', options: ['4 and 6 share the factor 2', '6 is bigger than 4', 'Because 4 is even'], correct: 0, hint: 'Look for a number that divides both 4 and 6.', explanation: '4 and 6 are both divisible by 2, so 4/6 simplifies to 2/3.', attempted: 20, counts: [15, 3, 2] },
      { id: 204, level: 3, text: 'What is 1/3 + 1/6?', options: ['2/9', '1/2', '2/6'], correct: 1, hint: 'Use 6 as the common denominator.', explanation: '1/3 = 2/6, so 2/6 + 1/6 = 3/6 = 1/2.', attempted: 19, counts: [5, 12, 2] },
      { id: 205, level: 3, text: 'What is 2/5 × 3/4?', options: ['3/10', '5/9', '8/15'], correct: 0, hint: 'Multiply top × top and bottom × bottom, then simplify.', explanation: '2 × 3 = 6 and 5 × 4 = 20, so the answer is 6/20 = 3/10.', attempted: 18, counts: [11, 5, 2] },
    ],
    percentages: [
      { id: 301, level: 1, text: 'What does “per cent” mean?', options: ['Out of 10', 'Out of 100', 'Out of 1000'], correct: 1, hint: 'Think of “cent” as in century.', explanation: 'Per cent means “out of 100”, so 30% = 30/100.', attempted: 25, counts: [2, 22, 1] },
      { id: 302, level: 1, text: 'What is 0.25 as a percentage?', options: ['2.5%', '25%', '250%'], correct: 1, hint: 'Multiply the decimal by 100.', explanation: '0.25 × 100 = 25, so 0.25 = 25%.', attempted: 24, counts: [3, 20, 1] },
      { id: 303, level: 2, text: 'Which percentage is the same as 3/4?', options: ['34%', '75%', '43%'], correct: 1, hint: 'Multiply 3/4 by 100.', explanation: '3/4 × 100 = 75, so 3/4 = 75%.', attempted: 23, counts: [3, 19, 1] },
      { id: 304, level: 3, text: 'What is 20% of 150?', options: ['30', '20', '75'], correct: 0, hint: '10% of 150 is 15.', explanation: '10% of 150 = 15, so 20% = 2 × 15 = 30.', attempted: 21, counts: [16, 3, 2] },
      { id: 305, level: 3, text: 'A Rs. 500 shirt is reduced by 10%. What is the new price?', options: ['Rs. 490', 'Rs. 450', 'Rs. 400'], correct: 1, hint: 'Find 10% of 500, then subtract it.', explanation: '10% of 500 = 50, and 500 − 50 = Rs. 450.', attempted: 20, counts: [4, 14, 2] },
    ],
  } as Record<string, QuizQuestion[]>,
  bloomLevels: ['Remember', 'Understand', 'Apply', 'Analyse', 'Evaluate', 'Create'],
  contentTemplates: [
    { name: 'Lesson intro', content: '<h2>Lesson introduction</h2><p>Today we will explore a new mathematical idea, connect it to what we already know, and practise it together.</p>' },
    { name: 'Worked example', content: '<h2>Worked example</h2><p><strong>Step 1:</strong> Identify the base and exponent.</p><p><strong>Step 2:</strong> Write the repeated multiplication.</p><p><strong>Step 3:</strong> Calculate the result.</p>' },
    { name: 'Summary + key points', content: '<h2>Summary & key points</h2><ul><li>A power has a base and an exponent.</li><li>The exponent tells us how many times to multiply the base.</li><li>Always check the order of operations.</li></ul>' },
  ],
  // Earlier AI Assistant chats for the Powers lesson, newest first.
  lessonChats: {
    powers: [
      { id: 'chat-demo-1', title: 'Simplify the intro for weaker students', savedAt: hoursAgo(3), messages: [
        { kind: 'user', text: 'Simplify the intro for weaker students' },
        { kind: 'summary', text: 'A power is a short way to write repeated multiplication. In 2³, the 2 is multiplied by itself 3 times: 2 × 2 × 2 = 8.' },
      ] },
      { id: 'chat-demo-2', title: 'Give 3 practice questions on powers', savedAt: hoursAgo(27), messages: [
        { kind: 'user', text: 'Give 3 practice questions on powers' },
        { kind: 'summary', text: '1. Write 5 × 5 × 5 as a power. 2. Find the value of 3⁴. 3. Which is bigger, 2⁵ or 5²? Explain why.' },
      ] },
      { id: 'chat-demo-3', title: 'Explain base vs exponent with an example', savedAt: hoursAgo(74), messages: [
        { kind: 'user', text: 'Explain base vs exponent with an example' },
        { kind: 'summary', text: 'In 4³, the base is 4 (the number being multiplied) and the exponent is 3 (how many times it is used). So 4³ = 4 × 4 × 4 = 64.' },
      ] },
    ],
  } as Record<string, { id: string; title: string; savedAt: string; messages: { kind: string; text: string }[] }[]>,
  quizTemplates: ['10-question mixed quiz', 'Bloom Levels 1–3 practice', 'End-of-lesson test'],
}

export type DemoData = typeof demoData
