import { FormEvent, Fragment, useEffect, useRef, useState } from 'react'
import { StudentLesson, StudentSubject, stripHtml } from './catalog'
import './student.css'

type Screen = 'dashboard' | 'subject' | 'content' | 'quiz'

// Quiz text is plain text that may use <sup>…</sup> / <sub>…</sub> for powers.
// Only those two tags become elements; everything else stays plain text (never parsed as HTML).
export function MathText({ text }: { text: string }) {
  const parts: React.ReactNode[] = []
  const tag = /<(sup|sub)>(.*?)<\/\1>/g
  let last = 0
  for (let m = tag.exec(text); m; m = tag.exec(text)) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    parts.push(m[1] === 'sup' ? <sup key={m.index}>{m[2]}</sup> : <sub key={m.index}>{m[2]}</sub>)
    last = tag.lastIndex
  }
  parts.push(text.slice(last))
  return <>{parts}</>
}
type SavedAnswer = { selected: number; correct: boolean }
type ProgressState = {
  answers: Record<string, Record<number, SavedAnswer>>
  hints: Record<string, number[]>
  // Lesson parts (section indexes) the student finished with "Next part" / "Finish". Optional: older saved progress has none.
  completed?: Record<string, number[]>
}

const emptyProgress: ProgressState = { answers: {}, hints: {} }
const letter = (i: number) => String.fromCharCode(65 + i)

// Darkens a subject colour just enough for white icons/text on it to reach WCAG AA (4.5:1).
// Subject card look, matching the teacher Subjects page: gradient block and icon tile.
const SUBJECT_TILES: Record<string, { from: string; to: string; ink: string; icon: string }> = {
  maths: { from: '#3452d8', to: '#93a9f8', ink: '#2a44b8', icon: 'x²' },
  science: { from: '#1b8551', to: '#7ad6a6', ink: '#17703f', icon: 'H₂O' },
  technology: { from: '#b85d12', to: '#f3b77a', ink: '#9a4d0e', icon: '⚙' },
  it: { from: '#6a3fc0', to: '#c2a8f0', ink: '#5a34a6', icon: '{ }' },
}

function readableFill(hex: string) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const lum = (c: number[]) => {
    const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  let scale = 1
  while (scale > 0.4 && 1.05 / (lum(rgb.map((v) => v * scale)) + 0.05) < 4.5) scale -= 0.02
  return `rgb(${rgb.map((v) => Math.round(v * scale)).join(', ')})`
}

function greeting() {
  const hour = new Date().getHours()
  return hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening'
}

function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    logo: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></>,
    maths: <><path d="M5 7h6M8 4v6M14 6h5M14 16h5M5 14l6 6M11 14l-6 6" /></>,
    science: <><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3" /><path d="M8 15h8" /></>,
    technology: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></>,
    it: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8M12 17v4M7 9l2 2-2 2M12 13h4" /></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    arrow: <path d="m9 18 6-6-6-6" />,
    back: <path d="m15 18-6-6 6-6" />,
    book: <><path d="M4 19a2 2 0 0 1 2-2h14V4H6a2 2 0 0 0-2 2z" /><path d="M4 6v13M8 8h8M8 12h6" /></>,
    quiz: <><path d="M9 11a3 3 0 1 1 4 2.8V16M12 20h.01" /><circle cx="12" cy="12" r="10" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4z" /><path d="M22 2 11 13" /></>,
    sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2Z" /><path d="M19 3v4M17 5h4" /></>,
    smile: <><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0" /><path d="M9 9.5h.01M15 9.5h.01" /></>,
    close: <path d="M18 6 6 18M6 6l12 12" />,
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] ?? paths.book}
    </svg>
  )
}

function ProgressBar({ value, color = '#5f67df', compact = false }: { value: number; color?: string; compact?: boolean }) {
  return (
    <div className={`sg-progress-track ${compact ? 'sg-compact' : ''}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${value}%`, background: color }} />
    </div>
  )
}

function Chatbot({ name, lesson, questionHint, isQuiz }: { name: string; lesson: StudentLesson; questionHint?: string; isQuiz: boolean }) {
  const hello = `Hi ${name}! Ask me about ${lesson.title}, or type 'hint' or 'summary'.`
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<{ from: 'bot' | 'student'; text: string }[]>([{ from: 'bot', text: hello }])
  useEffect(() => setMessages([{ from: 'bot', text: hello }]), [lesson.id, name])
  const send = (event?: FormEvent) => {
    event?.preventDefault()
    const text = input.trim()
    if (!text) return
    const lower = text.toLowerCase()
    let reply = "Good question! Try re-reading the lesson section on that topic, or type 'hint' for help."
    if (lower.includes('answer')) reply = "I can't give you the answer, but try the hint! 😊"
    else if (lower.includes('hint') && isQuiz) reply = questionHint || 'Try looking closely at the question.'
    else if (lower.includes('summary') && lesson.sections[0])
      reply = `${lesson.sections[0].title}: ${stripHtml(lesson.sections[0].html).slice(0, 280)}`
    setMessages((current) => [...current, { from: 'student', text }, { from: 'bot', text: reply }])
    setInput('')
  }
  return (
    <aside className="sg-chat">
      <div className="sg-chat-head"><span className="sg-bot-dot" /> <div><strong>Study Buddy</strong><small>Online · here to help</small></div></div>
      <div className="sg-chat-messages" aria-live="polite">
        {messages.map((message, index) => <div key={index} className={`sg-message ${message.from}`}>{message.text}</div>)}
      </div>
      <form className="sg-chat-input" onSubmit={send}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a question..." aria-label="Chat message" />
        <button aria-label="Send message"><Icon name="send" size={17} /></button>
      </form>
    </aside>
  )
}

// ---------- Study Buddy (lesson page) ----------
// Demo answers only (no backend): picked by keyword, using only the part the student is reading.
type BuddyMessage = { from: 'buddy' | 'student'; text: string; bullets?: string[]; chips?: string[] }
const BUDDY_CHIPS = ['Explain this part simply', 'Give me an example', "I'm stuck – give me a hint", 'Summarise this part']
const PREREQ_CHIPS = ['Yes, continue', 'Review Introduction to Powers']
type PartAnswers = { simple: string; example: string; hint: string; summary: string[] }
// Written for the three parts of the Powers lesson; matched by part title.
const POWERS_ANSWERS: Record<string, PartAnswers> = {
  'introduction to powers': {
    simple: 'A power is a short way to write the same number multiplied again and again. In 2<sup>5</sup>, 2 is the base (the number we multiply) and 5 is the exponent (how many times we use it). So 2<sup>5</sup> = 2 × 2 × 2 × 2 × 2.',
    example: 'Write 7 × 7 × 7 × 7 as a power. Step 1: the number being multiplied is 7, so the base is 7. Step 2: count the 7s – there are 4, so the exponent is 4. Step 3: the answer is 7<sup>4</sup>.',
    hint: 'Ask yourself two things: which number is being multiplied (that is the base), and how many times does it appear (that is the exponent)? Remember, 2<sup>5</sup> is not 2 × 5.',
    summary: ['A power is repeated multiplication: 2<sup>5</sup> = 2 × 2 × 2 × 2 × 2.', 'The base is the number multiplied; the exponent says how many times.', '3<sup>2</sup> is “three squared”, 2<sup>3</sup> is “two cubed”, and 10<sup>n</sup> is 1 followed by n zeros.'],
  },
  'laws of indices': {
    simple: 'When two powers have the same base, there are shortcuts. Multiplying? Add the exponents. Dividing? Subtract them. A power of a power? Multiply them.',
    example: 'Simplify 3<sup>2</sup> × 3<sup>4</sup>. Step 1: check the bases – both are 3, so a law can be used. Step 2: we are multiplying, so add the exponents: 2 + 4 = 6. Step 3: the answer is 3<sup>6</sup>.',
    hint: 'First check that the bases are the same. Then look at the sign: × means add the exponents, ÷ means subtract them, and a bracket with a power outside means multiply them.',
    summary: ['Multiply, same base: add the exponents – a<sup>m</sup> × a<sup>n</sup> = a<sup>m+n</sup>.', 'Divide, same base: subtract the exponents – a<sup>m</sup> ÷ a<sup>n</sup> = a<sup>m−n</sup>.', 'Power of a power: multiply the exponents – (a<sup>m</sup>)<sup>n</sup> = a<sup>mn</sup>.'],
  },
  'zero and negative powers': {
    simple: 'Any non-zero number to the power of 0 is 1, so 7<sup>0</sup> = 1. A negative power means “one over” the positive power, so 2<sup>−2</sup> = 1 ÷ 2<sup>2</sup> = ¼. It does not make the answer negative.',
    example: 'Work out 3<sup>−2</sup>. Step 1: a negative power means “one over”, so 3<sup>−2</sup> = 1 ÷ 3<sup>2</sup>. Step 2: 3<sup>2</sup> = 9. Step 3: the answer is 1/9.',
    hint: 'Follow the pattern: 2<sup>3</sup> = 8, 2<sup>2</sup> = 4, 2<sup>1</sup> = 2. Each step down divides by 2 – what comes next for 2<sup>0</sup> and 2<sup>−1</sup>?',
    summary: ['a<sup>0</sup> = 1 for any non-zero number a.', 'A negative power means “one over”: a<sup>−n</sup> = 1 ÷ a<sup>n</sup>.', 'A negative power does not make the answer negative: 2<sup>−2</sup> = ¼, not −4.'],
  },
}
// Other lessons: short answers built from the part's own text.
const answersFromText = (title: string, html: string): PartAnswers => {
  const sentences = stripHtml(html).split(/(?<=[.!?])\s+/).filter((s) => s.length > 3)
  return {
    simple: sentences.slice(0, 2).join(' ') || `This part is about ${title}.`,
    example: `Look at the worked example in “${title}”. Try covering the answer and doing each step yourself first.`,
    hint: `Re-read the first lines of “${title}” and pick out the key idea – then try again.`,
    summary: sentences.slice(0, 3).length ? sentences.slice(0, 3) : [`This part is about ${title}.`],
  }
}

function StudyBuddy({
  name,
  lesson,
  part,
  openPart,
  onClose,
}: {
  name: string
  lesson: StudentLesson
  part: number
  openPart: (index: number) => void
  onClose: () => void
}) {
  const greeting = (): BuddyMessage => ({
    from: 'buddy',
    text: `Hi ${name}! I'm here to help with ${lesson.title}. Ask me anything, or pick a question below.`,
    chips: BUDDY_CHIPS,
  })
  const [messages, setMessages] = useState<BuddyMessage[]>(() => [greeting()])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  // Parts where the "builds on Introduction to Powers" review has already been shown.
  const reviewed = useRef<Set<number>>(new Set())
  useEffect(() => {
    setMessages([greeting()])
    reviewed.current = new Set()
  }, [lesson.id, name])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  // Keep the newest message in view.
  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, typing])

  const section = lesson.sections[Math.min(part, lesson.sections.length - 1)]
  const title = section?.title ?? lesson.title
  const answers = POWERS_ANSWERS[title.toLowerCase()] ?? answersFromText(title, section?.html ?? '')
  const introIndex = lesson.sections.findIndex((s) => s.title.toLowerCase() === 'introduction to powers')
  const needsIntro = introIndex >= 0 && part > introIndex && ['laws of indices', 'zero and negative powers'].includes(title.toLowerCase())

  const replyTo = (text: string): BuddyMessage => {
    const q = text.toLowerCase()
    if (text === PREREQ_CHIPS[0]) return { from: 'buddy', text: `Great! Here's your hint for ${title}: ${answers.hint}` }
    const stuck = q.includes('hint') || q.includes('stuck') || /don.?t understand/.test(q)
    if (stuck && needsIntro && !reviewed.current.has(part)) {
      reviewed.current.add(part)
      return {
        from: 'buddy',
        text: 'This builds on Introduction to Powers. Quick review: in 2<sup>5</sup>, 2 is the base and 5 is how many times we multiply it. Ready to continue?',
        chips: PREREQ_CHIPS,
      }
    }
    if (stuck) return { from: 'buddy', text: answers.hint }
    if (q.includes('summar')) return { from: 'buddy', text: `Here's ${title} in 3 points:`, bullets: answers.summary }
    if (q.includes('example')) return { from: 'buddy', text: answers.example }
    if (q.includes('simpl') || q.includes('explain')) return { from: 'buddy', text: answers.simple }
    // Anything else: answer only if it is about words used in this part.
    const partText = stripHtml(section?.html ?? '').toLowerCase()
    const words = q.match(/[a-z]{4,}/g) ?? []
    const stop = ['what', 'does', 'mean', 'this', 'that', 'with', 'about', 'please', 'help', 'have', 'there', 'when', 'where', 'which', 'would', 'could', 'your', 'from']
    if (words.some((w) => !stop.includes(w) && partText.includes(w))) return { from: 'buddy', text: answers.simple }
    return {
      from: 'buddy',
      text: `That's not in this lesson yet. Try asking your teacher, or ask me about ${lesson.title}.`,
      chips: BUDDY_CHIPS,
    }
  }
  const send = (raw: string) => {
    const text = raw.trim()
    if (!text || typing) return
    setInput('')
    setMessages((m) => [...m, { from: 'student', text }])
    if (text === PREREQ_CHIPS[1]) {
      openPart(introIndex)
      setMessages((m) => [...m, { from: 'buddy', text: "I've opened Part 1 – Introduction to Powers. Come back to me when you're ready!" }])
      return
    }
    const reply = replyTo(text)
    setTyping(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setTyping(false)
      setMessages((m) => [...m, reply])
    }, 800)
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    send(input)
  }
  return (
    <aside className="sg-buddy" aria-label="Study Buddy">
      <div className="sg-buddy-head">
        <span className="sg-buddy-avatar" aria-hidden="true"><Icon name="smile" size={22} /></span>
        <div>
          <strong>Study Buddy</strong>
          <small>Based on your teacher's lesson and your progress.</small>
        </div>
        <button className="sg-buddy-close" onClick={onClose} aria-label="Close Study Buddy" title="Close"><Icon name="close" size={18} /></button>
      </div>
      <div className="sg-buddy-messages" ref={listRef} aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`sg-buddy-row sg-buddy-from-${m.from}`}>
            <div className="sg-buddy-bubble">
              <p><MathText text={m.text} /></p>
              {m.bullets && <ul>{m.bullets.map((b) => <li key={b}><MathText text={b} /></li>)}</ul>}
            </div>
            {m.chips && (
              <div className="sg-buddy-chips">
                {m.chips.map((c) => <button key={c} type="button" disabled={typing} onClick={() => send(c)}>{c}</button>)}
              </div>
            )}
          </div>
        ))}
        {typing && (
          <div className="sg-buddy-row sg-buddy-from-buddy">
            <div className="sg-buddy-bubble sg-buddy-typing" aria-label="Study Buddy is typing"><i /><i /><i /></div>
          </div>
        )}
      </div>
      <form className="sg-buddy-input" onSubmit={onSubmit}>
        <div>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about this part…" aria-label="Ask Study Buddy" />
          <button aria-label="Send" disabled={!input.trim() || typing}><Icon name="send" size={17} /></button>
        </div>
        <small>Answers are based on your teacher's lesson.</small>
      </form>
    </aside>
  )
}

const BUDDY_OPEN_KEY = 'studygo-buddy-open'
const BUDDY_WIDTH_KEY = 'studygo-buddy-width'
const BUDDY_DEFAULT = 380
const BUDDY_MIN = 300

export default function StudentApp({
  userName,
  grade,
  catalog,
  onLogout,
  onSwitchToTeacher,
}: {
  userName: string
  grade: number
  catalog: StudentSubject[]
  onLogout: () => void
  onSwitchToTeacher?: () => void
}) {
  const [screen, setScreen] = useState<Screen>('dashboard')
  const [subjectId, setSubjectId] = useState(catalog[0]?.id ?? '')
  const [lessonId, setLessonId] = useState('')
  const [questionIndex, setQuestionIndex] = useState(0)
  const storageKey = `studygo-student-progress-v2-${userName.toLowerCase()}`
  const [progress, setProgress] = useState<ProgressState>(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      return saved ? JSON.parse(saved) : emptyProgress
    } catch {
      return emptyProgress
    }
  })
  const [profileOpen, setProfileOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('name')
  const [part, setPart] = useState(0)
  const readerRef = useRef<HTMLElement>(null)
  // Study Buddy panel: open/closed and width are remembered on this device.
  const [buddyOpen, setBuddyOpen] = useState(() => {
    try { return localStorage.getItem(BUDDY_OPEN_KEY) === '1' } catch { return false }
  })
  const [buddyWidth, setBuddyWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(BUDDY_WIDTH_KEY))
      return saved >= BUDDY_MIN ? saved : BUDDY_DEFAULT
    } catch { return BUDDY_DEFAULT }
  })
  const [buddyResizing, setBuddyResizing] = useState(false)
  const learnRef = useRef<HTMLDivElement>(null)
  const toggleBuddy = (open: boolean) => {
    setBuddyOpen(open)
    try { localStorage.setItem(BUDDY_OPEN_KEY, open ? '1' : '0') } catch { /* storage unavailable */ }
  }
  const saveBuddyWidth = (w: number) => {
    setBuddyWidth(w)
    try { localStorage.setItem(BUDDY_WIDTH_KEY, String(w)) } catch { /* storage unavailable */ }
  }
  // Panel width: at least 300px, at most 45% of the lesson area.
  const clampBuddy = (w: number) => {
    const max = Math.max(BUDDY_MIN, (learnRef.current?.clientWidth ?? window.innerWidth) * 0.45)
    return Math.round(Math.min(max, Math.max(BUDDY_MIN, w)))
  }
  const startBuddyResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    const handle = e.currentTarget,
      startX = e.clientX,
      startWidth = buddyWidth
    let latest = startWidth
    handle.setPointerCapture(e.pointerId)
    setBuddyResizing(true)
    document.body.classList.add('sg-buddy-resizing')
    const move = (ev: PointerEvent) => {
      // Dragging left makes the panel wider.
      latest = clampBuddy(startWidth + (startX - ev.clientX))
      setBuddyWidth(latest)
    }
    const end = () => {
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', end)
      handle.removeEventListener('pointercancel', end)
      handle.removeEventListener('lostpointercapture', end)
      document.body.classList.remove('sg-buddy-resizing')
      setBuddyResizing(false)
      saveBuddyWidth(latest)
    }
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', end)
    handle.addEventListener('pointercancel', end)
    handle.addEventListener('lostpointercapture', end)
  }
  const resizeBuddyWithKeys = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    saveBuddyWidth(clampBuddy(buddyWidth + (e.key === 'ArrowLeft' ? 20 : -20)))
  }

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(progress)) } catch { /* storage unavailable */ }
  }, [progress, storageKey])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  const subject = catalog.find((s) => s.id === subjectId) ?? catalog[0]
  const lessons = subject?.lessons ?? []
  const lessonIndex = Math.max(0, lessons.findIndex((l) => l.id === lessonId))
  const lesson = lessons[lessonIndex]
  const answers = (lesson && progress.answers[lesson.id]) || {}

  const lessonProgress = (l: StudentLesson) => {
    if (!l.questions.length) return 0
    const count = Object.keys(progress.answers[l.id] || {}).length
    return Math.round((count / l.questions.length) * 100)
  }
  const subjectProgress = (s: StudentSubject) => {
    const withQuiz = s.lessons.filter((l) => l.questions.length)
    return withQuiz.length ? Math.round(withQuiz.reduce((sum, l) => sum + lessonProgress(l), 0) / withQuiz.length) : 0
  }
  // Quiz score: correct answers out of all the quiz's questions, as a percentage.
  const quizScore = (l: StudentLesson) => {
    if (!l.questions.length) return 0
    const correct = Object.values(progress.answers[l.id] || {}).filter((a) => a.correct).length
    return Math.round((correct / l.questions.length) * 100)
  }
  // Lesson 1 is always open. Lesson N opens only if lesson N-1 is open AND
  // (lesson N-1 has no published quiz OR the student scored at least 50% on it).
  const passedQuiz = (l: StudentLesson) => !l.questions.length || quizScore(l) >= 50
  const isUnlocked = (index: number): boolean => {
    for (let i = 1; i <= index; i++) if (!passedQuiz(lessons[i - 1])) return false
    return true
  }
  // The lesson whose quiz is holding a locked lesson back (the first one not yet passed).
  const lockMessage = (index: number) => {
    let blocker = 0
    while (blocker < index - 1 && passedQuiz(lessons[blocker])) blocker++
    return `Score at least 50% on Lesson ${blocker + 1}'s quiz to unlock`
  }

  const goSubject = (id: string) => { setSubjectId(id); setSearch(''); setSort('lesson'); setScreen('subject') }
  const openLesson = (index: number) => {
    if (!isUnlocked(index)) { setToast(lockMessage(index)); return }
    setLessonId(lessons[index].id); openContent(lessons[index])
  }
  const answerQuestion = (selected: number) => {
    if (!lesson) return
    const number = questionIndex + 1
    if (answers[number]) return
    const updated = { ...answers, [number]: { selected, correct: selected === lesson.questions[questionIndex].correct } }
    setProgress((current) => ({ ...current, answers: { ...current.answers, [lesson.id]: updated } }))
    // Tell the student when this answer takes their score to 50% and opens the next lesson.
    const correct = (a: Record<string, { correct: boolean }>) => Object.values(a).filter((x) => x.correct).length
    const pass = lesson.questions.length / 2
    if (correct(answers) < pass && correct(updated) >= pass && lessonIndex < lessons.length - 1) setToast(`Lesson ${lessonIndex + 2} unlocked!`)
  }
  const showHint = () => {
    if (!lesson) return
    const shown = progress.hints[lesson.id] || []
    if (shown.includes(questionIndex + 1)) return
    setProgress((current) => ({ ...current, hints: { ...current.hints, [lesson.id]: [...shown, questionIndex + 1] } }))
  }
  const completedParts = (lesson && progress.completed?.[lesson.id]) || []
  // Open the reader at the first part the student hasn't completed yet (or the first part if all are done).
  const openContent = (target: StudentLesson | undefined = lesson) => {
    if (!target) return
    const done = progress.completed?.[target.id] || []
    const next = target.sections.findIndex((_, i) => !done.includes(i))
    setPart(next === -1 ? 0 : next)
    setScreen('content')
  }
  const goPart = (index: number) => {
    setPart(index)
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    readerRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }
  // A part counts as completed only when the student moves on from it with "Next part" or "Finish".
  const completePart = (index: number) => {
    if (!lesson) return
    setProgress((current) => {
      const done = current.completed?.[lesson.id] || []
      return done.includes(index) ? current : { ...current, completed: { ...current.completed, [lesson.id]: [...done, index] } }
    })
  }
  const goBack = () => {
    if (screen === 'subject') setScreen('dashboard')
    else if (screen === 'content' || screen === 'quiz') setScreen('subject')
  }

  const header = (
    <header className="sg-topbar">
      <button className="sg-brand" onClick={() => setScreen('dashboard')}><span><Icon name="logo" /></span><strong>Study Go</strong></button>
      <div className="sg-profile-wrap">
        <button className="sg-avatar" aria-label="Profile menu" aria-expanded={profileOpen} onClick={() => setProfileOpen(!profileOpen)}>{userName.slice(0, 1).toUpperCase()}</button>
        {profileOpen && (
          <div className="sg-profile-menu">
            <button onClick={() => { setScreen('dashboard'); setProfileOpen(false) }}>My subjects</button>
            {onSwitchToTeacher && <button onClick={() => { setProfileOpen(false); onSwitchToTeacher() }}>Switch to Teacher view</button>}
            <button onClick={onLogout}>Log out</button>
          </div>
        )}
      </div>
    </header>
  )

  // One row on every page: ← back, then the path. Earlier items are links; the last one is the current page.
  const crumbItems: { label: string; go?: () => void }[] = [
    { label: 'My subjects', go: () => setScreen('dashboard') },
    { label: subject?.name ?? '', go: () => setScreen('subject') },
    ...(screen === 'content' || screen === 'quiz' ? [{ label: lesson?.title ?? '', go: () => openContent() }] : []),
    ...(screen === 'quiz' ? [{ label: 'Quiz' }] : []),
  ]
  const crumbs = (
    <nav className="sg-crumbrow" aria-label="Breadcrumb">
      <button className="sg-crumb-back" onClick={goBack} aria-label="Back" title="Back"><Icon name="back" size={18} /></button>
      {crumbItems.map((item, i) => {
        const last = i === crumbItems.length - 1
        return (
          <Fragment key={i}>
            {i > 0 && <span aria-hidden="true">/</span>}
            {last ? <strong aria-current="page">{item.label}</strong> : <button className="sg-crumb" onClick={item.go}>{item.label}</button>}
          </Fragment>
        )
      })}
    </nav>
  )

  const lessonHeading = (actions?: React.ReactNode) => lesson && (
    <div className="sg-lesson-header" style={{ '--accent': subject.color, '--fill': readableFill(subject.color) } as React.CSSProperties}>
      <div><h1>{lesson.title}</h1></div>
      <div className="sg-lesson-actions">{actions}<span className="sg-grade-badge">Grade {grade}</span></div>
    </div>
  )

  let body: React.ReactNode
  if (screen === 'dashboard' || !subject) {
    let listed = catalog.filter((item) => item.shortName.toLowerCase().includes(search.toLowerCase()))
    listed = [...listed].sort((a, b) => sort === 'high' ? subjectProgress(b) - subjectProgress(a) : sort === 'low' ? subjectProgress(a) - subjectProgress(b) : a.shortName.localeCompare(b.shortName))
    body = (
      <>
        <div className="sg-heading-row"><div><p>Hello {userName},</p><h1>{greeting()}</h1></div><span className="sg-grade-badge">Grade {grade}</span></div>
        <section className="sg-section-top">
          <h2>My Subjects</h2>
          <div className="sg-filters">
            <label className="sg-search-box"><Icon name="search" size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search subjects" aria-label="Search subjects" /></label>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort subjects"><option value="name">Name (A–Z)</option><option value="high">Progress (high → low)</option><option value="low">Progress (low → high)</option></select>
          </div>
        </section>
        {listed.length ? (
          <div className="sg-subject-grid">
            {listed.map((item) => {
              const value = subjectProgress(item)
              const tile = SUBJECT_TILES[item.id] ?? { from: readableFill(item.color), to: item.color, ink: readableFill(item.color), icon: item.shortName.charAt(0) }
              return (
                <button key={item.id} className="sg-subject-card" onClick={() => goSubject(item.id)} style={{ '--accent': item.color, '--soft': item.softColor, '--fill': readableFill(item.color), '--from': tile.from, '--to': tile.to, '--ink': tile.ink } as React.CSSProperties}>
                  <div className="sg-subject-icon"><span className="sg-subject-tile" aria-hidden="true">{tile.icon}</span></div>
                  <div className="sg-subject-title"><h3>{item.shortName}</h3><span><Icon name="arrow" size={18} /></span></div>
                  {item.lessons.length ? (
                    <div className="sg-card-progress"><div><span>{item.lessons.length} lesson{item.lessons.length === 1 ? '' : 's'}</span><strong>{value}% complete</strong></div><ProgressBar value={value} color={item.color} compact /></div>
                  ) : (
                    <div className="sg-card-progress sg-subject-no-lessons">No lessons yet</div>
                  )}
                </button>
              )
            })}
          </div>
        ) : <div className="sg-empty-state">No subjects found</div>}
      </>
    )
  } else if (screen === 'subject') {
    const listed = lessons.map((value, index) => ({ value, index })).filter(({ value }) => value.title.toLowerCase().includes(search.toLowerCase()))
    listed.sort((a, b) => sort === 'name' ? a.value.title.localeCompare(b.value.title) : sort === 'progress' ? lessonProgress(b.value) - lessonProgress(a.value) : a.index - b.index)
    body = (
      <>
        {crumbs}
        <section className="sg-section-top sg-subject-lessons-top">
          <h2>Lessons ({listed.length})</h2>
          <div className="sg-filters">
            <label className="sg-search-box"><Icon name="search" size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search lessons" aria-label="Search lessons" /></label>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort lessons"><option value="lesson">Lesson number</option><option value="name">Name (A–Z)</option><option value="progress">Progress</option></select>
          </div>
        </section>
        {!lessons.length ? (
          <div className="sg-empty-state">Your teacher hasn't published lessons here yet. Check back soon.</div>
        ) : (
          <div className="sg-lesson-grid">
            {listed.map(({ value, index }) => {
              const unlocked = isUnlocked(index)
              const pct = lessonProgress(value)
              return (
                <article className={`sg-lesson-card ${!unlocked ? 'sg-locked' : ''}`} key={value.id} onClick={() => !unlocked && openLesson(index)}>
                  <div className="sg-lesson-thumb" style={{ background: readableFill(value.color) }}>
                    <span className="sg-thumb-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    {!unlocked && <span className="sg-lock-cover"><Icon name="lock" size={26} /></span>}
                  </div>
                  <div className="sg-lesson-body">
                    <span>Lesson {index + 1}</span>
                    <h3>{value.title}</h3>
                    <button disabled={!unlocked} onClick={(e) => { e.stopPropagation(); openLesson(index) }}>Go to lesson <Icon name="arrow" size={17} /></button>
                    <div className="sg-lesson-progress-label"><span>Progress</span><strong>{value.questions.length ? `${pct}%` : 'No quiz yet'}</strong></div>
                    <ProgressBar value={pct} color={value.color} compact />
                    {!unlocked && <small>{lockMessage(index)}</small>}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </>
    )
  } else if (screen === 'content' && lesson) {
    const total = lesson.sections.length
    const current = Math.min(part, total - 1)
    const section = lesson.sections[current]
    const isLast = current === total - 1
    const hasQuiz = lesson.questions.length > 0
    // Only parts that still exist count (the teacher may have unpublished a part since).
    const doneParts = [...new Set(completedParts)].filter((i) => i >= 0 && i < total)
    const finish = () => {
      completePart(current)
      if (hasQuiz) { setQuestionIndex(0); setScreen('quiz') }
      else { setToast('Lesson complete – well done!'); setScreen('subject') }
    }
    body = (
      <>
        {crumbs}
        {lessonHeading(hasQuiz ? (
          <button className="sg-outline-btn" onClick={() => { setQuestionIndex(0); setScreen('quiz') }}>
            <Icon name="quiz" size={17} /> Quiz · {lessonProgress(lesson)}% done <Icon name="arrow" size={16} />
          </button>
        ) : (
          <span className="sg-quiz-soon" aria-disabled="true"><Icon name="quiz" size={17} /> Quiz coming soon</span>
        ))}
        <div
          ref={learnRef}
          className={`sg-learn-flex ${buddyOpen ? 'sg-buddy-open' : ''} ${buddyResizing ? 'sg-buddy-is-resizing' : ''}`}
          style={{ '--buddy-width': `${buddyWidth}px` } as React.CSSProperties}
        >
          <section className="sg-learn-main">
            <article className="sg-content-card sg-reader" ref={readerRef} style={{ '--accent': subject.color, '--fill': readableFill(subject.color) } as React.CSSProperties}>
              <div className="sg-steps-bar">
                <ol className="sg-steps" aria-label="Lesson parts">
                  {lesson.sections.map((item, index) => {
                    // A tick means finished ("Next part" or "Finish" was clicked on it), also on the part being read.
                    const done = doneParts.includes(index)
                    const state = `${index === current ? 'sg-step-current' : ''} ${done ? 'sg-step-done' : index === current ? '' : 'sg-step-upcoming'}`
                    return (
                      // `sg-after-done` colours the line leading into this step when the step before it is completed.
                      <li key={index} className={`${state} ${doneParts.includes(index - 1) ? 'sg-after-done' : ''}`}>
                        <button
                          aria-current={index === current ? 'step' : undefined}
                          aria-label={`Part ${index + 1}: ${item.title}${done ? ' (completed)' : ''}`}
                          title={item.title}
                          onClick={() => goPart(index)}
                        >
                          <span className="sg-step-dot" aria-hidden="true">{done ? '✓' : index + 1}</span>
                          <span className="sg-step-title">{item.title}</span>
                        </button>
                      </li>
                    )
                  })}
                </ol>
                <span className="sg-step-count">
                  Part {current + 1} of {total}
                  {doneParts.length > 0 && <b> · {doneParts.length} completed</b>}
                </span>
              </div>
              <div className="sg-reader-body">
                <h2>{section.title}</h2>
                <div className="sg-teacher-html" dangerouslySetInnerHTML={{ __html: section.html }} />
              </div>
              <div className="sg-reader-nav">
                {current > 0 ? (
                  <button className="sg-outline-btn" onClick={() => goPart(current - 1)}><Icon name="back" size={17} /> Previous</button>
                ) : <span />}
                {isLast ? (
                  <button className="sg-primary-btn sg-reader-next" onClick={finish}>
                    ✓ {hasQuiz ? <>Finish &amp; go to Quiz <Icon name="arrow" size={17} /></> : 'Finish lesson'}
                  </button>
                ) : (
                  <button className="sg-primary-btn sg-reader-next" onClick={() => { completePart(current); goPart(current + 1) }}>Next part <Icon name="arrow" size={17} /></button>
                )}
              </div>
            </article>
          </section>
          {buddyOpen ? (
            <>
              <div
                className="sg-buddy-resizer"
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize Study Buddy"
                title="Drag to resize · double-click to reset"
                tabIndex={0}
                onPointerDown={startBuddyResize}
                onKeyDown={resizeBuddyWithKeys}
                onDoubleClick={() => saveBuddyWidth(clampBuddy(BUDDY_DEFAULT))}
              >
                <span aria-hidden="true" />
              </div>
              <StudyBuddy name={userName} lesson={lesson} part={current} openPart={goPart} onClose={() => toggleBuddy(false)} />
            </>
          ) : (
            <button className="sg-buddy-fab" onClick={() => toggleBuddy(true)} aria-label="Open Study Buddy">
              <Icon name="sparkle" size={24} />
              <span className="sg-buddy-fab-label" aria-hidden="true">Study Buddy</span>
            </button>
          )}
        </div>
      </>
    )
  } else if (screen === 'quiz' && lesson && lesson.questions.length) {
    const total = lesson.questions.length
    const q = lesson.questions[Math.min(questionIndex, total - 1)]
    const result = answers[questionIndex + 1]
    const answeredCount = Object.keys(answers).length
    const quizPct = Math.round((answeredCount / total) * 100)
    const score = Object.values(answers).filter((item) => item.correct).length
    const hintOpen = (progress.hints[lesson.id] || []).includes(questionIndex + 1)
    body = (
      <>
        {crumbs}
        {lessonHeading(
          <button className="sg-outline-btn" onClick={() => openContent()}><Icon name="back" size={16} /> Back to lesson</button>
        )}
        <div className="sg-quiz-status"><div><span>{quizPct}% completed</span><ProgressBar value={quizPct} color={subject.color} /></div><strong>Score: {score} / {total}</strong></div>
        {answeredCount === total && (
          <div className="sg-results-card">
            <div><span>Lesson complete</span><h2>You scored {score} / {total}</h2><p>Great work — your progress has been saved.</p></div>
            <div>
              <button className="sg-outline-btn" onClick={() => setProgress((c) => ({ ...c, answers: { ...c.answers, [lesson.id]: {} }, hints: { ...c.hints, [lesson.id]: [] } }))}>Retake quiz</button>
              <button className="sg-primary-btn" onClick={() => setScreen('subject')}>Back to subject</button>
            </div>
          </div>
        )}
        <div className="sg-quiz-layout">
          <section>
            <div className="sg-navigator" aria-label="Questions">
              {lesson.questions.map((_, index) => {
                const item = answers[index + 1]
                return (
                  <button key={index} aria-label={`Question ${index + 1}${item ? (item.correct ? ', correct' : ', incorrect') : ''}`} onClick={() => setQuestionIndex(index)} className={`${questionIndex === index ? 'sg-current' : ''} sg-group-${Math.floor(index / 3) % 6}`}>
                    {index + 1}{item && <i className={item.correct ? 'sg-correct' : 'sg-wrong'}>{item.correct ? '✓' : '×'}</i>}
                  </button>
                )
              })}
            </div>
            <article className="sg-question-card">
              <div className="sg-question-top">
                <div><span>Question {questionIndex + 1} of {total}</span><h2>{questionIndex + 1}. <MathText text={q.text} /></h2></div>
                <div>
                  <button aria-label="Previous question" disabled={questionIndex === 0} onClick={() => setQuestionIndex(questionIndex - 1)}><Icon name="back" /></button>
                  <button aria-label="Next question" disabled={questionIndex === total - 1} onClick={() => setQuestionIndex(questionIndex + 1)}><Icon name="arrow" /></button>
                </div>
              </div>
              <div className="sg-question-content">
                <div className="sg-options">
                  {q.options.map((text, i) => {
                    const isCorrect = q.correct === i
                    const selected = result?.selected === i
                    const state = result ? (isCorrect ? 'sg-option-correct' : selected ? 'sg-option-wrong' : '') : ''
                    return (
                      <button className={state} disabled={!!result} key={i} onClick={() => answerQuestion(i)}>
                        <b>{letter(i)}</b><span><MathText text={text} /></span>
                        {result && isCorrect && <i>✓</i>}{result && selected && !isCorrect && <i>×</i>}
                      </button>
                    )
                  })}
                </div>
                <aside className="sg-hint-side">
                  <button className="sg-hint-btn" onClick={showHint}>I need a hint</button>
                  {hintOpen && <div className="sg-hint-box"><strong>Hint</strong><p><MathText text={q.hint} /></p></div>}
                  {result && <div className={`sg-feedback ${result.correct ? 'sg-good' : 'sg-bad'}`}><strong>{result.correct ? '✓ Correct' : '✗ Incorrect'}</strong><p><MathText text={q.explanation} /></p></div>}
                </aside>
              </div>
            </article>
          </section>
          <Chatbot name={userName} lesson={lesson} questionHint={q.hint.replace(/<\/?(sup|sub)>/g, '')} isQuiz />
        </div>
      </>
    )
  } else {
    body = <div className="sg-empty-state">Nothing to show here yet.</div>
  }

  return (
    <div className="student-app">
      {header}
      <main className="sg-app-shell">{body}</main>
      {toast && <div className="sg-student-toast" role="status">{toast}</div>}
    </div>
  )
}
