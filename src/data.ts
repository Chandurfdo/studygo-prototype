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
      { id: 'powers', title: 'Powers', topic: 1, status: 'Published' as Status, hours: 6, color: '#34a874' },
    ],
    science: [
      { id: 'microorganisms', title: 'Importance of Microorganisms', topic: 1, status: 'Published' as Status, hours: 6, color: '#22a2a8' },
      { id: 'properties-matter', title: 'Properties of Matter', topic: 4, status: 'Draft' as Status, hours: 5, color: '#ef8838' },
    ],
    technology: [
      { id: 'design', title: 'Design Process', topic: 1, status: 'Published' as Status, hours: 5 },
      { id: 'systems', title: 'Systems', topic: 2, status: 'Draft' as Status, hours: 4 },
    ],
    it: [
      { id: 'computing', title: 'Computing Basics', topic: 1, status: 'Published' as Status, hours: 5 },
      { id: 'networks', title: 'Networks', topic: 2, status: 'Draft' as Status, hours: 4 },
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
  subparts: [
    {
      id: 'intro',
      title: 'Subpart 1 – Introduction to Powers',
      status: 'Published' as Status,
      versions: [
        { number: 3, status: 'Published' as Status, date: '24 Nov', content: '<h1>Powers</h1><p><strong>Powers means…</strong> multiplying a number by itself a given number of times.</p><p>The base is the number being multiplied, while the exponent tells us how many times to use the base as a factor.</p><h2>Key idea</h2><p>For example, 2³ = 2 × 2 × 2 = 8. We read this as “two to the power of three”.</p>' },
        { number: 2, status: 'Draft' as Status, date: '22 Nov', content: '<h1>Powers</h1><p><strong>Powers means…</strong> repeated multiplication using the same factor.</p><p>We use a small raised number, called an exponent, to show how many factors there are.</p>' },
        { number: 1, status: 'Published' as Status, date: '20 Nov', content: '<h1>Introduction to Powers</h1><p>Powers are a short way to write repeated multiplication.</p>' },
      ],
    },
    { id: 'laws', title: 'Subpart 2 – Laws of Indices', status: 'Draft' as Status, versions: [{ number: 2, status: 'Draft' as Status, date: '23 Nov', content: '<h1>Laws of Indices</h1><p>When multiplying powers with the same base, add the indices.</p>' }, { number: 1, status: 'Published' as Status, date: '21 Nov', content: '<h1>Laws of Indices</h1><p>Explore the rules that make calculations with powers simpler.</p>' }] },
    { id: 'negative', title: 'Subpart 3 – Zero and Negative Powers', status: 'Published' as Status, versions: [{ number: 1, status: 'Published' as Status, date: '24 Nov', content: '<h1>Zero and Negative Powers</h1><p>Any non-zero number raised to power zero equals one.</p>' }] },
  ],
  questions: [
    { id: 1, level: 1, text: 'What is 2³ written as repeated multiplication?', options: ['2 × 3', '2 × 2 × 2', '3 × 3'], correct: 1, hint: 'The exponent shows how many factors.', explanation: '2³ uses the base 2 three times.', attempted: 28, counts: [3, 24, 1] },
    { id: 2, level: 1, text: 'In 5⁴, which number is the exponent?', options: ['5', '4', '20'], correct: 1, hint: 'Look for the raised number.', explanation: 'The small raised 4 is the exponent.', attempted: 26, counts: [2, 23, 1] },
    { id: 3, level: 2, text: 'Which statement best explains why 3² equals 9?', options: ['3 + 3 = 6', '3 × 2 = 6', '3 × 3 = 9'], correct: 2, hint: 'A power means repeated multiplication.', explanation: 'The base 3 is multiplied by itself twice.', attempted: 24, counts: [1, 2, 21] },
  ],
  bloomLevels: ['Remember', 'Understand', 'Apply', 'Analyse', 'Evaluate', 'Create'],
  contentTemplates: [
    { name: 'Lesson introduction template', content: '<h2>Lesson introduction</h2><p>Today we will explore a new mathematical idea, connect it to what we already know, and practise it together.</p>' },
    { name: 'Worked example template', content: '<h2>Worked example</h2><p><strong>Step 1:</strong> Identify the base and exponent.</p><p><strong>Step 2:</strong> Write the repeated multiplication.</p><p><strong>Step 3:</strong> Calculate the result.</p>' },
    { name: 'Summary + key points template', content: '<h2>Summary & key points</h2><ul><li>A power has a base and an exponent.</li><li>The exponent tells us how many times to multiply the base.</li><li>Always check the order of operations.</li></ul>' },
  ],
  quizTemplates: ['10-question mixed quiz', 'Bloom Levels 1–3 practice', 'End-of-lesson test'],
}

export type DemoData = typeof demoData
