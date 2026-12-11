// Turns what teachers have PUBLISHED into the simple shape the Student portal shows.
// Students never see drafts: only Published subparts (latest published version)
// and a quiz whose status is Published.

export type StudentQuestion = {
  text: string
  options: string[]
  correct: number
  hint: string
  explanation: string
  level: number // Bloom level 1–6
  bloom?: 'Remember' | 'Understand' | 'Apply' | 'Analyse' | 'Evaluate' | 'Create'
  why?: string[] // why each option is right or wrong
  hint2?: string
}

export type StudentSection = { title: string; html: string }

export type StudentLesson = {
  id: string
  title: string
  topic: number
  color: string
  sections: StudentSection[]
  questions: StudentQuestion[]
}

export type StudentSubject = {
  id: string
  shortName: string
  name: string
  color: string
  softColor: string
  lessons: StudentLesson[]
}

// Loose input types so this works with the teacher portal's existing state.
type TeacherVersion = { number: number; status: string; content: string }
type TeacherSubpart = { id: string; title: string; status: string; versions: TeacherVersion[] }
type TeacherLesson = { id: string; title: string; topic: number; color?: string }
type TeacherSubject = { id: string; name: string; fullName: string; color: string; tint: string }
type TeacherQuiz = { status: string; questions: StudentQuestion[] }

export function buildStudentCatalog(input: {
  subjects: TeacherSubject[]
  lessons: Record<string, TeacherLesson[]>
  subpartsByLesson: Record<string, TeacherSubpart[] | undefined>
  quizzes: Record<string, TeacherQuiz | undefined>
  openSubjects?: string[]
}): StudentSubject[] {
  const open = input.openSubjects ?? input.subjects.map((s) => s.id)
  return input.subjects
    .filter((s) => open.includes(s.id))
    .map((s) => ({
      id: s.id,
      shortName: s.name,
      name: s.fullName,
      color: s.color,
      softColor: s.tint,
      lessons: (input.lessons[s.id] ?? [])
        .slice()
        .sort((a, b) => a.topic - b.topic)
        .map((l) => {
          const sections = (input.subpartsByLesson[l.id] ?? [])
            .map((sp) => {
              const published = sp.versions.find((v) => v.status === 'Published')
              return published
                ? { title: sp.title.replace(/^Subpart \d+ – /, ''), html: published.content }
                : null
            })
            .filter((x): x is StudentSection => !!x)
          const quiz = input.quizzes[l.id]
          return {
            id: l.id,
            title: l.title,
            topic: l.topic,
            color: l.color ?? s.color,
            sections,
            questions: quiz && quiz.status === 'Published' ? quiz.questions : [],
          }
        })
        // A lesson appears for students only once it has published content.
        .filter((l) => l.sections.length > 0),
    }))
}

export const stripHtml = (html: string) =>
  html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
