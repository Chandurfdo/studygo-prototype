import {
  createContext,
  Fragment,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { APP_NAME, BLOOM_LEVELS, demoData, lessonColors, Status } from "./data";
import mathsPattern from "./assets/maths-pattern.png";
import sciencePattern from "./assets/science-pattern.png";
import authPhoto from "./assets/auth-classroom.jpg";
import StudentApp, { MathText } from "./student/StudentApp";
import { useClickOutside } from "./useClickOutside";
import { buildStudentCatalog } from "./student/catalog";

type Screen =
  | "auth"
  | "grades"
  | "dashboard"
  | "subject"
  | "subparts"
  | "editor"
  | "quiz"
  | "progress";
type Lesson = {
  id: string;
  title: string;
  topic: number;
  hours: number;
  color?: string;
};
type Question = (typeof demoData.questions)[number];
// `questions` is the teacher's working copy; `published` is the copy students see
// (null until the quiz is first published), like the published version of a subpart.
// A lesson's status is worked out, not stored: it is Published as soon as one of its subparts
// has a published version (the same rule the student portal uses to show a lesson).
type LessonParts = { live: number; total: number; status: Status };
const lessonParts = (subparts: { versions: { status: string }[] }[] = []): LessonParts => {
  const live = subparts.filter((sp) => sp.versions.some((v) => v.status === "Published")).length;
  return { live, total: subparts.length, status: live > 0 ? "Published" : "Draft" };
};
type Quiz = { status: Status; questions: Question[]; published: Question[] | null };
const emptyQuiz = (): Quiz => ({ status: "Draft", questions: [], published: null });
// Draft = never published; Published = working copy matches what students see;
// otherwise the teacher has unpublished changes.
const quizStatus = (q: Quiz): Status =>
  !q.published
    ? "Draft"
    : JSON.stringify(q.questions) === JSON.stringify(q.published)
      ? "Published"
      : "Edited – unpublished changes";
type Role = "Teacher" | "Student";
type User = { name: string; email: string; phone: string; role: Role };
// Images are stored as data URLs (not blob: URLs) so they survive a refresh and reach students.
const readAsDataURL = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
// Version timestamps: new versions store `savedAt` (ISO); older demo versions only have a `date` label.
const versionWhen = (v: { date: string; savedAt?: string }) => {
  if (!v.savedAt) return v.date;
  const d = new Date(v.savedAt);
  const day = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const time = d
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase();
  return `${day}, ${time}`;
};
// Selected grade, read by every breadcrumb so the path always starts with "Grade X".
const GradeContext = createContext(8);
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "U";

const Icon = ({ name, size = 18 }: { name: string; size?: number }) => {
  const paths: Record<string, React.ReactNode> = {
    chevron: <path d="m7 10 5 5 5-5" />,
    bold: (
      <>
        <path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8" />
      </>
    ),
    italic: (
      <>
        <path d="M19 4h-9" />
        <path d="M14 20H5" />
        <path d="M15 4 9 20" />
      </>
    ),
    underline: (
      <>
        <path d="M6 4v6a6 6 0 0 0 12 0V4" />
        <path d="M4 20h16" />
      </>
    ),
    highlight: (
      <>
        <path d="m9 11-6 6v3h9l3-3" />
        <path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" />
      </>
    ),
    superscript: (
      <>
        <path d="m4 19 8-8" />
        <path d="m12 19-8-8" />
        <path d="M20 12h-4c0-1.5.44-2 1.5-2.5S20 8.33 20 7c0-.47-.17-.93-.48-1.29a2.11 2.11 0 0 0-2.62-.44c-.42.24-.74.62-.9 1.07" />
      </>
    ),
    subscript: (
      <>
        <path d="m4 5 8 8" />
        <path d="m12 5-8 8" />
        <path d="M20 19h-4c0-1.5.44-2 1.5-2.5S20 15.33 20 14c0-.47-.17-.93-.48-1.29a2.11 2.11 0 0 0-2.62-.44c-.42.24-.74.62-.9 1.07" />
      </>
    ),
    list: (
      <>
        <path d="M8 6h13" />
        <path d="M8 12h13" />
        <path d="M8 18h13" />
        <path d="M3 6h.01" />
        <path d="M3 12h.01" />
        <path d="M3 18h.01" />
      </>
    ),
    "list-ordered": (
      <>
        <path d="M10 6h11" />
        <path d="M10 12h11" />
        <path d="M10 18h11" />
        <path d="M4 6h1v4" />
        <path d="M4 10h2" />
        <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />
      </>
    ),
    callout: (
      <>
        <path d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        <path d="M7 4v16" />
        <path d="M11 9h6" />
        <path d="M11 14h4" />
      </>
    ),
    table: (
      <>
        <path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M3 9h18" />
        <path d="M3 15h18" />
        <path d="M9 3v18" />
        <path d="M15 3v18" />
      </>
    ),
    divider: (
      <>
        <path d="M3 12h18" />
        <path d="M8 6h8" />
        <path d="M8 18h8" />
      </>
    ),
    link: (
      <>
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </>
    ),
    "align-left": (
      <>
        <path d="M21 6H3" />
        <path d="M15 12H3" />
        <path d="M17 18H3" />
      </>
    ),
    "align-centre": (
      <>
        <path d="M21 6H3" />
        <path d="M17 12H7" />
        <path d="M19 18H5" />
      </>
    ),
    undo: (
      <>
        <path d="M3 7v6h6" />
        <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
      </>
    ),
    redo: (
      <>
        <path d="M21 7v6h-6" />
        <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" />
      </>
    ),
    video: (
      <>
        <path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
        <path d="m10 9 5 3-5 3Z" />
      </>
    ),
    eraser: (
      <>
        <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />
        <path d="M22 21H7" />
        <path d="m5 11 9 9" />
      </>
    ),
    strike: (
      <>
        <path d="M16 4H9a3 3 0 0 0-2.83 4" />
        <path d="M14 12a4 4 0 0 1 0 8H6" />
        <path d="M4 12h16" />
      </>
    ),
    "align-right": (
      <>
        <path d="M21 6H3" />
        <path d="M21 12H9" />
        <path d="M21 18H7" />
      </>
    ),
    justify: (
      <>
        <path d="M3 6h18" />
        <path d="M3 12h18" />
        <path d="M3 18h18" />
      </>
    ),
    indent: (
      <>
        <path d="m3 8 4 4-4 4" />
        <path d="M21 12H11" />
        <path d="M21 6H11" />
        <path d="M21 18H11" />
      </>
    ),
    outdent: (
      <>
        <path d="m7 8-4 4 4 4" />
        <path d="M21 12H11" />
        <path d="M21 6H11" />
        <path d="M21 18H11" />
      </>
    ),
    quote: (
      <>
        <path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" />
        <path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" />
      </>
    ),
    more: (
      <>
        <path d="M5 12h.01" />
        <path d="M12 12h.01" />
        <path d="M19 12h.01" />
      </>
    ),
    left: (
      <>
        <path d="m15 18-6-6 6-6" />
        <path d="M9 12h10" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14" />
        <path d="M5 12h14" />
      </>
    ),
    close: (
      <>
        <path d="m6 6 12 12" />
        <path d="m18 6-12 12" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    book: (
      <>
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    expand: (
      <>
        <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
      </>
    ),
    send: (
      <>
        <path d="m22 2-7 20-4-9-9-4Z" />
        <path d="M22 2 11 13" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
      </>
    ),
    chart: (
      <>
        <path d="M4 19V9M10 19V5M16 19v-7M22 19V3" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V4M7 9l5-5 5 5" />
        <path d="M5 20h14" />
      </>
    ),
    image: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="10" r="2" />
        <path d="m21 15-5-5L5 20" />
      </>
    ),
    crop: (
      <>
        <path d="M6 2v14a2 2 0 0 0 2 2h14" />
        <path d="M18 22V8a2 2 0 0 0-2-2H2" />
      </>
    ),
    reset: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18" />
        <path d="M8 6V4h8v2" />
        <path d="M6 6l1 14h10l1-14" />
        <path d="M10 11v5M14 11v5" />
      </>
    ),
    quiz: (
      <>
        <path d="M9 4h6v3H9z" />
        <path d="M9 5H6v16h12V5h-3" />
        <path d="m9 14 2 2 4-4" />
      </>
    ),
    sparkle: (
      <>
        <path d="m12 3 1.4 4.2L18 9l-4.6 1.8L12 15l-1.4-4.2L6 9l4.6-1.8Z" />
        <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {paths[name]}
    </svg>
  );
};

function StatusBadge({ status }: { status: Status | string }) {
  const cls = status.toLowerCase().replaceAll(" ", "-").replaceAll("–", "");
  const unpublished = status === "Edited – unpublished changes";
  return (
    <span className={`status ${cls}`}>
      {status === "Published" && <Icon name="check" size={13} />}
      {status === "Draft" && <Icon name="edit" size={12} />}
      {unpublished && <span className="status-dot" aria-hidden="true" />}
      {unpublished ? "Unpublished changes" : status}
    </span>
  );
}

function NavBar({
  user,
  goHome,
  logout,
  switchToStudent,
  resetData,
}: {
  user: User;
  goHome: () => void;
  logout: () => void;
  switchToStudent: () => void;
  resetData: () => void;
}) {
  const [open, setOpen] = useState(false),
    userRef = useRef<HTMLDivElement>(null);
  useClickOutside(userRef, open, () => setOpen(false));
  return (
    <header className="navbar">
      <button className="brand" onClick={goHome}>
        <span className="brandmark">
          <Icon name="book" size={20} />
        </span>
        <span>{APP_NAME}</span>
      </button>
      <div className="navuser" ref={userRef}>
        <span>
          Welcome, <strong>{user.name}</strong>
        </span>
        <button
          className="avatar avatar-main"
          aria-label="Profile menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {initials(user.name)}
        </button>
        {open && (
          <div className="profile-menu">
            <div className="profile-info">
              <strong>{user.name}</strong>
              <small>{[user.role, user.email].filter(Boolean).join(" · ")}</small>
            </div>
            <button
              onClick={() => {
                goHome();
                setOpen(false);
              }}
            >
              My grades
            </button>
            <button
              onClick={() => {
                setOpen(false);
                switchToStudent();
              }}
            >
              Preview as student
            </button>
            <button
              onClick={() => {
                setOpen(false);
                resetData();
              }}
            >
              Reset demo data
            </button>
            <button
              onClick={() => {
                setOpen(false);
                logout();
              }}
            >
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

function InnerHeader({
  subject,
  lesson,
  onBack,
  goDashboard,
  goSubject,
  children,
  actions,
}: {
  subject: string;
  lesson?: string;
  onBack: () => void;
  goDashboard: () => void;
  goSubject: () => void;
  /** Extra breadcrumb item after the lesson (e.g. the editor's editable title). */
  children?: React.ReactNode;
  /** Controls on the right of the bar. */
  actions?: React.ReactNode;
}) {
  const grade = useContext(GradeContext);
  return (
    <div className="crumbrow">
      <button className="back" onClick={onBack}>
        <Icon name="left" size={17} /> Back
      </button>
      <div className="breadcrumbs">
        <button onClick={goDashboard}>Grade {grade}</button>
        <span>/</span>
        <button onClick={goSubject}>{subject}</button>
        {lesson && (
          <>
            <span>/</span>
            <strong>{lesson}</strong>
          </>
        )}
        {children && (
          <>
            <span>/</span>
            {children}
          </>
        )}
      </div>
      {actions && <div className="crumb-actions">{actions}</div>}
    </div>
  );
}

// Subjects page card look: gradient (darker behind the text, lighter behind the icon) and icon tile.
const SUBJECT_CARD_STYLE: Record<string, { from: string; to: string; ink: string; icon: string }> = {
  maths: { from: "#3452d8", to: "#93a9f8", ink: "#2a44b8", icon: "x²" },
  science: { from: "#1b8551", to: "#7ad6a6", ink: "#17703f", icon: "H₂O" },
  technology: { from: "", to: "", ink: "", icon: "⚙" },
  it: { from: "", to: "", ink: "", icon: "{ }" },
};
// Faint maths/science shapes scattered behind the Subjects page.
const DASHBOARD_SHAPES = [
  { t: "π", x: 6, y: 14, r: -12, s: 54 },
  { t: "√", x: 90, y: 10, r: 10, s: 60 },
  { t: "x²", x: 82, y: 46, r: -8, s: 46 },
  { t: "△", x: 4, y: 58, r: 14, s: 52 },
  { t: "⚛", x: 93, y: 82, r: 0, s: 58 },
  { t: "∑", x: 14, y: 88, r: 8, s: 50 },
  { t: "H₂O", x: 48, y: 94, r: -6, s: 34 },
  { t: "○", x: 66, y: 8, r: 0, s: 40 },
  { t: "÷", x: 34, y: 4, r: 0, s: 38 },
];

function Dashboard({
  openSubject,
  grade,
  name,
  changeGrade,
}: {
  openSubject: (id: string) => void;
  grade: number;
  name: string;
  changeGrade: () => void;
}) {
  const open = ["maths", "science"];
  const active = demoData.subjects.filter((s) => open.includes(s.id)),
    soon = demoData.subjects.filter((s) => !open.includes(s.id));
  return (
    <div className="dash-wrap">
      <div className="dash-shapes" aria-hidden="true">
        {DASHBOARD_SHAPES.map((sh) => (
          <span
            key={sh.t}
            style={{
              left: `${sh.x}%`,
              top: `${sh.y}%`,
              fontSize: sh.s,
              transform: `translate(-50%, -50%) rotate(${sh.r}deg)`,
            }}
          >
            {sh.t}
          </span>
        ))}
      </div>
      <main className="page dashboard">
        <div className="dashboard-greeting dashboard-heading">
          <h1>Grade {grade} subjects</h1>
          <button className="change-grade" onClick={changeGrade}>
            Change
          </button>
        </div>
        <div className="subj-grid">
          {active.map((s) => {
            const look = SUBJECT_CARD_STYLE[s.id];
            return (
              <button
                key={s.id}
                className="subj-card"
                style={
                  {
                    "--from": look?.from ?? s.color,
                    "--to": look?.to ?? s.tint,
                    "--ink": look?.ink ?? s.color,
                  } as React.CSSProperties
                }
                aria-label={`Open ${s.fullName}`}
                onClick={() => openSubject(s.id)}
              >
                <h2>{s.name}</h2>
                <span className="subj-count">{s.students} students</span>
                <span className="subj-tile" aria-hidden="true">
                  {look?.icon ?? s.icon}
                </span>
              </button>
            );
          })}
        </div>
        {soon.length > 0 && (
          <section className="subj-soon-section" aria-label="Coming soon">
            <h3>Coming soon</h3>
            <div className="subj-soon-grid">
              {soon.map((s) => (
                <div key={s.id} className="subj-soon">
                  <span className="subj-soon-tile" aria-hidden="true">
                    {SUBJECT_CARD_STYLE[s.id]?.icon ?? s.icon}
                  </span>
                  <div>
                    <strong>{s.name}</strong>
                    <small>{s.students} students</small>
                  </div>
                  <span className="subj-soon-pill">Coming soon</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function AuthScreen({ onAuth }: { onAuth: (user: User) => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login"),
    [role, setRole] = useState<Role>("Teacher"),
    [tried, setTried] = useState(false);
  const [form, setForm] = useState({
      identifier: "",
      name: "",
      email: "",
      phone: "",
      school: "",
      password: "",
    }),
    [showPassword, setShowPassword] = useState(false);
  const errors: Record<string, string> = {};
  if (mode === "login") {
    if (!form.identifier.trim()) errors.identifier = "Enter your username or email";
    if (!form.password) errors.password = "Enter your password";
  } else {
    if (!form.name.trim()) errors.name = "Enter your full name";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = "Enter a valid email address";
    if (form.phone.replace(/\D/g, "").length < 9) errors.phone = "Enter a valid phone number";
    if (!form.school.trim()) errors.school = "Enter your school name";
    if (form.password.length < 8) errors.password = "Use at least 8 characters";
  }
  // Prototype only: login has no name, so derive a display name from the username or email.
  const nameFrom = (id: string) =>
    id
      .split("@")[0]
      .split(/[._-]+/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ") || id;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(errors).length) return;
    const id = form.identifier.trim();
    onAuth(
      mode === "login"
        ? { name: nameFrom(id), email: id.includes("@") ? id : "", phone: "", role }
        : { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), role },
    );
  };
  const switchMode = (m: "login" | "signup") => {
    setMode(m);
    setTried(false);
    setShowPassword(false);
  };
  const field = (
    key: keyof typeof form,
    label: string,
    type: string,
    placeholder: string,
    autoComplete: string,
    hint?: string,
  ) => {
    const isPassword = type === "password";
    const input = (
      <input
        type={isPassword && showPassword ? "text" : type}
        value={form[key]}
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    );
    return (
      <label className={`auth-field ${tried && errors[key] ? "has-error" : ""}`}>
        <span>{label}</span>
        {isPassword ? (
          <div className="password-wrap">
            {input}
            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        ) : (
          input
        )}
        {tried && errors[key] ? (
          <small>{errors[key]}</small>
        ) : (
          hint && <small className="field-hint">{hint}</small>
        )}
      </label>
    );
  };
  return (
    <main className="auth">
      <section className="auth-visual" style={{ backgroundImage: `url(${authPhoto})` }}>
        <div className="auth-visual-inner">
          <div className="auth-brand">
            <span className="brandmark">
              <Icon name="book" size={20} />
            </span>
            <span>{APP_NAME}</span>
          </div>
          <div>
            <p className="auth-kicker">LEARNING, TOGETHER</p>
            <h2>Plan lessons, build quizzes and follow every student’s progress in one place.</h2>
            <div className="auth-stats">
              <span>
                <strong>6–11</strong>Grades
              </span>
              <span>
                <strong>4</strong>Core subjects
              </span>
              <span>
                <strong>AI</strong>Teaching copilot
              </span>
            </div>
          </div>
        </div>
      </section>
      <section className="auth-panel">
        <form className="auth-card" onSubmit={submit} noValidate>
          <p className="eyebrow">{mode === "login" ? "WELCOME BACK" : "GET STARTED"}</p>
          <h1>{mode === "login" ? `Log in to ${APP_NAME}` : "Create your account"}</h1>
          <p className="auth-sub">
            {mode === "login"
              ? "Enter your details to continue to your portal."
              : "Join your school’s learning space in a minute."}
          </p>
          <div className="role-switch" role="radiogroup" aria-label="I am a">
            {(["Teacher", "Student"] as Role[]).map((r) => (
              <button
                type="button"
                role="radio"
                aria-checked={role === r}
                key={r}
                className={role === r ? "active" : ""}
                onClick={() => setRole(r)}
              >
                <Icon name={r === "Teacher" ? "book" : "users"} size={16} />
                {r}
              </button>
            ))}
          </div>
          {mode === "login" ? (
            <>
              {field(
                "identifier",
                "Username or email",
                "text",
                "username or name@school.lk",
                "username",
              )}
              {field("password", "Password", "password", "Enter your password", "current-password")}
            </>
          ) : (
            <>
              {field(
                "name",
                "Full name",
                "text",
                role === "Teacher" ? "e.g. Nimal Perera" : "e.g. Ayesha Silva",
                "name",
              )}
              {field("email", "Email", "email", "name@school.lk", "email")}
              {field("phone", "Phone number", "tel", "07X XXX XXXX", "tel")}
              {field("school", "School", "text", "e.g. Royal College, Colombo", "organization")}
              {field(
                "password",
                "Password",
                "password",
                "Create a password",
                "new-password",
                "At least 8 characters",
              )}
            </>
          )}
          <button className="button primary auth-submit" type="submit">
            {mode === "login" ? "Log in" : `Create ${role.toLowerCase()} account`}
          </button>
          {mode === "login" && (
            <div className="auth-demo">
              <button
                type="button"
                className="button secondary"
                onClick={() =>
                  onAuth({ name: "Ms. Perera", email: "", phone: "", role: "Teacher" })
                }
              >
                Try as Teacher
              </button>
              <button
                type="button"
                className="button secondary"
                onClick={() => onAuth({ name: "Ravindu", email: "", phone: "", role: "Student" })}
              >
                Try as Student
              </button>
            </div>
          )}
          <p className="auth-switch">
            {mode === "login" ? (
              <>
                New to {APP_NAME}?{" "}
                <button type="button" onClick={() => switchMode("signup")}>
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button type="button" onClick={() => switchMode("login")}>
                  Log in
                </button>
              </>
            )}
          </p>
        </form>
      </section>
    </main>
  );
}

const timeGreeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};
const gradeTones = ["#4466e8", "#27a36a", "#ee8d31", "#8757d7", "#d4537e", "#1f9bb5"];
function GradesScreen({ user, openGrade }: { user: User; openGrade: (grade: number) => void }) {
  return (
    <main className="page grades-page">
      {/* Same greeting style as the Subjects page heading. */}
      <div className="dashboard-greeting">
        <h1>
          {timeGreeting()}, {user.name}
        </h1>
        <p>Choose a grade to continue</p>
      </div>
      <div className="grade-grid">
        {[6, 7, 8, 9, 10, 11].map((g, i) => (
          <button
            key={g}
            className={`grade-card ${g === 8 ? "" : "locked"}`}
            style={{ "--accent": gradeTones[i] } as React.CSSProperties}
            disabled={g !== 8}
            aria-label={g === 8 ? `Open Grade ${g}` : `Grade ${g}, coming soon`}
            onClick={() => openGrade(g)}
          >
            <div className="grade-top">
              <span className="grade-label">GRADE</span>
              {g === 8 ? (
                <span className="round-arrow">↗</span>
              ) : (
                <span className="soon-pill">Coming soon</span>
              )}
            </div>
            <strong className="grade-number">{g}</strong>
            <div className="grade-meta">
              <span>
                <Icon name="book" size={14} /> 4 subjects
              </span>
              <span>
                <Icon name="users" size={14} /> {[118, 124, 131, 126, 112, 104][i]} students
              </span>
            </div>
          </button>
        ))}
      </div>
    </main>
  );
}

function StudentsPanel({ count }: { count: number }) {
  const grade = useContext(GradeContext);
  return (
    <aside className="students-panel">
      <div className="students-head">
        <div className="panel-icon">
          <Icon name="users" />
        </div>
        <h3 className="students-following">
          <strong>{count}</strong> {count === 1 ? "student" : "students"} following
        </h3>
      </div>
      <div className="student-list">
        {demoData.students.map((s, i) => (
          <div className="student-item" key={s.id}>
            <span className={`avatar av-${i % 5}`}>{s.initials}</span>
            <div>
              <strong>{s.name}</strong>
              <small>Grade {grade}</small>
            </div>
          </div>
        ))}
      </div>
      <button className="text-button">
        View all students <span>→</span>
      </button>
    </aside>
  );
}

function LessonCard({
  lesson,
  parts,
  buildsOn = "",
  color,
  onLesson,
  onProgress,
}: {
  lesson: Lesson;
  parts: LessonParts;
  buildsOn?: string;
  color: string;
  onLesson: () => void;
  onProgress: () => void;
}) {
  const [open, setOpen] = useState(false),
    triggerRef = useRef<HTMLButtonElement>(null),
    menuRef = useRef<HTMLDivElement>(null);
  useClickOutside([triggerRef, menuRef], open, () => setOpen(false));
  return (
    <article
      className="lesson-card"
      role="link"
      tabIndex={0}
      onClick={onLesson}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget) onLesson();
      }}
    >
      <div className="lesson-title">
        <div>
          <small>LESSON {lesson.topic}</small>
          <h3>{lesson.title}</h3>
          {buildsOn && <p className="builds-on">Builds on: {buildsOn}</p>}
        </div>
        <div className="lesson-status">
          <StatusBadge status={parts.status} />
          {parts.status === "Published" && parts.live < parts.total && (
            <small>
              {parts.live} of {parts.total} parts live
            </small>
          )}
        </div>
      </div>
      <div
        className="lesson-thumb"
        style={{ "--accent": lesson.color ?? color } as React.CSSProperties}
      >
        <span className="hours">
          <Icon name="clock" size={14} /> {lesson.hours} hours
        </span>
      </div>
      <div className="lesson-foot">
        <span>Updated 24 Nov</span>
        <button
          ref={triggerRef}
          className="menu-trigger"
          aria-label="Lesson menu"
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(!open);
          }}
        >
          <Icon name="chevron" />
        </button>
      </div>
      {open && (
        <div
          ref={menuRef}
          className="dropdown lesson-menu"
          onClick={(e) => e.stopPropagation()}
        >
          <button onClick={onProgress}>
            <Icon name="chart" /> Student Progress
          </button>
        </div>
      )}
    </article>
  );
}

function AddLessonModal({
  syllabus,
  existingTopics,
  prerequisites = [],
  close,
  create,
}: {
  syllabus: { topic: number; name: string }[];
  existingTopics: number[];
  prerequisites?: Prerequisite[];
  close: () => void;
  create: (topic: number, hours: number, color: string) => void;
}) {
  const [filter, setFilter] = useState("By Name"),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState<number | null>(null),
    [hours, setHours] = useState(""),
    [color, setColor] = useState(lessonColors[0].value);
  const filtered = syllabus.filter((x) =>
    filter === "By Name"
      ? x.name.toLowerCase().includes(search.toLowerCase())
      : String(x.topic).includes(search),
  );
  return (
    <Modal close={close}>
      <div className="modal-head">
        <div>
          <p className="eyebrow">NEW LESSON</p>
          <h2>Add a lesson</h2>
          <p>Select from the syllabus and allocate teaching time.</p>
        </div>
        <button className="icon-button" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <div className="field">
        <label>1. Select the lesson from the syllabus</label>
        <div className="search-filter">
          <div className="searchbox">
            <Icon name="search" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search syllabus..."
            />
          </div>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>By Name</option>
            <option>By Topic Number</option>
          </select>
        </div>
      </div>
      <div className="syllabus-list">
        {filtered.map((row) => {
          const exists = existingTopics.includes(row.topic);
          return (
            <button
              disabled={exists}
              className={selected === row.topic ? "selected" : ""}
              onClick={() => setSelected(row.topic)}
              key={row.topic}
            >
              <span className="topic-number">{String(row.topic).padStart(2, "0")}</span>
              <strong>{row.name}</strong>
              {exists ? (
                <em>Already added</em>
              ) : selected === row.topic ? (
                <span className="selected-check">
                  <Icon name="check" size={15} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {selected !== null && (
        <PrerequisiteNote
          topic={selected}
          prerequisites={prerequisites}
          existingTopics={existingTopics}
        />
      )}
      <div className="field hours-field">
        <label>2. Allocated hours</label>
        <div>
          <input
            type="number"
            min="1"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder="e.g. 6"
          />
          <span>hours</span>
        </div>
      </div>
      <div className="field colour-field">
        <label id="lesson-colour-label">3. Lesson colour</label>
        <div className="colour-swatches" role="radiogroup" aria-labelledby="lesson-colour-label">
          {lessonColors.map((c) => {
            const isSelected = color === c.value;
            return (
              <button
                key={c.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={c.name}
                title={c.name}
                className={`colour-swatch${isSelected ? " selected" : ""}`}
                style={{ "--swatch": c.value } as React.CSSProperties}
                onClick={() => setColor(c.value)}
              >
                {isSelected && <Icon name="check" size={16} />}
              </button>
            );
          })}
        </div>
      </div>
      <div className="modal-actions">
        <button className="button secondary" onClick={close}>
          Cancel
        </button>
        <button
          className="button primary"
          disabled={!selected || !Number(hours)}
          onClick={() => selected && create(selected, Number(hours), color)}
        >
          Create lesson
        </button>
      </div>
    </Modal>
  );
}

type Prerequisite = { topic: number; name: string; needs: number[] };

// One line under the chosen syllabus topic: what it builds on, or what should be taught first.
function PrerequisiteNote({
  topic,
  prerequisites,
  existingTopics,
}: {
  topic: number;
  prerequisites: Prerequisite[];
  existingTopics: number[];
}) {
  const needs = prerequisites.find((t) => t.topic === topic)?.needs ?? [];
  if (!needs.length) return null;
  const nameOf = (n: number) => prerequisites.find((t) => t.topic === n)?.name ?? `Topic ${n}`;
  const missing = needs.filter((n) => !existingTopics.includes(n));
  return (
    <div className={`prereq-note ${missing.length ? "warn" : "ok"}`}>
      {missing.length
        ? `⚠ Teach first: ${missing.map((n) => `${nameOf(n)} (not added yet)`).join(", ")}`
        : `✓ Builds on: ${needs.map(nameOf).join(", ")}`}
    </div>
  );
}

function SubjectPage({
  subjectId,
  lessons,
  subpartsByLesson,
  setLessons,
  openLesson,
  openProgress,
  toast,
  goDashboard,
}: any) {
  const subject = demoData.subjects.find((s) => s.id === subjectId)!,
    [adding, setAdding] = useState(false),
    [deleting, setDeleting] = useState(false);
  const prerequisites: Prerequisite[] = demoData.prerequisites[subjectId] ?? [];
  // "Builds on: …" for a lesson card; prerequisites not added to this subject are marked.
  const buildsOn = (l: Lesson) =>
    (prerequisites.find((t) => t.topic === l.topic)?.needs ?? [])
      .map((n) => {
        const name = prerequisites.find((t) => t.topic === n)?.name ?? `Topic ${n}`;
        return lessons[subjectId].some((x: Lesson) => x.topic === n) ? name : `${name} (not added)`;
      })
      .join(", ");
  const [filter, setFilter] = useState("By Name"),
    [search, setSearch] = useState(""),
    // Shows a divider under the toolbar once the lesson cards have scrolled.
    [scrolled, setScrolled] = useState(false);
  const query = search.trim().toLowerCase();
  const visible = lessons[subjectId].filter(
    (l: Lesson) =>
      !query ||
      (filter === "By Name"
        ? l.title.toLowerCase().includes(query)
        : String(l.topic).includes(query)),
  );
  const create = (topic: number, hours: number, color: string) => {
    const syl = demoData.syllabus[subjectId].find((s) => s.topic === topic)!;
    setLessons((old: any) => ({
      ...old,
      [subjectId]: [
        ...old[subjectId],
        {
          id: `${subjectId}-${Date.now()}`,
          title: syl.name,
          topic,
          hours,
          color,
        },
      ],
    }));
    setAdding(false);
    toast("Lesson created");
  };
  const remove = (ids: string[]) => {
    setLessons((old: any) => ({
      ...old,
      [subjectId]: old[subjectId].filter((l: Lesson) => !ids.includes(l.id)),
    }));
    setDeleting(false);
    toast(`${ids.length} lesson${ids.length === 1 ? "" : "s"} deleted`);
  };
  return (
    <>
      <InnerHeader
        subject={subject.fullName}
        onBack={goDashboard}
        goDashboard={goDashboard}
        goSubject={() => {}}
      />
      <main className="subject-layout">
        <StudentsPanel count={subject.students} />
        <section className="subject-content">
          <h1 className="lessons-heading">
            Lessons <span>({lessons[subjectId].length})</span>
          </h1>
          <div className={`lesson-tools ${scrolled ? "is-scrolled" : ""}`}>
            <div className="search-filter lesson-filter">
              <div className="searchbox">
                <Icon name="search" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  inputMode={filter === "By Name" ? "text" : "numeric"}
                  placeholder={
                    filter === "By Name"
                      ? "Search lessons by name..."
                      : "Search by lesson number..."
                  }
                />
                {search && (
                  <button
                    className="clear-search"
                    aria-label="Clear search"
                    onClick={() => setSearch("")}
                  >
                    <Icon name="close" size={14} />
                  </button>
                )}
              </div>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filter lessons"
              >
                <option>By Name</option>
                <option>By Lesson Number</option>
              </select>
            </div>

            <button
              className="icon-button delete-trigger"
              title="Delete lessons"
              aria-label="Delete lessons"
              disabled={!lessons[subjectId].length}
              onClick={() => setDeleting(true)}
            >
              <Icon name="trash" />
            </button>
            <button className="button primary add-lesson-button" onClick={() => setAdding(true)}>
              <Icon name="plus" /> Add lesson
            </button>
          </div>
          <div
            className="lesson-scroll"
            onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0)}
          >
            {query && visible.length === 0 && (
              <p className="filter-empty">No lessons match “{search.trim()}”.</p>
            )}
            <div className="lesson-grid">
              {visible.map((l: Lesson) => (
                <LessonCard
                  key={l.id}
                  lesson={l}
                  parts={lessonParts(subpartsByLesson[l.id])}
                  buildsOn={buildsOn(l)}
                  color={subject.color}
                  onLesson={() => openLesson(l)}
                  onProgress={() => openProgress(l)}
                />
              ))}
            </div>
          </div>
        </section>
      </main>
      {adding && (
        <AddLessonModal
          syllabus={demoData.syllabus[subjectId] ?? []}
          existingTopics={lessons[subjectId].map((x: Lesson) => x.topic)}
          prerequisites={prerequisites}
          close={() => setAdding(false)}
          create={create}
        />
      )}
      {deleting && (
        <DeleteLessonsModal
          lessons={lessons[subjectId]}
          statusOf={(l: Lesson) => lessonParts(subpartsByLesson[l.id]).status}
          close={() => setDeleting(false)}
          remove={remove}
        />
      )}
    </>
  );
}

function DeleteLessonsModal({
  lessons,
  statusOf,
  close,
  remove,
}: {
  lessons: Lesson[];
  statusOf: (l: Lesson) => Status;
  close: () => void;
  remove: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState(""),
    [selected, setSelected] = useState<string[]>([]),
    [confirming, setConfirming] = useState(false);
  const shown = lessons.filter((l) => l.title.toLowerCase().includes(search.trim().toLowerCase()));
  const allShown = shown.length > 0 && shown.every((l) => selected.includes(l.id));
  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const toggleAll = () =>
    setSelected((s) =>
      allShown
        ? s.filter((id) => !shown.some((l) => l.id === id))
        : [...new Set([...s, ...shown.map((l) => l.id)])],
    );
  if (confirming)
    return (
      <Modal close={() => setConfirming(false)} small>
        <div className="confirm-icon danger-icon">
          <Icon name="trash" />
        </div>
        <h2>
          Delete {selected.length} lesson{selected.length === 1 ? "" : "s"}?
        </h2>
        <p className="confirm-text">
          This removes the selected lessons and their content. This can’t be undone.
        </p>
        <div className="modal-actions">
          <button className="button secondary" onClick={() => setConfirming(false)}>
            Cancel
          </button>
          <button className="button danger" onClick={() => remove(selected)}>
            Delete
          </button>
        </div>
      </Modal>
    );
  return (
    <Modal close={close}>
      <div className="modal-head">
        <div>
          <p className="eyebrow danger-eyebrow">DELETE LESSONS</p>
          <h2>Remove lessons</h2>
          <p>Search for lessons, then select the ones you want to delete.</p>
        </div>
        <button className="icon-button" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <div className="searchbox">
        <Icon name="search" />
        <input
          autoFocus
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search lesson name..."
        />
      </div>
      <label className="select-all">
        <input type="checkbox" checked={allShown} disabled={!shown.length} onChange={toggleAll} />
        <span>Select all{search.trim() ? " results" : ""}</span>
        <small>{selected.length} selected</small>
      </label>
      <div className="syllabus-list delete-list">
        {shown.length ? (
          shown.map((l) => (
            <label key={l.id} className={selected.includes(l.id) ? "selected" : ""}>
              <input
                type="checkbox"
                checked={selected.includes(l.id)}
                onChange={() => toggle(l.id)}
              />
              <span className="topic-number">{String(l.topic).padStart(2, "0")}</span>
              <strong>{l.title}</strong>
              <StatusBadge status={statusOf(l)} />
            </label>
          ))
        ) : (
          <p className="filter-empty">No lessons match “{search.trim()}”.</p>
        )}
      </div>
      <div className="modal-actions">
        <button className="button secondary" onClick={close}>
          Cancel
        </button>
        <button
          className="button danger"
          disabled={!selected.length}
          onClick={() => setConfirming(true)}
        >
          <Icon name="trash" size={15} /> Delete{selected.length ? ` ${selected.length}` : ""}
        </button>
      </div>
    </Modal>
  );
}

function SubpartsPage({
  subject,
  lesson,
  subparts,
  setSubparts,
  openEditor,
  openQuiz,
  goSubject,
  goDashboard,
}: any) {
  const add = () => {
    const next = {
      id: `sub-${Date.now()}`,
      title: `Subpart ${subparts.length + 1} – Untitled`,
      status: "Draft" as Status,
      versions: [
        {
          number: 1,
          status: "Draft" as Status,
          date: "Today",
          savedAt: new Date().toISOString(),
          content: "<h1>Untitled</h1><p>Start writing your lesson content here…</p>",
        },
      ],
    };
    setSubparts((x: any) => [...x, next]);
    openEditor(next.id);
  };
  const [statusFilter, setStatusFilter] = useState<"All" | "Published" | "Draft">("All");
  const group = (s: any) => (s.status === "Published" ? "Published" : "Draft");
  const counts = {
    All: subparts.length,
    Published: subparts.filter((s: any) => group(s) === "Published").length,
    Draft: subparts.filter((s: any) => group(s) === "Draft").length,
  };
  const shown = subparts
    .map((s: any, i: number) => ({ s, i }))
    .filter(({ s }: any) => statusFilter === "All" || group(s) === statusFilter);
  return (
    <>
      <InnerHeader
        subject={subject.fullName}
        lesson={lesson.title}
        onBack={goSubject}
        goDashboard={goDashboard}
        goSubject={goSubject}
      />
      <main className="page narrow">
        <div className="section-title">
          <div>
            <h1>Lesson content</h1>
            <p>Build and organise the learning journey for this lesson.</p>
          </div>
          <div className="subpart-header-actions">
            <div className="lesson-meta">
              <Icon name="clock" />
              <span>
                <strong>{lesson.hours} hours</strong> allocated
              </span>
            </div>
            <button
              className="button secondary quiz-button"
              onClick={openQuiz}
              aria-label="Open lesson quiz"
            >
              <Icon name="quiz" size={16} /> Lesson quiz →
            </button>
          </div>
        </div>
        <div className="subpart-layout">
          <div className="subpart-list">
            <div className="subpart-toolbar">
              <div className="status-filter" role="group" aria-label="Filter subparts by status">
                {(["All", "Published", "Draft"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={statusFilter === opt}
                    className={statusFilter === opt ? "active" : ""}
                    onClick={() => setStatusFilter(opt)}
                  >
                    {opt} ({counts[opt]})
                  </button>
                ))}
              </div>
              <button className="button primary add-lesson-button" onClick={add}>
                <Icon name="plus" /> Add subpart
              </button>
            </div>
            {shown.length === 0 && (
              <p className="subpart-empty">
                {statusFilter === "All"
                  ? "No subparts yet."
                  : `No ${statusFilter.toLowerCase()} subparts yet.`}
              </p>
            )}
            {shown.map(({ s, i }: any) => (
              <button
                className={`subpart-row ${s.status === "Published" ? "is-published" : "is-draft"}`}
                key={s.id}
                onClick={() => openEditor(s.id)}
              >
                <span className="subpart-index">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{s.title.replace(/^Subpart \d+ – /, "")}</h3>
                </div>
                <div className="subpart-version">
                  <StatusBadge status={s.status} />
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}

// Toolbar buttons: name and shortcut are shown in each tooltip.
type ToolId =
  | "bold"
  | "italic"
  | "underline"
  | "highlight"
  | "colour"
  | "strike"
  | "superscript"
  | "subscript"
  | "symbols"
  | "bullet"
  | "numbered"
  | "callout"
  | "table"
  | "divider"
  | "link"
  | "video"
  | "left"
  | "centre"
  | "right"
  | "justify"
  | "indent"
  | "outdent"
  | "quote"
  | "clear"
  | "undo"
  | "redo";
const TOOLS: Record<ToolId, { name: string; keys?: string; icon: React.ReactNode }> = {
  bold: { name: "Bold", keys: "Ctrl+B", icon: <Icon name="bold" size={16} /> },
  italic: { name: "Italic", keys: "Ctrl+I", icon: <Icon name="italic" size={16} /> },
  underline: { name: "Underline", keys: "Ctrl+U", icon: <Icon name="underline" size={16} /> },
  highlight: { name: "Highlight", keys: "Ctrl+Shift+H", icon: <Icon name="highlight" size={16} /> },
  // Drawn by the toolbar: an "A" with the current colour under it.
  colour: { name: "Text colour", icon: null },
  strike: { name: "Strikethrough", keys: "Ctrl+Shift+X", icon: <Icon name="strike" size={16} /> },
  superscript: { name: "Superscript", keys: "Ctrl+.", icon: <Icon name="superscript" size={16} /> },
  subscript: { name: "Subscript", keys: "Ctrl+,", icon: <Icon name="subscript" size={16} /> },
  symbols: { name: "Maths symbols", icon: <b className="tool-sigma">Σ</b> },
  bullet: { name: "Bullet list", keys: "Ctrl+Shift+8", icon: <Icon name="list" size={16} /> },
  numbered: {
    name: "Numbered list",
    keys: "Ctrl+Shift+7",
    icon: <Icon name="list-ordered" size={16} />,
  },
  callout: { name: "Callout box", icon: <Icon name="callout" size={16} /> },
  table: { name: "Table", keys: "Ctrl+Alt+T", icon: <Icon name="table" size={16} /> },
  divider: { name: "Divider line", keys: "Ctrl+Alt+R", icon: <Icon name="divider" size={16} /> },
  link: { name: "Link", keys: "Ctrl+K", icon: <Icon name="link" size={16} /> },
  video: { name: "YouTube video", icon: <Icon name="video" size={16} /> },
  left: { name: "Align left", keys: "Ctrl+Shift+L", icon: <Icon name="align-left" size={16} /> },
  centre: {
    name: "Align centre",
    keys: "Ctrl+Shift+E",
    icon: <Icon name="align-centre" size={16} />,
  },
  right: { name: "Align right", keys: "Ctrl+Shift+R", icon: <Icon name="align-right" size={16} /> },
  justify: { name: "Justify", keys: "Ctrl+Shift+J", icon: <Icon name="justify" size={16} /> },
  indent: { name: "Indent", keys: "Tab", icon: <Icon name="indent" size={16} /> },
  outdent: { name: "Outdent", keys: "Shift+Tab", icon: <Icon name="outdent" size={16} /> },
  quote: { name: "Quote", keys: "Ctrl+Shift+9", icon: <Icon name="quote" size={16} /> },
  clear: { name: "Clear formatting", keys: "Ctrl+\\", icon: <Icon name="eraser" size={16} /> },
  undo: { name: "Undo", keys: "Ctrl+Z", icon: <Icon name="undo" size={16} /> },
  redo: { name: "Redo", keys: "Ctrl+Y", icon: <Icon name="redo" size={16} /> },
};
// Always in the "More" menu.
const MORE_TOOLS: ToolId[] = [
  "strike",
  "indent",
  "outdent",
  "quote",
  "divider",
  "link",
  "video",
  "clear",
];
// Main toolbar groups, left to right (a divider goes between groups).
const TOOL_GROUPS: ToolId[][] = [
  ["bold", "italic", "underline", "highlight", "colour"],
  ["superscript", "subscript", "symbols"],
  ["bullet", "numbered"],
  ["callout", "table"],
  ["left", "centre", "right", "justify"],
];
// When the toolbar is too narrow, these move into "More" in this order (from the right side).
const OVERFLOW_ORDER: ToolId[] = [
  "justify",
  "right",
  "centre",
  "left",
  "table",
  "callout",
  "symbols",
  "numbered",
  "bullet",
  "subscript",
  "superscript",
  "colour",
  "highlight",
];
// After all of those, the Image label and then the style label get shorter.
const OVERFLOW_STEPS = OVERFLOW_ORDER.length + 2;
const CALLOUT_TYPES = [
  { type: "remember", label: "Remember" },
  { type: "tip", label: "Tip" },
  { type: "warning", label: "Warning" },
  { type: "example", label: "Example" },
];
// A "Remember" box is a plain .callout (as saved before callouts had types).
const calloutType = (box: Element) =>
  CALLOUT_TYPES.find((t) => box.classList.contains(`callout-${t.type}`))?.type ?? "remember";
const BLOCK_STYLES = [
  { tag: "p", name: "Normal text" },
  { tag: "h1", name: "Heading 1" },
  { tag: "h2", name: "Heading 2" },
  { tag: "h3", name: "Heading 3" },
];
const TEXT_COLOURS = [
  { name: "Default", value: "" },
  { name: "Red", value: "#c5221f" },
  { name: "Blue", value: "#1a5fd0" },
  { name: "Green", value: "#188038" },
  { name: "Orange", value: "#c25e00" },
];
const MATHS_SYMBOLS = "× ÷ ± − = ≠ ≈ < > ≤ ≥ √ π ° % ½ ¼ ¾ ∞ ∠ △ ⊥ ∥".split(" ");
const tableHtml =
  "<table><thead><tr><th><br></th><th><br></th><th><br></th></tr></thead><tbody>" +
  "<tr><td><br></td><td><br></td><td><br></td></tr>".repeat(2) +
  "</tbody></table>";
// Only web and mail links; a missing scheme becomes https://.
const cleanUrl = (raw: string) => {
  const url = raw.trim();
  if (!url) return "";
  const full = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
  return /^(https?|mailto):/i.test(full) ? full : "";
};
// YouTube video id from a watch, share (youtu.be), shorts or embed link.
const youTubeId = (raw: string) => {
  const m = raw
    .trim()
    .match(
      /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})(?:[?&#].*)?$/i,
    );
  return m?.[1] ?? "";
};
const rgbToHex = (c: string) => {
  const m = c.match(/\d+/g);
  return m && m.length >= 3
    ? "#" + m.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("")
    : c.toLowerCase();
};
const opensPop = (id: ToolId) => ["colour", "symbols", "callout", "link", "video"].includes(id);
type Popover = "style" | "colour" | "symbols" | "callout" | "more" | "link" | "video";
const POPOVER_WIDTH: Record<Popover, number> = {
  style: 220,
  callout: 200,
  colour: 190,
  symbols: 232,
  more: 250,
  link: 340,
  video: 360,
};

function Toolbar({
  editorRef,
  readOnly,
  insertImage,
}: {
  editorRef: React.RefObject<HTMLDivElement | null>;
  readOnly: boolean;
  insertImage: () => void;
}) {
  const [active, setActive] = useState<Partial<Record<ToolId, boolean>>>({}),
    [blockStyle, setBlockStyle] = useState("p"),
    [textColour, setTextColour] = useState(""),
    // How many overflow steps are applied (see OVERFLOW_ORDER), so the toolbar stays on one line.
    [compact, setCompact] = useState(0),
    [align, setAlign] = useState<"left" | "centre" | "right" | "justify">("left"),
    [callout, setCallout] = useState<string | null>(null),
    [pop, setPop] = useState<{ kind: Popover; left: number; top: number } | null>(null),
    [url, setUrl] = useState(""),
    [editingLink, setEditingLink] = useState(false),
    [tableBar, setTableBar] = useState<{ top: number; left: number } | null>(null);
  const barRef = useRef<HTMLDivElement>(null),
    popRef = useRef<HTMLDivElement>(null),
    neededWidth = useRef<number[]>([]),
    savedRange = useRef<Range | null>(null);

  // The element (inside the editor) where the selection ends, or null.
  const selectionEl = () => {
    const editor = editorRef.current,
      sel = window.getSelection();
    if (!editor || !sel?.rangeCount) return null;
    const node = sel.getRangeAt(0).endContainer;
    if (!editor.contains(node)) return null;
    return node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  };
  const inEditor = (selector: string) => {
    const el = selectionEl()?.closest(selector);
    return el && editorRef.current?.contains(el) ? (el as HTMLElement) : null;
  };
  // Tells the editor page its content changed (marks it unsaved).
  const changed = () => editorRef.current?.dispatchEvent(new Event("input", { bubbles: true }));
  // Top-level block holding the cursor (paragraph, heading, list, table…).
  const currentBlock = () => {
    const editor = editorRef.current;
    let node: Node | null = selectionEl();
    while (node && node.parentNode !== editor) node = node.parentNode;
    return node;
  };
  const placeCaret = (node: Node, atEnd = false) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    range.collapse(!atEnd);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  };
  // Puts the cursor back where it was before a popover took focus (or at the end of the lesson).
  const saveSelection = () => {
    const sel = window.getSelection();
    savedRange.current =
      sel?.rangeCount && editorRef.current?.contains(sel.getRangeAt(0).endContainer)
        ? sel.getRangeAt(0).cloneRange()
        : null;
  };
  const restoreSelection = () => {
    const editor = editorRef.current,
      sel = window.getSelection();
    if (!editor || !sel) return;
    editor.focus();
    sel.removeAllRanges();
    if (savedRange.current && editor.contains(savedRange.current.endContainer))
      sel.addRange(savedRange.current);
    else placeCaret(editor, true);
  };
  // New blocks go after the block holding the cursor (never splitting it), or at the end.
  const insertBlock = (html: string) => {
    const editor = editorRef.current;
    if (!editor) return [];
    const block = currentBlock();
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    const added = [...tpl.content.children] as HTMLElement[];
    editor.insertBefore(tpl.content, block ? block.nextSibling : null);
    // Keep an empty paragraph after a block at the very end, so the teacher can keep typing below it.
    const last = added[added.length - 1];
    if (last && !last.nextSibling) last.after(document.createElement("p"));
    if (last?.nextElementSibling?.tagName === "P" && !last.nextElementSibling.childNodes.length)
      last.nextElementSibling.appendChild(document.createElement("br"));
    changed();
    return added;
  };

  const update = () => {
    const inside = !!selectionEl();
    const block = (document.queryCommandValue("formatBlock") || "").toLowerCase();
    if (inside) {
      setBlockStyle(["h1", "h2", "h3"].includes(block) ? block : "p");
      const colour = rgbToHex(document.queryCommandValue("foreColor") || "");
      setTextColour(TEXT_COLOURS.find((c) => c.value && c.value === colour)?.value ?? "");
      setAlign(
        document.queryCommandState("justifyCenter")
          ? "centre"
          : document.queryCommandState("justifyRight")
            ? "right"
            : document.queryCommandState("justifyFull")
              ? "justify"
              : "left",
      );
      const box = inEditor("blockquote.callout");
      setCallout(box ? calloutType(box) : null);
    }
    setActive({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
      strike: document.queryCommandState("strikeThrough"),
      highlight: !!inEditor("mark"),
      superscript: document.queryCommandState("superscript"),
      subscript: document.queryCommandState("subscript"),
      bullet: document.queryCommandState("insertUnorderedList"),
      numbered: document.queryCommandState("insertOrderedList"),
      callout: !!inEditor("blockquote.callout"),
      quote: !!inEditor("blockquote.quote"),
      link: !!inEditor("a"),
    });
    placeTableBar();
  };
  // Small bar above the table that holds the cursor.
  const placeTableBar = () => {
    const table = readOnly ? null : inEditor("table");
    const card = barRef.current?.closest(".editor-card");
    if (!table || !card || !barRef.current) return setTableBar(null);
    const c = card.getBoundingClientRect(),
      t = table.getBoundingClientRect(),
      minTop = barRef.current.getBoundingClientRect().bottom - c.top + 6;
    setTableBar({ top: Math.max(minTop, t.top - c.top - 40), left: Math.max(8, t.left - c.left) });
  };
  useEffect(() => {
    const editor = editorRef.current;
    document.addEventListener("selectionchange", update);
    editor?.addEventListener("scroll", placeTableBar);
    return () => {
      document.removeEventListener("selectionchange", update);
      editor?.removeEventListener("scroll", placeTableBar);
    };
  });

  const exec = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    changed();
    update();
  };
  const setStyle = (tag: string) => {
    restoreSelection();
    exec("formatBlock", tag);
    setPop(null);
  };
  const toggleHighlight = () => {
    const mark = inEditor("mark");
    const sel = window.getSelection();
    if (mark) {
      mark.replaceWith(...mark.childNodes);
    } else if (sel?.rangeCount && !sel.isCollapsed) {
      const range = sel.getRangeAt(0);
      const blocks = "p, h1, h2, h3, li, ul, ol, table, tr, td, th, blockquote, div, hr";
      if (range.cloneContents().querySelector(blocks)) {
        // Selection spans several blocks: a <mark> can't wrap them, so colour the text instead.
        exec("hiliteColor", "#fff2a8");
        return;
      }
      const el = document.createElement("mark");
      el.appendChild(range.extractContents());
      range.insertNode(el);
      placeCaret(el, true);
    } else return;
    editorRef.current?.normalize();
    changed();
    update();
  };
  // Colour is written as <span style="color">; "Default" removes it again.
  const applyColour = (value: string) => {
    restoreSelection();
    const editor = editorRef.current;
    document.execCommand("styleWithCSS", false, "true");
    // For "Default", colour with a marker first (the browser splits existing colours cleanly), then unwrap it.
    const marker = "#010203";
    document.execCommand("foreColor", false, value || marker);
    document.execCommand("styleWithCSS", false, "false");
    if (!value && editor) {
      editor.querySelectorAll<HTMLElement>("[style*='color'], font[color]").forEach((el) => {
        const c = rgbToHex(el.getAttribute("color") ?? el.style.color);
        if (c !== marker) return;
        el.style.removeProperty("color");
        el.removeAttribute("color");
        if (!el.getAttribute("style")) el.removeAttribute("style");
        if ((el.tagName === "SPAN" || el.tagName === "FONT") && !el.attributes.length)
          el.replaceWith(...el.childNodes);
      });
    }
    setPop(null);
    changed();
    update();
  };
  const insertSymbol = (symbol: string) => {
    restoreSelection();
    document.execCommand("insertText", false, symbol);
    setPop(null);
    changed();
    update();
  };
  // Removes bold, italic, underline, colour, highlight, superscript and subscript from the selection.
  const clearFormatting = () => {
    const editor = editorRef.current,
      sel = window.getSelection();
    if (!editor || !sel?.rangeCount || !editor.contains(sel.getRangeAt(0).endContainer)) return;
    editor.focus();
    document.execCommand("removeFormat");
    const range = sel.rangeCount ? sel.getRangeAt(0) : null;
    if (range)
      editor.querySelectorAll("mark").forEach((m) => {
        if (range.intersectsNode(m)) m.replaceWith(...m.childNodes);
      });
    editor.normalize();
    changed();
    update();
  };
  // Same type inside a callout removes the box; another type changes it; otherwise a new box is added.
  const applyCallout = (type: string) => {
    restoreSelection();
    const box = inEditor("blockquote.callout");
    const label = CALLOUT_TYPES.find((t) => t.type === type)?.label ?? "Remember";
    const cls = type === "remember" ? "callout" : `callout callout-${type}`;
    if (box && calloutType(box) === type) {
      const first = box.firstChild;
      box.replaceWith(...box.childNodes);
      if (first) placeCaret(first, true);
      changed();
    } else if (box) {
      box.className = cls;
      // Swap the bold label at the start of the box, if it is still there.
      const strong = box.querySelector("p:first-child > strong:first-child");
      if (strong && CALLOUT_TYPES.some((t) => strong.textContent === `${t.label}:`))
        strong.textContent = `${label}:`;
      changed();
    } else {
      const [added] = insertBlock(
        `<blockquote class="${cls}"><p><strong>${label}:</strong>&nbsp;</p></blockquote>`,
      );
      if (added) placeCaret(added.querySelector("p") ?? added, true);
    }
    setPop(null);
    update();
  };
  // Quote: wraps the paragraph holding the cursor in a grey quote block (or removes it).
  const toggleQuote = () => {
    const quote = inEditor("blockquote.quote");
    if (quote) {
      const first = quote.firstChild;
      quote.replaceWith(...quote.childNodes);
      if (first) placeCaret(first, true);
      changed();
    } else {
      const block = currentBlock();
      if (block instanceof HTMLElement && /^(P|H[1-3])$/.test(block.tagName)) {
        const q = document.createElement("blockquote");
        q.className = "quote";
        block.replaceWith(q);
        q.appendChild(block);
        placeCaret(block, true);
        changed();
      } else {
        const [added] = insertBlock('<blockquote class="quote"><p><br></p></blockquote>');
        if (added) placeCaret(added.querySelector("p") ?? added);
      }
    }
    update();
  };
  // Headings never become list items: they turn into normal paragraphs first.
  const makeList = (cmd: "insertUnorderedList" | "insertOrderedList") => {
    const editor = editorRef.current,
      sel = window.getSelection();
    editor?.focus();
    const range = sel?.rangeCount ? sel.getRangeAt(0) : null;
    const heading =
      inEditor("h1, h2, h3") ||
      (range &&
        [...(editor?.querySelectorAll("h1, h2, h3") ?? [])].some((h) => range.intersectsNode(h)));
    if (heading) document.execCommand("formatBlock", false, "p");
    exec(cmd);
  };
  const addTable = () => {
    const [table] = insertBlock(tableHtml);
    const first = table?.querySelector("th");
    if (first) placeCaret(first);
    update();
  };
  const addDivider = () => {
    const [hr] = insertBlock("<hr>");
    if (hr?.nextElementSibling) placeCaret(hr.nextElementSibling);
    update();
  };

  // Opens a popover under its toolbar button (or under "More" when the button is in that menu).
  const openPop = (kind: Popover, toolId?: string) => {
    const bar = barRef.current,
      card = bar?.closest(".editor-card") as HTMLElement | null;
    const anchor =
      (toolId && bar?.querySelector<HTMLElement>(`[data-tool="${toolId}"]`)) ||
      bar?.querySelector<HTMLElement>(".tool-more");
    const width = POPOVER_WIDTH[kind],
      cardWidth = card?.clientWidth ?? 800;
    const rightAligned = kind === "more" || !toolId || anchor?.classList.contains("tool-more");
    const left = anchor
      ? rightAligned
        ? anchor.offsetLeft + anchor.offsetWidth - width
        : anchor.offsetLeft
      : 8;
    setPop({
      kind,
      left: Math.max(8, Math.min(left, cardWidth - width - 8)),
      top: bar ? bar.offsetTop + bar.offsetHeight + 6 : 58,
    });
  };
  const togglePop = (kind: Popover, toolId?: string) => {
    if (pop?.kind === kind) return setPop(null);
    saveSelection();
    openPop(kind, toolId);
  };
  const openLink = () => {
    saveSelection();
    const a = inEditor("a");
    setUrl(a?.getAttribute("href") ?? "");
    setEditingLink(!!a);
    openPop("link", "link");
  };
  const openVideo = () => {
    saveSelection();
    setUrl("");
    openPop("video", "video");
  };
  const closePop = () => {
    const kind = pop?.kind;
    setPop(null);
    if (kind === "link" || kind === "video") restoreSelection();
  };
  const applyLink = (raw: string) => {
    const href = cleanUrl(raw);
    if (!href) return;
    restoreSelection();
    const existing = inEditor("a") as HTMLAnchorElement | null;
    const sel = window.getSelection();
    if (existing) existing.setAttribute("href", href);
    else if (sel && !sel.isCollapsed) document.execCommand("createLink", false, href);
    else
      document.execCommand(
        "insertHTML",
        false,
        `<a href="${href.replace(/"/g, "&quot;")}">${href.replace(/</g, "&lt;")}</a>`,
      );
    // Links open in a new tab.
    editorRef.current?.querySelectorAll("a").forEach((a) => {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    });
    setPop(null);
    changed();
    update();
  };
  const removeLink = () => {
    restoreSelection();
    const a = inEditor("a");
    if (a) a.replaceWith(...a.childNodes);
    setPop(null);
    changed();
    update();
  };
  const applyVideo = (raw: string) => {
    const id = youTubeId(raw);
    if (!id) return;
    restoreSelection();
    insertBlock(
      `<div class="video-embed" contenteditable="false"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="YouTube video" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`,
    );
    setPop(null);
    update();
  };

  // Table bar actions.
  const tableAction = (action: "row" | "col" | "delRow" | "delCol" | "delTable") => {
    const cell = inEditor("td, th") as HTMLTableCellElement | null,
      table = cell?.closest("table");
    if (!cell || !table) return;
    const row = cell.parentElement as HTMLTableRowElement,
      index = cell.cellIndex;
    const emptyCell = (tag: string) => {
      const c = document.createElement(tag);
      c.appendChild(document.createElement("br"));
      return c;
    };
    let focus: Node | null = cell;
    if (action === "row") {
      const tr = document.createElement("tr");
      for (let i = 0; i < row.cells.length; i++) tr.appendChild(emptyCell("td"));
      if (row.parentElement?.tagName === "THEAD") {
        const body = table.tBodies[0] ?? table.appendChild(document.createElement("tbody"));
        body.insertBefore(tr, body.firstChild);
      } else row.after(tr);
      focus = tr.cells[index] ?? tr.cells[0];
    } else if (action === "col") {
      [...table.rows].forEach((r) => {
        const ref = r.cells[index];
        const c = emptyCell(r.parentElement?.tagName === "THEAD" ? "th" : "td");
        if (ref) ref.after(c);
        else r.appendChild(c);
        if (r === row) focus = c;
      });
    } else if (action === "delRow") {
      const next = (row.nextElementSibling ?? row.previousElementSibling) as HTMLTableRowElement;
      row.remove();
      focus = next?.cells[index] ?? next?.cells[0] ?? table.rows[0]?.cells[0] ?? null;
    } else if (action === "delCol") {
      [...table.rows].forEach((r) => r.cells[index]?.remove());
      focus = row.cells[index] ?? row.cells[index - 1] ?? null;
    }
    if (action === "delTable" || !table.rows.length || !table.rows[0].cells.length) {
      focus = table.nextElementSibling ?? table.previousElementSibling;
      table.remove();
    }
    if (focus) placeCaret(focus);
    changed();
    update();
  };

  const runTool = (id: ToolId) => {
    if (readOnly) return;
    if (id === "highlight") toggleHighlight();
    else if (id === "colour") togglePop("colour", "colour");
    else if (id === "symbols") togglePop("symbols", "symbols");
    else if (id === "callout") togglePop("callout", "callout");
    else if (id === "bullet") makeList("insertUnorderedList");
    else if (id === "numbered") makeList("insertOrderedList");
    else if (id === "strike") exec("strikeThrough");
    else if (id === "quote") toggleQuote();
    else if (id === "table") addTable();
    else if (id === "divider") addDivider();
    else if (id === "link") openLink();
    else if (id === "video") openVideo();
    else if (id === "left") exec("justifyLeft");
    else if (id === "centre") exec("justifyCenter");
    else if (id === "right") exec("justifyRight");
    else if (id === "justify") exec("justifyFull");
    else if (id === "clear") clearFormatting();
    else exec(id);
    // Tools that don't open their own popover close the "More" menu.
    if (!opensPop(id) && pop?.kind === "more") setPop(null);
  };

  // Keyboard shortcuts (bold, italic, underline and undo are built into the browser).
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || readOnly) return;
    const onKey = (e: KeyboardEvent) => {
      // Tab / Shift+Tab indent and outdent (except in tables, where Tab keeps its usual job).
      if (e.key === "Tab" && !e.ctrlKey && !e.metaKey && !e.altKey && !inEditor("table")) {
        e.preventDefault();
        return runTool(e.shiftKey ? "outdent" : "indent");
      }
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      let id: ToolId | null = null;
      if (e.altKey && !e.shiftKey) {
        if (e.code === "Digit0") return (e.preventDefault(), exec("formatBlock", "p"));
        if (e.code === "Digit1") return (e.preventDefault(), exec("formatBlock", "h1"));
        if (e.code === "Digit2") return (e.preventDefault(), exec("formatBlock", "h2"));
        if (e.code === "Digit3") return (e.preventDefault(), exec("formatBlock", "h3"));
        if (e.code === "KeyT") id = "table";
        else if (e.code === "KeyR") id = "divider";
      } else if (e.shiftKey && !e.altKey) {
        if (e.code === "KeyH") id = "highlight";
        else if (e.code === "Digit8") id = "bullet";
        else if (e.code === "Digit7") id = "numbered";
        else if (e.code === "KeyB") return (e.preventDefault(), saveSelection(), applyCallout("remember"));
        else if (e.code === "KeyX") id = "strike";
        else if (e.code === "Digit9") id = "quote";
        else if (e.code === "KeyL") id = "left";
        else if (e.code === "KeyE") id = "centre";
        else if (e.code === "KeyR") id = "right";
        else if (e.code === "KeyJ") id = "justify";
        else if (e.code === "KeyZ") id = "redo";
      } else if (!e.altKey) {
        if (k === ".") id = "superscript";
        else if (k === ",") id = "subscript";
        else if (k === "k") id = "link";
        else if (k === "y") id = "redo";
        else if (k === "\\") id = "clear";
      }
      if (!id) return;
      e.preventDefault();
      runTool(id);
    };
    editor.addEventListener("keydown", onKey);
    return () => editor.removeEventListener("keydown", onKey);
  });

  // Close the open popover on an outside click or Escape. Toolbar buttons toggle their own popover.
  useClickOutside(popRef, !!pop, () => setPop(null), {
    ignore: (t) => !!t.closest("[data-pop-anchor]"),
    onEscape: closePop,
  });
  useEffect(() => {
    if (readOnly) setPop(null);
  }, [readOnly]);

  // Keep the toolbar on one line: shorten labels, then move more tools into "More", when it is too narrow.
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const fit = () => {
      const needed = neededWidth.current;
      if (bar.scrollWidth > bar.clientWidth + 1 && compact < OVERFLOW_STEPS) {
        needed[compact] = bar.scrollWidth;
        setCompact(compact + 1);
      } else if (compact > 0 && bar.clientWidth >= (needed[compact - 1] ?? Infinity)) {
        setCompact(compact - 1);
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [compact]);

  const isActive = (id: ToolId) =>
    id === "left" || id === "centre" || id === "right" || id === "justify"
      ? !!selectionEl() && align === id
      : id === "callout"
        ? !!callout
        : !!active[id];
  const tip = (id: ToolId) =>
    TOOLS[id].keys ? `${TOOLS[id].name} (${TOOLS[id].keys})` : TOOLS[id].name;

  const tool = (id: ToolId, icon: React.ReactNode = TOOLS[id].icon) => (
    <button
      key={id}
      type="button"
      data-tool={id}
      data-pop-anchor={opensPop(id) ? "" : undefined}
      disabled={readOnly}
      title={tip(id)}
      aria-label={TOOLS[id].name}
      aria-pressed={opensPop(id) || id === "undo" || id === "redo" ? undefined : isActive(id)}
      aria-haspopup={opensPop(id) ? "dialog" : undefined}
      aria-expanded={opensPop(id) ? pop?.kind === (id === "colour" ? "colour" : id) : undefined}
      className={isActive(id) || pop?.kind === id ? "active" : ""}
      onMouseDown={(e) => {
        e.preventDefault();
        runTool(id);
      }}
    >
      {icon}
    </button>
  );
  const hidden = new Set(OVERFLOW_ORDER.slice(0, compact));
  const shortImage = compact > OVERFLOW_ORDER.length,
    shortStyle = compact > OVERFLOW_ORDER.length + 1;
  const moreTools = [...TOOL_GROUPS.flat().filter((id) => hidden.has(id)), ...MORE_TOOLS];
  const styleName = BLOCK_STYLES.find((s) => s.tag === blockStyle)?.name ?? "Normal text";
  const icon = (id: ToolId) =>
    id === "colour" ? (
      <span className="tool-colour">
        A<span style={{ background: textColour || "#3a4256" }} />
      </span>
    ) : (
      TOOLS[id].icon
    );
  return (
    <>
      <div
        ref={barRef}
        className={`toolbar ${readOnly ? "is-readonly" : ""}`}
        role="toolbar"
        aria-label="Formatting"
      >
        <button
          type="button"
          data-tool="style"
          data-pop-anchor=""
          className={`tool-style ${shortStyle ? "is-short" : ""} ${pop?.kind === "style" ? "active" : ""}`}
          disabled={readOnly}
          title="Text style (Ctrl+Alt+0–3)"
          aria-label={`Text style: ${styleName}`}
          aria-haspopup="menu"
          aria-expanded={pop?.kind === "style"}
          onMouseDown={(e) => {
            e.preventDefault();
            togglePop("style", "style");
          }}
        >
          <span>{shortStyle ? styleName.replace("Heading ", "H").replace(" text", "") : styleName}</span>
          <Icon name="chevron" size={14} />
        </button>
        {TOOL_GROUPS.map((group, g) => {
          const shown = group.filter((id) => !hidden.has(id));
          return shown.length ? (
            <Fragment key={g}>
              <i />
              {shown.map((id) => tool(id, icon(id)))}
            </Fragment>
          ) : null;
        })}
        <i />
        <button
          type="button"
          disabled={readOnly}
          className="tool-file"
          onClick={insertImage}
          aria-label="Insert image"
          title={
            readOnly
              ? "Insert image"
              : "Insert image · Drag an image to move it · Click an image to resize or crop it"
          }
        >
          <Icon name="image" size={15} /> {!shortImage && "Image"}
        </button>
        <i />
        {tool("undo")}
        {tool("redo")}
        <i />
        <button
          type="button"
          data-pop-anchor=""
          className={`tool-more ${pop?.kind === "more" ? "active" : ""}`}
          disabled={readOnly}
          title="More tools"
          aria-label="More tools"
          aria-haspopup="menu"
          aria-expanded={pop?.kind === "more"}
          onMouseDown={(e) => {
            e.preventDefault();
            togglePop("more");
          }}
        >
          <Icon name="more" size={16} />
        </button>
      </div>
      {pop && (
        <div
          ref={popRef}
          className={`tool-pop pop-${pop.kind}`}
          style={{ left: pop.left, top: pop.top, width: POPOVER_WIDTH[pop.kind] }}
          // Clicking a menu item must not move the cursor out of the lesson (text fields still focus).
          onMouseDown={(e) => {
            if (!(e.target as Element).closest("input")) e.preventDefault();
          }}
        >
          {pop.kind === "style" && (
            <div role="menu" aria-label="Text style">
              {BLOCK_STYLES.map((s) => (
                <button
                  key={s.tag}
                  type="button"
                  role="menuitemradio"
                  aria-checked={blockStyle === s.tag}
                  className={`style-option style-${s.tag} ${blockStyle === s.tag ? "active" : ""}`}
                  onClick={() => setStyle(s.tag)}
                >
                  {s.name}
                </button>
              ))}
            </div>
          )}
          {pop.kind === "colour" && (
            <div className="colour-grid" role="menu" aria-label="Text colour">
              {TEXT_COLOURS.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  role="menuitemradio"
                  aria-checked={textColour === c.value}
                  title={c.name}
                  aria-label={c.name}
                  className={textColour === c.value ? "active" : ""}
                  onClick={() => applyColour(c.value)}
                >
                  <span style={{ background: c.value || "#3a4256" }}>
                    {!c.value && <Icon name="close" size={12} />}
                  </span>
                </button>
              ))}
            </div>
          )}
          {pop.kind === "callout" && (
            <div role="menu" aria-label="Callout box">
              {CALLOUT_TYPES.map((t) => (
                <button
                  key={t.type}
                  type="button"
                  role="menuitemradio"
                  aria-checked={callout === t.type}
                  className={`callout-option ${callout === t.type ? "active" : ""}`}
                  title={
                    callout === t.type
                      ? `Remove the ${t.label} box`
                      : callout
                        ? `Change to a ${t.label} box`
                        : `Add a ${t.label} box`
                  }
                  onClick={() => applyCallout(t.type)}
                >
                  <span className={`callout-swatch callout-swatch-${t.type}`} />
                  {t.label}
                </button>
              ))}
            </div>
          )}
          {pop.kind === "symbols" && (
            <div className="symbol-grid" role="menu" aria-label="Maths symbols">
              {MATHS_SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  role="menuitem"
                  title={`Insert ${sym}`}
                  onClick={() => insertSymbol(sym)}
                >
                  {sym}
                </button>
              ))}
            </div>
          )}
          {pop.kind === "more" && (
            <div role="menu" aria-label="More tools">
              {moreTools.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="menuitem"
                  title={tip(id)}
                  className={`more-item ${isActive(id) ? "active" : ""}`}
                  onClick={() => runTool(id)}
                >
                  {icon(id)}
                  <span>{TOOLS[id].name}</span>
                  {TOOLS[id].keys && <kbd>{TOOLS[id].keys}</kbd>}
                </button>
              ))}
            </div>
          )}
          {(pop.kind === "link" || pop.kind === "video") && (
            <form
              className="url-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (pop.kind === "link") applyLink(url);
                else applyVideo(url);
              }}
            >
              <label htmlFor="tool-url">
                {pop.kind === "link" ? "Link address" : "YouTube link"}
              </label>
              <div>
                <input
                  id="tool-url"
                  autoFocus
                  value={url}
                  placeholder={
                    pop.kind === "link" ? "https://example.com" : "https://youtu.be/…"
                  }
                  onChange={(e) => setUrl(e.target.value)}
                />
                <button
                  type="submit"
                  className="button primary"
                  disabled={pop.kind === "link" ? !cleanUrl(url) : !youTubeId(url)}
                >
                  {pop.kind === "video" ? "Insert" : editingLink ? "Update" : "Add link"}
                </button>
              </div>
              {pop.kind === "link" && editingLink && (
                <button type="button" className="link-remove" onClick={removeLink}>
                  Remove link
                </button>
              )}
              <small>
                {pop.kind === "link"
                  ? "Opens in a new tab"
                  : url.trim() && !youTubeId(url)
                    ? "Paste a YouTube video link, e.g. youtube.com/watch?v=…"
                    : "Added below the paragraph your cursor is in"}
              </small>
            </form>
          )}
        </div>
      )}
      {tableBar && (
        <div
          className="table-bar"
          style={{ top: tableBar.top, left: tableBar.left }}
          onMouseDown={(e) => e.preventDefault()}
        >
          <button type="button" title="Add a row below" onClick={() => tableAction("row")}>
            Add row
          </button>
          <button type="button" title="Add a column to the right" onClick={() => tableAction("col")}>
            Add column
          </button>
          <i />
          <button type="button" title="Delete this row" onClick={() => tableAction("delRow")}>
            Delete row
          </button>
          <button type="button" title="Delete this column" onClick={() => tableAction("delCol")}>
            Delete column
          </button>
          <button
            type="button"
            className="danger"
            title="Delete the whole table"
            onClick={() => tableAction("delTable")}
          >
            Delete table
          </button>
        </div>
      )}
    </>
  );
}

function TextBookPanel({
  pdfs,
  active,
  choose,
  onUpload,
  hideHeading = false,
}: {
  pdfs: RefPdf[];
  active: RefPdf | null;
  choose: (p: RefPdf) => void;
  onUpload: () => void;
  /** Hide the "Reference" header row when the host shows its own (e.g. a tab bar). The expanded view keeps it. */
  hideHeading?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<"book" | "pdf">("book"),
    [picker, setPicker] = useState(false),
    pickerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (active) setTab("pdf");
  }, [active?.url]);
  useEffect(() => {
    if (!expanded) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [expanded]);
  useClickOutside(pickerRef, picker, () => setPicker(false));
  const showing = tab === "pdf" && !!active;
  return (
    <>
      {expanded && <div className="ref-backdrop" onMouseDown={() => setExpanded(false)} />}
      <section
        className={`side-panel textbook ${expanded ? "ref-expanded" : ""} ${
          hideHeading && !expanded ? "no-heading" : ""
        }`}
      >
        {(!hideHeading || expanded) && (
          <div className="panel-heading ref-heading">
            <div>
              <span className="tiny-icon">
                <Icon name="book" size={16} />
              </span>
              <h3>Reference</h3>
            </div>
            <button
              className="ref-expand"
              title={expanded ? "Collapse" : "Expand"}
              aria-label={expanded ? "Collapse reference" : "Expand reference"}
              onClick={() => setExpanded(!expanded)}
            >
              <Icon name={expanded ? "close" : "expand"} />
            </button>
          </div>
        )}
        <div className="ref-bar">
          <div className="ref-tabs" role="tablist">
            <button
              role="tab"
              aria-selected={tab === "book"}
              className={tab === "book" ? "active" : ""}
              onClick={() => setTab("book")}
            >
              Text book
            </button>
            <div className="ref-picker" ref={pickerRef}>
              <button
                role="tab"
                aria-selected={!!showing}
                aria-haspopup="listbox"
                aria-expanded={picker}
                className={showing ? "active" : ""}
                title={showing ? active!.name : "Select reference"}
                onClick={() => setPicker(!picker)}
              >
                <span>{showing ? active!.name : "Select reference"}</span>
                <Icon name="chevron" size={13} />
              </button>
              {picker && (
                <div className="dropdown ref-menu" role="listbox">
                  <strong>Uploaded PDFs</strong>
                  {pdfs.length ? (
                    pdfs.map((p) => (
                      <button
                        key={p.url}
                        role="option"
                        aria-selected={showing && active!.url === p.url}
                        className={showing && active!.url === p.url ? "selected" : ""}
                        onClick={() => {
                          choose(p);
                          setTab("pdf");
                          setPicker(false);
                        }}
                      >
                        <span className="pdf-badge">PDF</span>
                        <em title={p.name}>{p.name}</em>
                        {showing && active!.url === p.url && <Icon name="check" size={14} />}
                      </button>
                    ))
                  ) : (
                    <p>No PDFs yet. Upload one here or attach one in the AI Assistant.</p>
                  )}
                </div>
              )}
            </div>
          </div>
          <button className="ref-upload" title="Upload another PDF" onClick={onUpload}>
            <Icon name="upload" size={13} /> Upload another PDF
          </button>
        </div>
        {showing ? (
          <iframe src={active!.url} title={active!.name} />
        ) : (
          <div className="book-page">
            <div className="page-no">42</div>
            <p className="book-kicker">UNIT 01 · NUMBER</p>
            <h2>Powers</h2>
            <p>
              A power is a mathematical expression that represents repeated multiplication of the
              same number.
            </p>
            <div className="power-diagram">
              <span>2</span>
              <sup>3</sup>
              <b>=</b>
              <span>2 × 2 × 2</span>
            </div>
            <h4>Base and exponent</h4>
            <div className="fake-lines">
              <i />
              <i />
              <i className="short" />
            </div>
            <div className="tip-box">
              <strong>Remember</strong>
              <p>The exponent tells you how many times the base appears as a factor.</p>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

type Attachment = {
  id: string;
  kind: "image" | "pdf";
  name: string;
  url: string;
  fromReference?: boolean;
};
type RefPdf = { name: string; url: string };
// Demo AI replies for the lesson editor, picked by a keyword in the teacher's question.
const demoReplies = {
  example: {
    text: "Here’s a short worked example you can use:",
    html: "<h2>Worked example</h2><p><strong>Step 1:</strong> In 3⁴, the base is 3 and the exponent is 4.</p><p><strong>Step 2:</strong> Write it as repeated multiplication: 3 × 3 × 3 × 3.</p><p><strong>Step 3:</strong> Multiply: 3 × 3 = 9, 9 × 3 = 27, 27 × 3 = <strong>81</strong>. So 3⁴ = 81.</p>",
  },
  practice: {
    text: "Here are 3 practice questions:",
    html: "<h2>Practice questions</h2><ol><li>Write 5 × 5 × 5 as a power.</li><li>Find the value of 2⁵.</li><li>Which is bigger, 3² or 2³? Explain why.</li></ol>",
  },
  intro: {
    text: "Here’s a short lesson intro:",
    html: "<h2>Introduction to powers</h2><p>A power is a short way to write a number multiplied by itself. Instead of writing 2 × 2 × 2, we write 2³.</p><p>The big number is the <strong>base</strong> and the small raised number is the <strong>exponent</strong>. The exponent tells us how many times to use the base. In this lesson you’ll learn to read, write and work out powers.</p>",
  },
};
const demoReplyFor = (question: string) => {
  const q = question.toLowerCase();
  if (q.includes("example")) return demoReplies.example;
  if (q.includes("question") || q.includes("practice")) return demoReplies.practice;
  return demoReplies.intro;
};
// One AI Assistant conversation, saved per lesson.
type AIChat = { id: string; title: string; savedAt: string; messages: any[] };
// Quiz builder AI: demo chips, and generated questions / hints per Bloom's level (1–6).
const QUIZ_AI_CHIPS = ["Generate 2 questions", "Add hints", "Explain an answer"];
const QUIZ_AI_QUESTIONS = [
  ["What is the base in 5<sup>4</sup>?", "Write 3 × 3 × 3 × 3 in index form."],
  ["Explain why 2<sup>3</sup> is not the same as 2 × 3.", "Describe what a negative exponent means."],
  ["Simplify 3<sup>4</sup> × 3<sup>2</sup>.", "Evaluate 10<sup>−2</sup>."],
  ["Which is larger, 2<sup>5</sup> or 5<sup>2</sup>? Explain how you know.", "Find the mistake: 4<sup>2</sup> × 4<sup>3</sup> = 4<sup>6</sup>."],
  ["A student says (2<sup>3</sup>)<sup>2</sup> = 2<sup>5</sup>. Do you agree? Justify your answer.", "Is 0.5<sup>−1</sup> greater than 1? Justify your answer."],
  ["Write two different powers that both equal 64.", "Create an expression using two laws of indices that simplifies to 2<sup>7</sup>."],
];
const QUIZ_AI_HINTS = [
  "Find the big number and the small raised number first.",
  "Write the power out as a multiplication before you decide.",
  "Check the bases match, then use the law for the operation.",
  "Work out both sides fully, then compare them.",
  "Test the claim with the laws of indices step by step.",
  "Start from the answer and work backwards using the laws.",
];

function AIAssistant({
  mode = "content",
  expanded,
  setExpanded,
  insertContent,
  quiz,
  referencePdfs = [],
  onPdfsUploaded,
  hideHeading = false,
  chats,
  setChats,
  pastOpen = false,
  setPastOpen,
}: any) {
  // With `chats` (lesson editor) conversations are saved per lesson; otherwise the chat lives only here.
  const [input, setInput] = useState(""),
    [localMessages, setLocalMessages] = useState<any[]>([]),
    [activeChatId, setActiveChatId] = useState<string | null>(null),
    [copied, setCopied] = useState<number | null>(null),
    [attachMenu, setAttachMenu] = useState(false),
    [attachments, setAttachments] = useState<Attachment[]>([]);
  const imageRef = useRef<HTMLInputElement>(null),
    pdfRef = useRef<HTMLInputElement>(null),
    attachRef = useRef<HTMLDivElement>(null);
  const savedChats: AIChat[] | null = chats ?? null,
    activeChat = savedChats?.find((c) => c.id === activeChatId) ?? null,
    messages: any[] = savedChats ? (activeChat?.messages ?? []) : localMessages;
  // Adds messages to the open chat; the first message of a new chat creates (and names) it.
  const addMessages = (added: any[], title: string) => {
    if (!savedChats) return setLocalMessages((m) => [...m, ...added]);
    const now = new Date().toISOString();
    if (activeChat) {
      setChats((all: AIChat[]) =>
        all.map((c) =>
          c.id === activeChat.id ? { ...c, savedAt: now, messages: [...c.messages, ...added] } : c,
        ),
      );
    } else {
      const chat: AIChat = {
        id: `chat-${Date.now()}`,
        title: title.trim() || "New chat",
        savedAt: now,
        messages: added,
      };
      setChats((all: AIChat[]) => [chat, ...all]);
      setActiveChatId(chat.id);
    }
  };
  const pastChats = [...(savedChats ?? [])].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  const openChat = (id: string | null) => {
    setActiveChatId(id);
    setPastOpen?.(false);
  };
  const showTemplate = (t: { name: string; content: string }) =>
    addMessages([{ kind: "template", text: "", name: t.name, html: t.content }], t.name);
  // Quiz builder: demo replies for the selected Bloom's level (quiz.level).
  const generateQuestions = (prompt: string) => ({
    kind: "questions",
    text: `Here are two ${quiz.levelName} questions aligned to the lesson outcomes.`,
    questions: QUIZ_AI_QUESTIONS[quiz.level - 1],
    prompt,
  });
  const runQuizChip = (chip: string) => {
    const inLevel: Question[] = quiz.questions.filter((q: Question) => q.level === quiz.level),
      where = `Level ${quiz.level} · ${quiz.levelName}`;
    let reply: any;
    if (chip === "Generate 2 questions") reply = generateQuestions(chip);
    else if (!inLevel.length)
      reply = { kind: "summary", text: `${where} has no questions yet. Generate or add some first.` };
    else if (chip === "Add hints")
      reply = {
        kind: "hints",
        text: `Suggested extra hints for the ${where} questions:`,
        hints: inLevel.map((q) => ({ id: q.id, question: q.text, hint: QUIZ_AI_HINTS[quiz.level - 1] })),
      };
    else {
      const q = inLevel[0];
      reply = {
        kind: "explain",
        question: q.text,
        answer: q.options[q.correct],
        text: q.why?.[q.correct] || q.explanation,
      };
    }
    addMessages([{ kind: "user", text: chip }, reply], chip);
  };
  const copyTemplate = async (html: string, i: number) => {
    const box = document.createElement("div");
    box.innerHTML = html;
    const text = [...box.children].map((el) => (el as HTMLElement).textContent).join("\n");
    try {
      if (window.ClipboardItem && navigator.clipboard.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([text], { type: "text/plain" }),
          }),
        ]);
      } else await navigator.clipboard.writeText(text);
      setCopied(i);
      window.setTimeout(() => setCopied((c) => (c === i ? null : c)), 1500);
    } catch {
      /* clipboard blocked */
    }
  };
  useClickOutside(attachRef, attachMenu, () => setAttachMenu(false));
  // PDFs uploaded in chat are also added to the Reference panel (when one is available), so they're marked as reference items.
  const addFiles = async (files: FileList | null, kind: Attachment["kind"]) => {
    setAttachMenu(false);
    if (!files?.length) return;
    const shared = kind === "pdf" && !!onPdfsUploaded;
    // Images may be inserted into the lesson, so they are read as data URLs that survive a refresh.
    // PDFs are only previewed in this session, so a blob URL is fine.
    const items: Attachment[] = await Promise.all(
      [...files].map(async (f) => ({
        id: `${Date.now()}-${f.name}`,
        kind,
        name: f.name,
        url: kind === "image" ? await readAsDataURL(f) : URL.createObjectURL(f),
        fromReference: shared,
      })),
    );
    setAttachments((a) => [...a, ...items]);
    if (shared) onPdfsUploaded(items.map(({ name, url }) => ({ name, url })));
  };
  const toggleRef = (p: RefPdf) =>
    setAttachments((a) =>
      a.some((x) => x.fromReference && x.url === p.url)
        ? a.filter((x) => !(x.fromReference && x.url === p.url))
        : [
            ...a,
            { id: `ref-${p.url}`, kind: "pdf", name: p.name, url: p.url, fromReference: true },
          ],
    );
  const send = () => {
    if (!input.trim() && !attachments.length) return;
    const user = input,
      files = attachments,
      pdfs = files.filter((f) => f.kind === "pdf"),
      images = files.filter((f) => f.kind === "image"),
      isGen = mode === "quiz" && input.toLowerCase().includes("generate");
    const reply = isGen
      ? generateQuestions(user)
      : pdfs.length
        ? {
            kind: "summary",
            text: `I’ve read ${pdfs.map((p) => p.name).join(", ")}. It introduces the key concepts with clear definitions, works through examples step by step, and ends with practice questions you can adapt for this lesson.`,
          }
        : images.length
          ? {
              kind: "images",
              text: `I can see ${images.length === 1 ? "your image" : `${images.length} images`}. I can describe ${images.length === 1 ? "it" : "them"}, suggest a caption, or build a question around ${images.length === 1 ? "it" : "them"}.`,
              images,
            }
          : mode === "content"
            ? { kind: "answer", ...demoReplyFor(input) }
            : {
              kind: "summary",
              text: input.toLowerCase().includes("summary")
                ? "Powers express repeated multiplication. The base is multiplied by itself, and the exponent tells us how many factors to use."
                : "I can help you simplify this content, create a summary, or suggest a worked example.",
            };
    addMessages(
      [{ kind: "user", text: user, attachments: files }, reply],
      user || files[0]?.name || "",
    );
    setInput("");
    setAttachments([]);
  };
  const fileChips = (files: Attachment[], remove?: (id: string) => void) => (
    <div className="attach-chips">
      {files.map((f) => (
        <span key={f.id} className={`attach-chip ${f.kind}`}>
          {f.kind === "image" ? <img src={f.url} alt="" /> : <span className="pdf-badge">PDF</span>}
          <em title={f.name}>{f.name}</em>
          {remove && (
            <button aria-label={`Remove ${f.name}`} onClick={() => remove(f.id)}>
              <Icon name="close" size={11} />
            </button>
          )}
        </span>
      ))}
    </div>
  );
  return (
    <section className={`side-panel ai-panel ${expanded ? "ai-expanded" : ""}`}>
      {/* When hidden, the host renders these tools itself (e.g. in its tab bar); expanded view always shows them. */}
      {(!hideHeading || expanded) && (
        <div className="panel-heading">
          <div>
            <span className="tiny-icon purple">
              <Icon name="sparkle" size={16} />
            </span>
            <div>
              <small>TEACHING COPILOT</small>
              <h3>AI Assistant</h3>
            </div>
          </div>
          <div className="panel-tools">
            {mode === "content" && savedChats && (
              <button
                onClick={() => setPastOpen?.(!pastOpen)}
                title="Past chats"
                aria-label="Past chats"
                aria-pressed={pastOpen}
              >
                <Icon name="clock" />
              </button>
            )}
            <button onClick={() => setExpanded(!expanded)} title={expanded ? "Collapse" : "Expand"}>
              <Icon name={expanded ? "close" : "expand"} />
            </button>
          </div>
        </div>
      )}
      {pastOpen && savedChats ? (
        <div className="past-chats">
          <div className="past-chats-head">
            <button
              className="past-chats-back"
              onClick={() => setPastOpen?.(false)}
              aria-label="Back to current chat"
              title="Back to current chat"
            >
              <Icon name="left" size={16} />
            </button>
            <strong>Past chats</strong>
          </div>
          <div className="past-chats-list">
            <button className="past-chats-new" onClick={() => openChat(null)}>
              <Icon name="plus" size={14} /> New chat
            </button>
            {pastChats.length === 0 ? (
              <p className="past-chats-empty">No past chats yet.</p>
            ) : (
              pastChats.map((c) => (
                <button
                  key={c.id}
                  className={`past-chat ${c.id === activeChatId ? "current" : ""}`}
                  onClick={() => openChat(c.id)}
                >
                  <span title={c.title}>{c.title}</span>
                  <small>{versionWhen({ date: "", savedAt: c.savedAt })}</small>
                </button>
              ))
            )}
          </div>
        </div>
      ) : (
        <>
      <div className="ai-messages">
        {messages.length === 0 ? (
          <div className="ai-empty">
            <span>
              <Icon name="sparkle" />
            </span>
            <strong>How can I help?</strong>
            <p>
              {mode === "quiz"
                ? `Ask about this quiz, or start below. New questions go into Level ${quiz.level} · ${quiz.levelName}.`
                : "Ask anything about this lesson, or start with a template below."}
            </p>
            {mode === "quiz" && (
              <div className="template-chips">
                {QUIZ_AI_CHIPS.map((c) => (
                  <button key={c} onClick={() => runQuizChip(c)}>
                    {c}
                  </button>
                ))}
              </div>
            )}
            {mode === "content" && (
              <div className="template-chips">
                {demoData.contentTemplates.map((t) => (
                  <button key={t.name} onClick={() => showTemplate(t)}>
                    {t.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={`message ${m.kind === "user" ? "user-message" : "ai-message"}`}>
              {m.attachments?.length > 0 && fileChips(m.attachments)}
              {m.text && m.kind !== "explain" && <p>{m.text}</p>}
              {m.kind === "template" && (
                <>
                  <small className="template-label">{m.name} template</small>
                  {/* Built-in template HTML from data.ts, shown as it will appear in the lesson. */}
                  <div className="template-body" dangerouslySetInnerHTML={{ __html: m.html }} />
                  <div className="template-actions">
                    {insertContent && (
                      <button onClick={() => insertContent(m.html)}>Insert into lesson</button>
                    )}
                    <button onClick={() => copyTemplate(m.html, i)}>
                      {copied === i ? "Copied" : "Copy"}
                    </button>
                  </div>
                </>
              )}
              {m.kind === "answer" && (
                <>
                  <div className="ai-answer" dangerouslySetInnerHTML={{ __html: m.html }} />
                  {insertContent && (
                    <button onClick={() => insertContent(m.html)}>Insert into lesson</button>
                  )}
                </>
              )}
              {m.kind === "summary" && insertContent && (
                <button onClick={() => insertContent(`<h2>Summary</h2><p>${m.text}</p>`)}>
                  Insert into lesson
                </button>
              )}
              {m.kind === "images" && insertContent && (
                <button
                  onClick={() =>
                    insertContent(
                      m.images
                        .map((im: Attachment) => `<img src="${im.url}" alt="${im.name}" />`)
                        .join(""),
                    )
                  }
                >
                  Insert {m.images.length === 1 ? "image" : "images"} into lesson
                </button>
              )}
              {m.kind === "questions" && quiz && (
                <div className="suggestions">
                  {/* Older chats may not have stored questions: fall back to the selected level's set. */}
                  {(m.questions ?? QUIZ_AI_QUESTIONS[quiz.level - 1]).map((q: string) => (
                    <div key={q}>
                      <span>
                        <MathText text={q} />
                      </span>
                      <button onClick={() => quiz.addQuestion(q, quiz.level)}>
                        Add to Level {quiz.level}
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {m.kind === "hints" && quiz && (
                <>
                  <div className="suggestions">
                    {m.hints.map((h: { id: number; question: string; hint: string }) => (
                      <div key={h.id}>
                        <span>
                          <MathText text={h.question} />
                          <small className="ai-hint-line">Hint: {h.hint}</small>
                        </span>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => quiz.addHints(m.hints)}>Add as Hint 2</button>
                </>
              )}
              {m.kind === "explain" && (
                <div className="ai-answer">
                  <p>
                    <MathText text={m.question} />
                  </p>
                  <p>
                    <strong>Correct answer:</strong> <MathText text={m.answer} />
                  </p>
                  <p>
                    <MathText text={m.text} />
                  </p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
      <div className="ai-compose" ref={attachRef}>
        {attachMenu && (
          <div className="attach-menu">
            <button onClick={() => imageRef.current?.click()}>
              <span className="attach-icon">
                <Icon name="image" size={15} />
              </span>
              <div>
                <strong>Upload image</strong>
                <small>PNG, JPG or GIF</small>
              </div>
            </button>
            <button onClick={() => pdfRef.current?.click()}>
              <span className="attach-icon">
                <Icon name="upload" size={15} />
              </span>
              <div>
                <strong>Upload PDF</strong>
                <small>From your computer</small>
              </div>
            </button>
            <p className="attach-heading">FROM REFERENCE</p>
            {referencePdfs.length ? (
              referencePdfs.map((p: RefPdf) => {
                const on = attachments.some((a) => a.fromReference && a.url === p.url);
                return (
                  <button key={p.url} className={on ? "selected" : ""} onClick={() => toggleRef(p)}>
                    <span className="pdf-badge">PDF</span>
                    <div>
                      <strong title={p.name}>{p.name}</strong>
                      <small>{on ? "Attached" : "Uploaded to Reference"}</small>
                    </div>
                    {on && (
                      <span className="attach-check">
                        <Icon name="check" size={13} />
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <p className="attach-empty">
                PDFs you upload to the Reference panel will appear here.
              </p>
            )}
          </div>
        )}
        <input
          ref={imageRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files, "image");
            e.target.value = "";
          }}
        />
        <input
          ref={pdfRef}
          type="file"
          accept="application/pdf"
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files, "pdf");
            e.target.value = "";
          }}
        />
        {attachments.length > 0 &&
          fileChips(attachments, (id) => setAttachments((a) => a.filter((x) => x.id !== id)))}
        <div className="ai-input">
          <button
            title="Attach image or PDF"
            aria-label="Attach image or PDF"
            aria-expanded={attachMenu}
            className={attachMenu ? "open" : ""}
            onClick={() => setAttachMenu(!attachMenu)}
          >
            <Icon name="plus" />
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder={
              mode === "quiz" ? "Ask to generate questions…" : "Ask AI to help with this lesson…"
            }
          />
          <button className="send" disabled={!input.trim() && !attachments.length} onClick={send}>
            <Icon name="send" />
          </button>
        </div>
      </div>
        </>
      )}
    </section>
  );
}

function ConfirmationDialog({ title, text, confirmLabel, close, confirm, tone = "primary" }: any) {
  return (
    <Modal close={close} small>
      <div className="confirm-icon">
        <Icon name={tone === "warn" ? "clock" : "upload"} />
      </div>
      <h2>{title}</h2>
      <p className="confirm-text">{text}</p>
      <div className="modal-actions">
        <button className="button secondary" onClick={close}>
          Cancel
        </button>
        <button className={`button ${tone === "warn" ? "warn" : "primary"}`} onClick={confirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

const MEDIA = "img, .image-placeholder";
// Images are atomic blocks: no caret inside, so they can be grabbed and moved as a whole.
// Headings are never list items: older content where a heading was turned into a list is repaired.
const unlistHeadings = (root: HTMLElement) => {
  // <li><h1>…</h1></li>: the heading moves out of the list.
  root.querySelectorAll("li > :is(h1, h2, h3)").forEach((h) => {
    const li = h.parentElement!,
      list = li.parentElement!;
    if (li.childNodes.length !== 1) return;
    const items = [...list.children],
      at = items.indexOf(li);
    if (at === 0) list.before(h);
    else if (at === items.length - 1) list.after(h);
    else {
      const rest = list.cloneNode(false) as HTMLElement;
      rest.append(...items.slice(at + 1));
      list.after(h, rest);
    }
    li.remove();
    if (!list.children.length) list.remove();
  });
  // <h1><ul><li>…</li></ul></h1>: the heading keeps the text, the list goes.
  root.querySelectorAll(":is(h1, h2, h3) > :is(ul, ol)").forEach((list) => {
    const text = [...list.querySelectorAll("li")].map((li) => li.textContent).join(" ");
    list.replaceWith(text);
  });
};
const prepareMedia = (root: HTMLElement | null) =>
  root?.querySelectorAll<HTMLElement>(MEDIA).forEach((el) => {
    el.contentEditable = "false";
    el.draggable = false;
  });

// Pointer-based drag so teachers can move images between blocks or swap two images.
function useMovableMedia(
  editorRef: React.RefObject<HTMLDivElement | null>,
  enabled: boolean,
  onMoved: () => void,
  onSelect: (el: HTMLElement | null) => void,
) {
  const state = useRef({ enabled, onMoved, onSelect });
  state.current = { enabled, onMoved, onSelect };
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    let el: HTMLElement | null = null,
      ghost: HTMLElement | null = null,
      line: HTMLDivElement | null = null,
      swap: HTMLElement | null = null,
      before: Element | null | undefined,
      sx = 0,
      sy = 0,
      dx = 0,
      dy = 0;
    const clear = () => {
      ghost?.remove();
      line?.remove();
      swap?.classList.remove("media-swap-target");
      el?.classList.remove("media-dragging");
      document.body.classList.remove("media-drag-active");
      el = ghost = line = swap = null;
      before = undefined;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", clear);
    };
    const start = () => {
      const r = el!.getBoundingClientRect();
      dx = sx - r.left;
      dy = sy - r.top;
      ghost = el!.cloneNode(true) as HTMLElement;
      ghost.className += " media-ghost";
      Object.assign(ghost.style, { width: `${r.width}px`, height: `${r.height}px` });
      document.body.appendChild(ghost);
      line = document.createElement("div");
      line.className = "media-drop-line";
      document.body.appendChild(line);
      el!.classList.add("media-dragging");
      document.body.classList.add("media-drag-active");
      state.current.onSelect(null);
    };
    const move = (e: PointerEvent) => {
      if (!el) return;
      if (!ghost) {
        if (Math.hypot(e.clientX - sx, e.clientY - sy) < 5) return;
        start();
      }
      ghost!.style.transform = `translate(${e.clientX - dx}px, ${e.clientY - dy}px)`;
      const over = (
        document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
      )?.closest<HTMLElement>(MEDIA);
      swap?.classList.remove("media-swap-target");
      swap = over && over !== el && editor.contains(over) ? over : null;
      if (swap) {
        swap.classList.add("media-swap-target");
        line!.style.display = "none";
        return;
      }
      const blocks = [...editor.children].filter((c) => c !== el),
        er = editor.getBoundingClientRect();
      before =
        blocks.find((c) => {
          const r = c.getBoundingClientRect();
          return e.clientY < r.top + r.height / 2;
        }) ?? null;
      const ref = before ?? blocks[blocks.length - 1];
      if (!ref) return;
      const rr = ref.getBoundingClientRect(),
        y = before ? rr.top - 6 : rr.bottom + 6;
      Object.assign(line!.style, {
        display: "block",
        top: `${y - 1.5}px`,
        left: `${er.left + 34}px`,
        width: `${er.width - 68}px`,
      });
    };
    const tidy = (from: HTMLElement | null) => {
      if (!from || from === editor) return;
      if (from.classList.contains("image-row")) {
        if (!from.children.length) from.remove();
        else if (from.children.length === 1) from.replaceWith(from.children[0]);
      } else if (!from.textContent?.trim() && !from.querySelector(MEDIA)) from.remove();
    };
    const up = () => {
      const target = el,
        moved = !!ghost;
      if (target && moved) {
        const from = target.parentElement;
        if (swap) {
          const mark = document.createComment("");
          swap.replaceWith(mark);
          target.replaceWith(swap);
          mark.replaceWith(target);
        } else if (before !== undefined) {
          editor.insertBefore(target, before);
          tidy(from === editor ? null : from);
        }
        state.current.onMoved();
      }
      clear();
      if (target) state.current.onSelect(target);
    };
    const down = (e: PointerEvent) => {
      const hit = (e.target as HTMLElement).closest<HTMLElement>(MEDIA);
      if (!state.current.enabled || e.button !== 0 || !hit || !editor.contains(hit)) return;
      e.preventDefault();
      el = hit;
      sx = e.clientX;
      sy = e.clientY;
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", clear);
    };
    editor.addEventListener("pointerdown", down);
    return () => {
      editor.removeEventListener("pointerdown", down);
      clear();
    };
  }, [editorRef]);
}

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

// Floating frame over the selected image: corner handles resize it, the toolbar offers crop and reset.
function MediaTools({
  el,
  onChange,
  onClose,
  onCrop,
}: {
  el: HTMLElement;
  onChange: () => void;
  onClose: () => void;
  onCrop: (img: HTMLImageElement) => void;
}) {
  const [rect, setRect] = useState<DOMRect | null>(null),
    frameRef = useRef<HTMLDivElement>(null);
  const isImg = el instanceof HTMLImageElement;
  useEffect(() => {
    const update = () => {
      if (!el.isConnected) onClose();
      else setRect(el.getBoundingClientRect());
    };
    const outside = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!el.contains(t) && !frameRef.current?.contains(t)) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    update();
    el.classList.add("media-selected");
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    window.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", key);
    return () => {
      el.classList.remove("media-selected");
      ro.disconnect();
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", key);
    };
  }, [el]);
  const startResize = (corner: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const r = el.getBoundingClientRect(),
      sx = e.clientX,
      ratio = r.height / r.width,
      dir = corner.includes("e") ? 1 : -1;
    const parent = el.parentElement!,
      ps = getComputedStyle(parent),
      maxW = parent.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight);
    const move = (ev: PointerEvent) => {
      const w = clamp(r.width + (ev.clientX - sx) * dir, 80, maxW);
      el.style.width = `${Math.round(w)}px`;
      el.style.height = isImg ? "auto" : `${Math.round(w * ratio)}px`;
      el.style.maxWidth = "100%";
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.classList.remove("media-resizing");
      onChange();
    };
    document.body.classList.add("media-resizing");
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const reset = () => {
    el.style.width = "";
    el.style.height = "";
    el.style.maxWidth = "";
    onChange();
  };
  if (!rect) return null;
  const below = rect.top < 190;
  return (
    <div
      ref={frameRef}
      className="media-frame"
      style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
    >
      {["nw", "ne", "sw", "se"].map((c) => (
        <span key={c} className={`media-handle ${c}`} onPointerDown={startResize(c)} />
      ))}
      <div
        className={`media-toolbar ${below ? "below" : ""}`}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <span className="media-size">
          {Math.round(rect.width)} × {Math.round(rect.height)}
        </span>
        <i />
        <button
          disabled={!isImg}
          title={isImg ? "Crop image" : "Upload a real image to crop it"}
          onClick={() => isImg && onCrop(el)}
        >
          <Icon name="crop" size={15} /> Crop
        </button>
        <button disabled={!el.style.width} onClick={reset}>
          <Icon name="reset" size={15} /> Reset size
        </button>
      </div>
    </div>
  );
}

const cropRatios: [string, number | null][] = [
  ["Free", null],
  ["1:1", 1],
  ["4:3", 4 / 3],
  ["16:9", 16 / 9],
  ["3:4", 3 / 4],
];
function CropModal({
  src,
  close,
  apply,
}: {
  src: string;
  close: () => void;
  apply: (url: string) => void;
}) {
  const imgRef = useRef<HTMLImageElement>(null),
    drag = useRef<{
      mode: string;
      sx: number;
      sy: number;
      r: { x: number; y: number; w: number; h: number };
    } | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 }),
    [crop, setCrop] = useState({ x: 0, y: 0, w: 0, h: 0 }),
    [ratio, setRatio] = useState<number | null>(null);
  const fit = (r: number | null, b = box) => {
    let w = b.w * 0.8,
      h = r ? w / r : b.h * 0.8;
    if (h > b.h * 0.8) {
      h = b.h * 0.8;
      if (r) w = h * r;
    }
    setCrop({ x: (b.w - w) / 2, y: (b.h - h) / 2, w, h });
  };
  const loaded = () => {
    const im = imgRef.current!,
      s = Math.min(520 / im.naturalWidth, 360 / im.naturalHeight, 1),
      b = { w: im.naturalWidth * s, h: im.naturalHeight * s };
    setBox(b);
    fit(null, b);
  };
  const down = (mode: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    drag.current = { mode, sx: e.clientX, sy: e.clientY, r: crop };
    const move = (ev: PointerEvent) => {
      const d = drag.current!;
      let { x, y, w, h } = d.r;
      const mx = ev.clientX - d.sx,
        my = ev.clientY - d.sy,
        MIN = 30;
      if (d.mode === "move") {
        x = clamp(x + mx, 0, box.w - w);
        y = clamp(y + my, 0, box.h - h);
      } else {
        const right = d.mode.includes("e"),
          bottom = d.mode.includes("s"),
          maxW = right ? box.w - x : x + w,
          maxH = bottom ? box.h - y : y + h;
        let nw = clamp(w + (right ? mx : -mx), MIN, maxW),
          nh = ratio ? nw / ratio : clamp(h + (bottom ? my : -my), MIN, maxH);
        if (ratio && nh > maxH) {
          nh = maxH;
          nw = nh * ratio;
        }
        if (!right) x += w - nw;
        if (!bottom) y += h - nh;
        w = nw;
        h = nh;
      }
      setCrop({ x, y, w, h });
    };
    const up = () => {
      drag.current = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const done = () => {
    const im = imgRef.current!,
      k = im.naturalWidth / box.w,
      c = document.createElement("canvas");
    c.width = Math.round(crop.w * k);
    c.height = Math.round(crop.h * k);
    c.getContext("2d")!.drawImage(
      im,
      crop.x * k,
      crop.y * k,
      crop.w * k,
      crop.h * k,
      0,
      0,
      c.width,
      c.height,
    );
    apply(c.toDataURL("image/png"));
  };
  return (
    <Modal close={close}>
      <div className="modal-head">
        <div>
          <p className="eyebrow">EDIT IMAGE</p>
          <h2>Crop image</h2>
          <p>Drag the frame to reposition it, or pull a corner to resize.</p>
        </div>
        <button className="icon-button" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <div className="crop-ratios">
        {cropRatios.map(([label, r]) => (
          <button
            key={label}
            className={ratio === r ? "active" : ""}
            onClick={() => {
              setRatio(r);
              fit(r);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="crop-stage">
        <div
          className="crop-canvas"
          style={{ width: box.w || undefined, height: box.h || undefined }}
        >
          <img
            ref={imgRef}
            src={src}
            alt=""
            onLoad={loaded}
            draggable={false}
            style={{ width: box.w || undefined, height: box.h || undefined }}
          />
          {box.w > 0 && (
            <div
              className="crop-rect"
              style={{ left: crop.x, top: crop.y, width: crop.w, height: crop.h }}
              onPointerDown={down("move")}
            >
              <i className="grid-v" />
              <i className="grid-h" />
              {["nw", "ne", "sw", "se"].map((c) => (
                <span key={c} className={`crop-handle ${c}`} onPointerDown={down(c)} />
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="modal-actions">
        <span className="crop-size">
          {box.w
            ? `${Math.round(crop.w * (imgRef.current!.naturalWidth / box.w))} × ${Math.round(crop.h * (imgRef.current!.naturalWidth / box.w))} px`
            : ""}
        </span>
        <button className="button secondary" onClick={close}>
          Cancel
        </button>
        <button className="button primary" disabled={!box.w} onClick={done}>
          <Icon name="crop" size={15} /> Apply crop
        </button>
      </div>
    </Modal>
  );
}

// Lesson editor side panel resizing
const PANEL_WIDTH_KEY = "studygo-editor-panel-width",
  PANEL_MIN = 320,
  EDITOR_MIN = 560,
  PANEL_GAP = 17;
// The tabbed AI Assistant / Reference side panel with its drag-to-resize divider.
// Used by the lesson editor and the quiz builder; `assistant` props are passed on to AIAssistant.
function SidePanel({
  columnsRef,
  onResizing,
  assistant,
  children,
}: {
  columnsRef: React.RefObject<HTMLDivElement | null>;
  onResizing: (resizing: boolean) => void;
  assistant: Record<string, any>;
  children?: React.ReactNode;
}) {
  const fileRef = useRef<HTMLInputElement>(null),
    sidebarRef = useRef<HTMLElement>(null);
  const [pdf, setPdf] = useState({ name: "", url: "" }),
    [refPdfs, setRefPdfs] = useState<RefPdf[]>([]),
    // Side panel width set with the drag handle; null = default width from CSS.
    [panelWidth, setPanelWidth] = useState<number | null>(() => {
      try {
        const saved = Number(window.localStorage.getItem(PANEL_WIDTH_KEY));
        return saved >= PANEL_MIN ? saved : null;
      } catch {
        return null;
      }
    }),
    [sideTab, setSideTab] = useState<"ai" | "ref">("ai"),
    [pastChatsOpen, setPastChatsOpen] = useState(false);
  // Side panel: at least 320px and at most 65% of the page; the editor keeps at least 560px.
  const clampPanel = (w: number) => {
    const total = columnsRef.current?.clientWidth ?? window.innerWidth;
    const max = Math.max(PANEL_MIN, Math.min(total * 0.65, total - EDITOR_MIN - PANEL_GAP));
    return Math.round(Math.min(max, Math.max(PANEL_MIN, w)));
  };
  const savePanelWidth = (w: number | null) => {
    try {
      if (w === null) window.localStorage.removeItem(PANEL_WIDTH_KEY);
      else window.localStorage.setItem(PANEL_WIDTH_KEY, String(w));
    } catch {
      /* storage unavailable */
    }
  };
  // Pointer capture keeps the drag going (and ends it) even if the pointer leaves the window.
  const startPanelResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !sidebarRef.current) return;
    e.preventDefault();
    const handle = e.currentTarget,
      startX = e.clientX,
      startWidth = sidebarRef.current.getBoundingClientRect().width;
    let latest = startWidth;
    handle.setPointerCapture(e.pointerId);
    onResizing(true);
    document.body.classList.add("panel-resizing");
    const move = (ev: PointerEvent) => {
      // Dragging left widens the panel; dragging right narrows it.
      latest = clampPanel(startWidth + (startX - ev.clientX));
      setPanelWidth(latest);
    };
    const end = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
      handle.removeEventListener("lostpointercapture", end);
      document.body.classList.remove("panel-resizing");
      onResizing(false);
      savePanelWidth(Math.round(latest));
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
    handle.addEventListener("lostpointercapture", end);
  };
  const resizePanelWithKeys = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const current = sidebarRef.current?.getBoundingClientRect().width ?? PANEL_MIN;
    const next = clampPanel(current + (e.key === "ArrowLeft" ? 20 : -20));
    setPanelWidth(next);
    savePanelWidth(next);
  };
  return (
    <>
      <div
        className="panel-resizer"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize side panel"
        title="Drag to resize"
        tabIndex={0}
        onPointerDown={startPanelResize}
        onKeyDown={resizePanelWithKeys}
        onDoubleClick={() => {
          setPanelWidth(null);
          savePanelWidth(null);
        }}
      >
        <span aria-hidden="true" />
      </div>
      <aside
        className="editor-sidebar"
        ref={sidebarRef}
        style={panelWidth ? { width: panelWidth } : undefined}
      >
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              const item = { name: f.name, url: URL.createObjectURL(f) };
              setPdf(item);
              setRefPdfs((list) => [...list, item]);
              setSideTab("ref");
            }
            e.target.value = "";
          }}
        />
        <div className="side-tabs-panel">
          <div className="side-tabs-bar">
            <div className="ref-tabs" role="tablist" aria-label="Side panel">
              <button
                role="tab"
                id="side-tab-ai"
                aria-controls="side-pane-ai"
                aria-selected={sideTab === "ai"}
                className={sideTab === "ai" ? "active" : ""}
                onClick={() => setSideTab("ai")}
              >
                <Icon name="sparkle" size={14} /> AI Assistant
              </button>
              <button
                role="tab"
                id="side-tab-ref"
                aria-controls="side-pane-ref"
                aria-selected={sideTab === "ref"}
                className={sideTab === "ref" ? "active" : ""}
                onClick={() => setSideTab("ref")}
              >
                <Icon name="book" size={14} /> Reference
              </button>
            </div>
            <div className="panel-tools">
              <button
                onClick={() => {
                  // Past chats belong to the AI Assistant, so open that tab first.
                  setSideTab("ai");
                  setPastChatsOpen(sideTab === "ai" ? !pastChatsOpen : true);
                }}
                title="Past chats"
                aria-label="Past chats"
                aria-pressed={sideTab === "ai" && pastChatsOpen}
              >
                <Icon name="clock" />
              </button>
            </div>
          </div>
          {/* Both panes stay mounted so chat history and the open PDF survive tab switches. */}
          <div
            className="side-tab-pane"
            id="side-pane-ai"
            role="tabpanel"
            aria-labelledby="side-tab-ai"
            hidden={sideTab !== "ai"}
          >
            <AIAssistant
              {...assistant}
              expanded={false}
              setExpanded={() => {}}
              referencePdfs={refPdfs}
              onPdfsUploaded={(items: RefPdf[]) => {
                setRefPdfs((list) => [...list, ...items]);
                setSideTab("ref");
              }}
              hideHeading
              pastOpen={pastChatsOpen}
              setPastOpen={setPastChatsOpen}
            />
          </div>
          <div
            className="side-tab-pane"
            id="side-pane-ref"
            role="tabpanel"
            aria-labelledby="side-tab-ref"
            hidden={sideTab !== "ref"}
          >
            <TextBookPanel
              pdfs={refPdfs}
              active={pdf.url ? pdf : null}
              choose={setPdf}
              onUpload={() => fileRef.current?.click()}
              hideHeading
            />
          </div>
        </div>
        {children}
      </aside>
    </>
  );
}

function EditorPage({
  subject,
  lesson,
  subparts,
  setSubparts,
  subpartId,
  goSubparts,
  goDashboard,
  toast,
  chats,
  setChats,
}: any) {
  const subpart = subparts.find((s: any) => s.id === subpartId),
    latest = subpart.versions[0];
  const editorRef = useRef<HTMLDivElement>(null),
    imageRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(subpart.title),
    [content, setContent] = useState(latest.content),
    [viewVersion, setViewVersion] = useState(latest.number),
    [history, setHistory] = useState(false),
    historyRef = useRef<HTMLDivElement>(null),
    [dirty, setDirty] = useState(false),
    [pendingLeave, setPendingLeave] = useState(false),
    [publish, setPublish] = useState(false),
    [resizingPanel, setResizingPanel] = useState(false);
  const columnsRef = useRef<HTMLDivElement>(null);
  useClickOutside(historyRef, history, () => setHistory(false));
  // The "Subpart N – " prefix stays in the saved title but isn't shown in the editable field.
  const titlePrefix = title.match(/^Subpart \d+ – /)?.[0] ?? "";
  // The newest published version is the one students see.
  const livePublished = subpart.versions.findIndex((v: any) => v.status === "Published");
  const viewed = subpart.versions.find((v: any) => v.number === viewVersion),
    readOnly = viewVersion !== latest.number;
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = viewed.content;
      unlistHeadings(editorRef.current);
      prepareMedia(editorRef.current);
    }
  }, [viewVersion]);
  const [media, setMedia] = useState<HTMLElement | null>(null),
    [cropping, setCropping] = useState<HTMLImageElement | null>(null);
  useMovableMedia(editorRef, !readOnly, () => setDirty(true), setMedia);
  useEffect(() => {
    if (readOnly) setMedia(null);
  }, [readOnly]);
  const updateSubpart = (status: Status, forcedContent?: string) => {
    const html = forcedContent ?? editorRef.current?.innerHTML ?? content;
    const newVersion = {
      number: subpart.versions[0].number + 1,
      status,
      date: "Today",
      savedAt: new Date().toISOString(),
      content: html,
    };
    setSubparts((all: any[]) =>
      all.map((s) =>
        s.id === subpartId ? { ...s, title, status, versions: [newVersion, ...s.versions] } : s,
      ),
    );
    setContent(html);
    setViewVersion(newVersion.number);
    setDirty(false);
    return newVersion;
  };
  const saveDraft = () => {
    updateSubpart("Draft");
    toast("Draft saved");
  };
  const attemptBack = () => (dirty ? setPendingLeave(true) : goSubparts());
  // Last cursor position inside the editor, kept while the teacher works in the side panel.
  const caretRef = useRef<Range | null>(null);
  useEffect(() => {
    const track = () => {
      const sel = window.getSelection();
      if (sel?.rangeCount && editorRef.current?.contains(sel.getRangeAt(0).endContainer))
        caretRef.current = sel.getRangeAt(0).cloneRange();
    };
    document.addEventListener("selectionchange", track);
    return () => document.removeEventListener("selectionchange", track);
  }, []);
  // Inserts after the whole block (paragraph, heading, list…) holding the cursor, so nothing is split.
  // With no cursor in the editor, the content goes at the end of the lesson.
  const insert = (html: string) => {
    setViewVersion(latest.number);
    setTimeout(() => {
      const editor = editorRef.current;
      if (!editor) return;
      const tpl = document.createElement("template");
      tpl.innerHTML = html;
      const added = [...tpl.content.childNodes];
      if (!added.length) return;
      // A new lesson's "Start writing…" placeholder is replaced instead of kept.
      const placeholder = [...editor.children].find((el) =>
        /^Start writing your lesson content here(…|\.\.\.)$/.test(el.textContent?.trim() ?? ""),
      );
      const range = caretRef.current;
      let block: Node | null = null;
      if (placeholder) block = placeholder;
      else if (range && editor.contains(range.endContainer)) {
        block =
          range.endContainer === editor
            ? (editor.childNodes[Math.max(0, range.endOffset - 1)] ?? null)
            : range.endContainer;
        while (block && block.parentNode !== editor) block = block.parentNode;
      }
      editor.insertBefore(tpl.content, block ? block.nextSibling : null);
      placeholder?.remove();
      // Put the cursor after the new content so the next insert follows it.
      const after = document.createRange();
      after.setStartAfter(added[added.length - 1]);
      after.collapse(true);
      caretRef.current = after;
      const first = added.find((n) => n instanceof HTMLElement) as HTMLElement | undefined;
      first?.scrollIntoView({ block: "nearest" });
      prepareMedia(editor);
      setDirty(true);
    }, 0);
  };
  const restore = (v: any = viewed) => {
    setContent(v.content);
    setViewVersion(latest.number);
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.innerHTML = v.content;
        prepareMedia(editorRef.current);
      }
      setDirty(true);
    }, 0);
    toast("Older version restored for editing");
  };
  return (
    <>
      <InnerHeader
        subject={subject.fullName}
        lesson={lesson.title}
        onBack={attemptBack}
        goDashboard={goDashboard}
        goSubject={attemptBack}
        actions={
          <div className="version-picker" ref={historyRef}>
            <button
              className="view-button"
              aria-haspopup="menu"
              aria-expanded={history}
              onClick={() => setHistory(!history)}
            >
              <Icon name="clock" size={14} /> History
            </button>
            {history && (
              <div className="dropdown history-menu">
                <strong>History</strong>
                {subpart.versions.map((v: any, i: number) => {
                  const live = i === livePublished,
                    label = live
                      ? "Students see this"
                      : i === 0 && v.status !== "Published"
                        ? "Current draft"
                        : v.status;
                  return (
                    <div
                      key={v.number}
                      className={`history-row ${v.number === viewVersion ? "viewing" : ""}`}
                    >
                      <button
                        className="history-view"
                        onClick={() => {
                          setViewVersion(v.number);
                          setHistory(false);
                        }}
                      >
                        <span>
                          {live && <i className="live-dot" aria-hidden="true" />}
                          {label}
                        </span>
                        <small>
                          <StatusBadge status={v.status} /> {versionWhen(v)}
                        </small>
                      </button>
                      {i > 0 && (
                        <button
                          className="history-restore"
                          onClick={() => {
                            restore(v);
                            setHistory(false);
                          }}
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        }
      >
        <label className="crumb-title" title="Rename this subpart">
          <input
            aria-label="Subpart title"
            value={title.slice(titlePrefix.length)}
            disabled={readOnly}
            size={Math.max(8, title.length - titlePrefix.length)}
            onChange={(e) => {
              setTitle(titlePrefix + e.target.value);
              setDirty(true);
            }}
          />
          {!readOnly && <span aria-hidden="true">✎</span>}
        </label>
      </InnerHeader>
      <main className="editor-page">
        <div ref={columnsRef} className={`editor-columns ${resizingPanel ? "is-resizing" : ""}`}>
          <div className="editor-main">
            <section className="editor-card">
              {readOnly && (
                <div className="readonly-bar">
                  <span>
                    <Icon name="clock" size={15} /> Viewing the {versionWhen(viewed)} version ·
                    read-only
                  </span>
                  <div>
                    <button
                      className="button secondary"
                      onClick={() => setViewVersion(latest.number)}
                    >
                      Back to latest
                    </button>
                    <button className="button primary" onClick={() => restore()}>
                      Restore this version
                    </button>
                  </div>
                </div>
              )}
              <Toolbar
                editorRef={editorRef}
                readOnly={readOnly}
                insertImage={() => imageRef.current?.click()}
              />
              <input
                ref={imageRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f)
                    readAsDataURL(f).then((url) =>
                      insert(`<img src="${url}" alt="Uploaded lesson content" />`),
                    );
                }}
              />
              <div
                ref={editorRef}
                className={`content-editor ${readOnly ? "is-readonly" : ""}`}
                contentEditable={!readOnly}
                suppressContentEditableWarning
                onInput={() => setDirty(true)}
              />
              {readOnly ? (
                <div className="editor-actions readonly-note">
                  <span>
                    <Icon name="clock" size={15} /> Older version · Restore it to make changes
                  </span>
                </div>
              ) : (
                <div className="editor-actions">
                  <div>
                    <StatusBadge status={dirty ? "Edited – unpublished changes" : latest.status} />
                    <span>{dirty ? "Changes not saved yet" : "All changes saved"}</span>
                  </div>
                  <div>
                    <button className="button secondary" onClick={saveDraft}>
                      Save as a Draft
                    </button>
                    <button className="button primary" onClick={() => setPublish(true)}>
                      Publish to Students
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
          <SidePanel
            columnsRef={columnsRef}
            onResizing={setResizingPanel}
            assistant={{ insertContent: insert, chats, setChats }}
          />
        </div>
      </main>
      {media && !readOnly && (
        <MediaTools
          el={media}
          onChange={() => setDirty(true)}
          onClose={() => setMedia(null)}
          onCrop={(img) => setCropping(img)}
        />
      )}
      {cropping && (
        <CropModal
          src={cropping.src}
          close={() => setCropping(null)}
          apply={(url) => {
            cropping.src = url;
            setCropping(null);
            setDirty(true);
          }}
        />
      )}
      {publish && (
        <ConfirmationDialog
          title="Publish this version?"
          text={`Publish this version to all students following ${subject.fullName}?`}
          confirmLabel="Publish"
          close={() => setPublish(false)}
          confirm={() => {
            updateSubpart("Published");
            setPublish(false);
            toast("Published to students");
          }}
        />
      )}
      {pendingLeave && (
        <Modal close={() => setPendingLeave(false)} small>
          <div className="confirm-icon warn-icon">
            <Icon name="clock" />
          </div>
          <h2>You have unsaved changes</h2>
          <p className="confirm-text">
            Save your work as a draft before leaving, or discard your latest changes.
          </p>
          <div className="modal-actions split">
            <button className="button danger-text" onClick={goSubparts}>
              Discard
            </button>
            <button
              className="button primary"
              onClick={() => {
                saveDraft();
                goSubparts();
              }}
            >
              Save as Draft
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

function Modal({ children, close, small = false }: any) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className={`modal ${small ? "modal-small" : ""}`}>{children}</div>
    </div>
  );
}

function QuestionCard({ question, number, update, remove, duplicate }: any) {
  const [menu, setMenu] = useState(false),
    menuRef = useRef<HTMLDivElement>(null),
    [editing, setEditing] = useState(false),
    [preview, setPreview] = useState(false),
    [results, setResults] = useState(false),
    [form, setForm] = useState(question);
  useClickOutside(menuRef, menu, () => setMenu(false));
  if (editing)
    return (
      <article className="question-card edit-question">
        <div className="question-main">
          <div className="card-label">EDIT QUESTION {number}</div>
          <label>
            Question text
            <textarea
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value })}
            />
          </label>
          <div className="option-edit">
            {form.options.map((o: string, i: number) => (
              <div key={i} className="option-edit-row">
                <label>
                  <input
                    type="radio"
                    checked={form.correct === i}
                    onChange={() => setForm({ ...form, correct: i })}
                  />
                  <span>{String.fromCharCode(65 + i)}</span>
                  <input
                    value={o}
                    onChange={(e) => {
                      const options = [...form.options];
                      options[i] = e.target.value;
                      setForm({ ...form, options });
                    }}
                  />
                </label>
                {/* Shown to students after they answer: why this option is right or wrong. */}
                <input
                  className="option-why"
                  aria-label={`Why option ${String.fromCharCode(65 + i)} is ${form.correct === i ? "correct" : "wrong"}`}
                  placeholder={form.correct === i ? "Why this is correct…" : "Why this is wrong…"}
                  value={form.why?.[i] ?? ""}
                  onChange={(e) => {
                    const why = form.options.map((_: string, k: number) => form.why?.[k] ?? "");
                    why[i] = e.target.value;
                    setForm({ ...form, why });
                  }}
                />
              </div>
            ))}
          </div>
          <div className="edit-grid">
            <label>
              Hint 1
              <input
                value={form.hint}
                onChange={(e) => setForm({ ...form, hint: e.target.value })}
              />
            </label>
            <label>
              Hint 2
              <input
                value={form.hint2 ?? ""}
                placeholder="A second, stronger hint"
                onChange={(e) => setForm({ ...form, hint2: e.target.value })}
              />
            </label>
            <label>
              Bloom's level
              {/* `bloom` and `level` stay in step: level is the Bloom number (1–6). */}
              <span className={`bloom-select bloom-${form.level}`}>
                <i aria-hidden="true" />
                <select
                  value={form.level}
                  onChange={(e) => {
                    const level = Number(e.target.value);
                    setForm({ ...form, level, bloom: BLOOM_LEVELS[level - 1] });
                  }}
                >
                  {BLOOM_LEVELS.map((x, i) => (
                    <option value={i + 1} key={x}>
                      Level {i + 1} – {x}
                    </option>
                  ))}
                </select>
              </span>
            </label>
          </div>
          <label>
            Explanation
            <textarea
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
            />
          </label>
          <div className="inline-actions">
            <button className="button secondary" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button
              className="button primary"
              onClick={() => {
                update(form);
                setEditing(false);
              }}
            >
              Save changes
            </button>
          </div>
        </div>
      </article>
    );
  return (
    <>
      <article className="question-card">
        <div className="question-main">
          <div className="question-head">
            <span className="card-label">QUESTION {number}</span>
            <div ref={menuRef}>
              <button className="view-button" onClick={() => setMenu(!menu)}>
                View <Icon name="chevron" size={15} />
              </button>
              {menu && (
                <div className="dropdown question-menu">
                  {[
                    ["Edit", () => setEditing(true)],
                    ["Preview as student", () => setPreview(true)],
                    ["View results", () => setResults(true)],
                    ["Duplicate", duplicate],
                    ["Delete", remove],
                  ].map(([label, fn]: any) => (
                    <button
                      key={label}
                      onClick={() => {
                        fn();
                        setMenu(false);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <h3>
            <MathText text={question.text} />
          </h3>
          <div className="options">
            {question.options.map((o: string, i: number) => (
              <div key={o} className={i === question.correct ? "correct" : ""}>
                <span>{String.fromCharCode(65 + i)}</span>
                <p>
                  <MathText text={o} />
                </p>
                {i === question.correct && (
                  <b>
                    <Icon name="check" size={14} /> Correct
                  </b>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="attempted">
          <span>
            <Icon name="users" />
          </span>
          <strong>{question.attempted}</strong>
          <small>
            students
            <br />
            attempted
          </small>
        </div>
      </article>
      {preview && (
        <Modal close={() => setPreview(false)}>
          <div className="modal-head">
            <div>
              <p className="eyebrow">STUDENT PREVIEW</p>
              <h2>Question {number}</h2>
            </div>
            <button className="icon-button" onClick={() => setPreview(false)}>
              <Icon name="close" />
            </button>
          </div>
          <div className="student-preview">
            <h3>
              <MathText text={question.text} />
            </h3>
            {question.options.map((o: string, i: number) => (
              <label key={o}>
                <input type="radio" name="preview" />
                <span>{String.fromCharCode(65 + i)}</span>
                <MathText text={o} />
              </label>
            ))}
          </div>
          <div className="modal-actions">
            <button className="button primary" onClick={() => setPreview(false)}>
              Done
            </button>
          </div>
        </Modal>
      )}
      {results && (
        <Modal close={() => setResults(false)}>
          <div className="modal-head">
            <div>
              <p className="eyebrow">QUESTION RESULTS</p>
              <h2>Class answer breakdown</h2>
            </div>
            <button className="icon-button" onClick={() => setResults(false)}>
              <Icon name="close" />
            </button>
          </div>
          <div className="result-summary">
            <strong>
              {Math.round((question.counts[question.correct] / question.attempted) * 100)}%
            </strong>
            <span>answered correctly</span>
          </div>
          <div className="result-bars">
            {question.options.map((o: string, i: number) => (
              <div key={o}>
                <div>
                  <span>
                    {String.fromCharCode(65 + i)}. <MathText text={o} />
                  </span>
                  <strong>{question.counts[i]} students</strong>
                </div>
                <i>
                  <b style={{ width: `${(question.counts[i] / question.attempted) * 100}%` }} />
                </i>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}

function QuizBuilder({
  subject,
  lesson,
  quiz,
  setQuiz,
  goBack,
  goDashboard,
  toast,
  chats,
  setChats,
}: {
  subject: (typeof demoData.subjects)[number];
  lesson: Lesson;
  quiz: Quiz;
  setQuiz: (update: (q: Quiz) => Quiz) => void;
  goBack: () => void;
  goDashboard: () => void;
  toast: (message: string) => void;
  chats: AIChat[];
  setChats: (update: (list: AIChat[]) => AIChat[]) => void;
}) {
  // The quiz lives in App (quizzesByLesson) so students see what the teacher publishes.
  const { questions, status } = quiz;
  const setQuestions = (update: (list: Question[]) => Question[]) =>
    setQuiz((q) => withStatus({ ...q, questions: update(q.questions) }));
  const withStatus = (q: Quiz): Quiz => ({ ...q, status: quizStatus(q) });
  const [publish, setPublish] = useState(false),
    // The Bloom's level section the AI Assistant adds questions to.
    [selectedLevel, setSelectedLevel] = useState(1),
    [resizingPanel, setResizingPanel] = useState(false);
  const columnsRef = useRef<HTMLDivElement>(null);
  const addQuestion = (text: string, level: number) =>
    setQuestions((q) => [
      ...q,
      {
        id: Date.now(),
        level,
        text,
        bloom: BLOOM_LEVELS[level - 1],
        options: ["Option A", "Option B", "Option C"],
        correct: 0,
        why: ["", "", ""],
        hint: "Think about the definition of powers.",
        hint2: "",
        explanation: "Review the worked examples.",
        attempted: 0,
        counts: [0, 0, 0],
      },
    ]);
  const addHints = (hints: { id: number; hint: string }[]) => {
    setQuestions((all) =>
      all.map((q) => {
        const h = hints.find((x) => x.id === q.id);
        return h ? { ...q, hint2: h.hint } : q;
      }),
    );
    toast("Hints added");
  };
  return (
    <>
      <InnerHeader
        subject={subject.fullName}
        lesson={`${lesson.title} – Quiz`}
        onBack={goBack}
        goDashboard={goDashboard}
        goSubject={goBack}
      />
      <main className="quiz-page">
        <div className="section-title quiz-title">
          <h1>{lesson.title} Quiz</h1>
        </div>
        <div
          ref={columnsRef}
          className={`quiz-columns editor-columns ${resizingPanel ? "is-resizing" : ""}`}
        >
          <section className="editor-main">
            {demoData.bloomLevels.map((name, idx) => {
              const level = idx + 1,
                qs = questions.filter((q) => q.level === level);
              return (
                <div
                  className={`bloom-group ${selectedLevel === level ? "selected" : ""}`}
                  key={name}
                  onClick={() => setSelectedLevel(level)}
                >
                  <div className="bloom-heading">
                    <span className={`bloom-num bloom-${level}`}>{level}</span>
                    <div>
                      <small>BLOOM LEVEL {level}</small>
                      <h2>{name}</h2>
                    </div>
                    {selectedLevel === level && <b className="ai-target">AI adds here</b>}
                    <em>
                      {qs.length} {qs.length === 1 ? "question" : "questions"}
                    </em>
                  </div>
                  {qs.map((q, i) => (
                    <QuestionCard
                      key={q.id}
                      question={q}
                      number={questions.indexOf(q) + 1}
                      update={(next: Question) =>
                        setQuestions((all) => all.map((x) => (x.id === q.id ? next : x)))
                      }
                      remove={() => setQuestions((all) => all.filter((x) => x.id !== q.id))}
                      duplicate={() => setQuestions((all) => [...all, { ...q, id: Date.now() }])}
                    />
                  ))}
                  <button
                    className="add-question"
                    onClick={() => addQuestion("Type your new question here…", level)}
                  >
                    <Icon name="plus" /> Add question
                  </button>
                </div>
              );
            })}
            {/* Bottom bar: as wide as the questions column, so it never goes under the AI panel. */}
            <div className="sticky-actions">
              <div>
                <StatusBadge status={status} />
                <span>{questions.length} questions ready</span>
                {quiz.published && status !== "Published" && (
                  <small className="quiz-note">Students see the last published version</small>
                )}
              </div>
              <div>
                <button
                  className="button secondary"
                  onClick={() => {
                    // Only the working copy is saved; students keep the published copy.
                    setQuiz(withStatus);
                    toast("Quiz draft saved");
                  }}
                >
                  Save as a Draft
                </button>
                <button className="button primary" onClick={() => setPublish(true)}>
                  Publish to Students
                </button>
              </div>
            </div>
          </section>
          <SidePanel
            columnsRef={columnsRef}
            onResizing={setResizingPanel}
            assistant={{
              mode: "quiz",
              chats,
              setChats,
              quiz: {
                level: selectedLevel,
                levelName: demoData.bloomLevels[selectedLevel - 1],
                questions,
                addQuestion: (text: string, level: number) => {
                  addQuestion(text, level);
                  toast(`Question added to Level ${level}`);
                },
                addHints,
              },
            }}
          />
        </div>
      </main>
      {publish && (
        <ConfirmationDialog
          title="Publish this quiz?"
          text={`Publish this quiz to all students following ${subject.fullName}?`}
          confirmLabel="Publish"
          close={() => setPublish(false)}
          confirm={() => {
            setQuiz((q) => ({ ...q, published: q.questions, status: "Published" }));
            setPublish(false);
            toast("Published to students");
          }}
        />
      )}
    </>
  );
}

type DemoStudent = (typeof demoData.students)[number];
type QuestionResult = {
  question: Question;
  number: number;
  answered: boolean;
  // Skipped in the quiz: not answered and not correct (hints used before skipping still count).
  skipped: boolean;
  correct: boolean;
  chosen: number | null;
  hints: number;
  seconds: number;
};
type StudentDetail = {
  results: QuestionResult[];
  score: number;
  answered: number;
  // Numbers of the questions the student skipped.
  skipped: number[];
  partsRead: number;
  readingMin: number;
  quizMin: number;
  hints: number;
};

// Deterministic pseudo-random numbers (mulberry32), so each student's demo data is the same every time.
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// A student's score in this quiz: the demo score, never more than the quiz has questions.
const studentScore = (s: DemoStudent, total: number) => Math.min(s.score, total);
// Seed from text (FNV-1a), so "student + lesson" always gives the same numbers.
const hashSeed = (text: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};
const ACTIVE_RECENT = ["Today", "Today", "Yesterday", "22 Nov", "21 Nov", "20 Nov"];
const ACTIVE_OLDER = ["Yesterday", "21 Nov", "19 Nov", "17 Nov", "14 Nov", "11 Nov", "8 Nov"];
// One lesson's demo rows: each student keeps a steady ability across lessons, and later lessons
// (higher topic number) have fewer finished students, lower completion and slightly lower scores.
function lessonStudents(lesson: Lesson, total: number): DemoStudent[] {
  const step = Math.max(0, lesson.topic - 1);
  return demoData.students.map((base) => {
    const ability = 0.3 + seeded(base.id * 31 + 5)() * 0.65;
    const rand = seeded(hashSeed(`${base.id}:${lesson.id}`));
    const reach = ability + (rand() - 0.5) * 0.55 + 0.3 - step * 0.14;
    const status = reach < 0.18 ? "Not started" : reach > 0.88 ? "Completed" : "In progress";
    const completion =
      status === "Completed" ? 100 : status === "Not started" ? 0 : Math.round(12 + ((reach - 0.18) / 0.7) * 80);
    const accuracy = Math.min(1, Math.max(0.25, 0.4 + ability * 0.55 + (rand() - 0.5) * 0.3 - step * 0.04));
    const reached = status === "Completed" ? total : Math.round((completion / 100) * total);
    const score = status === "Not started" ? 0 : Math.min(reached, Math.round(accuracy * reached));
    const r = rand();
    const when =
      status === "Not started"
        ? "—"
        : status === "Completed"
          ? ACTIVE_OLDER[Math.min(ACTIVE_OLDER.length - 1, Math.floor(r * 3) + Math.max(0, 3 - step))]
          : ACTIVE_RECENT[Math.floor(r * ACTIVE_RECENT.length)];
    const lastActive =
      when === "Today" ? `Today, ${String(8 + Math.floor(rand() * 8)).padStart(2, "0")}:${String(Math.floor(rand() * 60)).padStart(2, "0")}` : when;
    return { ...base, status, completion, score, lastActive } as DemoStudent;
  });
}

// Demo answers for one student, built from their table row (status, completion, score) and the quiz itself:
// questions are answered in order, easier Bloom's levels are more likely right, and wrong answers pick the
// option most of the class chose wrongly. Hints and times follow how hard each question was for them.
function buildStudentDetail(s: DemoStudent, questions: Question[], partCount: number, lessonId = ""): StudentDetail {
  const total = questions.length,
    started = s.status !== "Not started";
  const answeredCount = !started
    ? 0
    : s.status === "Completed"
      ? total
      : Math.min(total, Math.max(studentScore(s, total), Math.round((s.completion / 100) * total)));
  const score = Math.min(studentScore(s, total), answeredCount);
  const partsRead = !started
    ? 0
    : s.status === "Completed"
      ? partCount
      : Math.max(1, Math.min(partCount - 1, Math.round((s.completion / 100) * partCount)));
  const rand = seeded(hashSeed(`${s.id}:${lessonId}:answers`));
  // Skips (0–3), mostly on higher Bloom's levels. Questions are reached in order, so skipped questions sit
  // among the reached ones: for a student still in progress they are extra (the answered count and score stay
  // as in the table); a student who completed the quiz can only have skipped questions they didn't get right.
  const skipRand = seeded(hashSeed(`${s.id}:${lessonId}:skips`));
  const skipCount = !started
    ? 0
    : Math.min(
        [0, 1, 2, 2, 3, 1][Math.floor(skipRand() * 6)],
        // Still in progress: at most about one skip per three questions answered so far.
        s.status === "Completed" ? total - score : Math.min(total - answeredCount, Math.ceil(answeredCount / 3)),
      );
  const reached = Math.min(total, answeredCount + (s.status === "Completed" ? 0 : skipCount));
  const skipSet = new Set(
    questions
      .slice(0, reached)
      .map((q, i) => [q.level + skipRand() * 2.5, i] as const)
      .sort((a, b) => b[0] - a[0])
      .slice(0, skipCount)
      .map(([, i]) => i),
  );
  // Rank answered questions from "easiest for this student" to hardest; the first `score` are correct.
  const difficulty = questions.map((q, i) => (i < reached && !skipSet.has(i) ? q.level + rand() * 3 : Infinity));
  const order = difficulty
    .map((d, i) => [d, i] as const)
    .filter(([d]) => d !== Infinity)
    .sort((a, b) => a[0] - b[0])
    .map(([, i]) => i);
  const correctSet = new Set(order.slice(0, score));
  let hints = 0;
  const results = questions.map((q, i): QuestionResult => {
    const r = rand();
    if (i >= reached)
      return { question: q, number: i + 1, answered: false, skipped: false, correct: false, chosen: null, hints: 0, seconds: 0 };
    if (skipSet.has(i)) {
      const used = Math.min(q.hint2 ? 2 : q.hint ? 1 : 0, r < 0.4 ? 0 : 1);
      hints += used;
      return {
        question: q,
        number: i + 1,
        answered: false,
        skipped: true,
        correct: false,
        chosen: null,
        hints: used,
        seconds: Math.round(25 + q.level * 6 + used * 20 + rand() * 30),
      };
    }
    const correct = correctSet.has(i),
      maxHints = q.hint2 ? 2 : q.hint ? 1 : 0;
    const used = Math.min(
      maxHints,
      correct ? (r < 0.55 + 0.4 * (1 - q.level / 6) ? 0 : r < 0.9 ? 1 : 2) : r < 0.2 ? 0 : r < 0.55 ? 1 : 2,
    );
    hints += used;
    // Wrong answer: the wrong option the class picked most (ties broken by this student's seed).
    const wrong = q.options
      .map((_, o) => o)
      .filter((o) => o !== q.correct)
      .sort((a, b) => (q.counts[b] ?? 0) - (q.counts[a] ?? 0) || (rand() < 0.5 ? -1 : 1));
    return {
      question: q,
      number: i + 1,
      answered: true,
      skipped: false,
      correct,
      chosen: correct ? q.correct : (wrong[0] ?? null),
      hints: used,
      seconds: Math.round(18 + q.level * 9 + used * 22 + rand() * 40 + (correct ? 0 : 15)),
    };
  });
  const quizSeconds = results.reduce((n, x) => n + x.seconds, 0);
  return {
    results,
    score,
    answered: reached - skipSet.size,
    skipped: results.filter((x) => x.skipped).map((x) => x.number),
    partsRead,
    readingMin: partsRead ? Math.round(partsRead * (4 + rand() * 3)) : 0,
    quizMin: Math.round(quizSeconds / 60),
    hints,
  };
}

const plainText = (html: string) => {
  const sup: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "−": "⁻", "-": "⁻", "+": "⁺", n: "ⁿ", m: "ᵐ" };
  return html
    .replace(/<sup>(.*?)<\/sup>/g, (_, x: string) => [...x].map((c) => sup[c] ?? c).join(""))
    .replace(/<[^>]+>/g, "");
};
const shortText = (html: string, max = 48) => {
  const t = plainText(html);
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};
const listNames = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
const formatSeconds = (sec: number) =>
  sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, "0")}s`;

// AI insights from simple rules: best and weakest Bloom's levels, wrong answers and questions that needed both hints.
function buildInsights(first: string, d: StudentDetail, parts: string[]) {
  const levels = demoData.bloomLevels.map((name, i) => {
    const rs = d.results.filter((r) => r.question.level === i + 1);
    return {
      name,
      total: rs.length,
      answered: rs.filter((r) => r.answered).length,
      correct: rs.filter((r) => r.correct).length,
      hints: rs.reduce((n, r) => n + r.hints, 0),
      skipped: rs.filter((r) => r.skipped).length,
    };
  });
  const asked = levels.filter((l) => l.answered > 0);
  const strengths: string[] = [],
    needs: string[] = [],
    actions: string[] = [];
  const perfect = asked.filter((l) => l.correct === l.total);
  const noHints = perfect.filter((l) => l.hints === 0);
  if (noHints.length) strengths.push(`Strong at ${listNames(noHints.map((l) => l.name))} – answered all without hints`);
  const perfectWithHints = perfect.filter((l) => l.hints > 0);
  if (perfectWithHints.length && strengths.length < 2)
    strengths.push(`Gets ${listNames(perfectWithHints.map((l) => l.name))} right, with some help from hints`);
  if (!strengths.length && asked.length) {
    const best = [...asked].sort((a, b) => b.correct / b.answered - a.correct / a.answered)[0];
    strengths.push(`Best at ${best.name} – ${best.correct}/${best.total} correct`);
  }
  if (d.hints === 0 && d.answered > 0 && strengths.length < 2) strengths.push("Worked through the quiz without using any hints");
  const wrong = d.results.filter((r) => r.answered && !r.correct);
  // Two or more skips in one Bloom's level: listed first, with a matching action.
  const skipNeeds: Record<string, string> = {
    Remember: "recalling the key facts",
    Understand: "explaining the ideas",
    Apply: "using the methods",
    Analyse: "breaking problems down",
    Evaluate: "judging claims",
    Create: "building their own examples",
  };
  const skippedLevels = levels.filter((l) => l.skipped >= 2);
  skippedLevels.forEach((l) => {
    needs.push(
      `Skipped ${l.skipped === l.total ? (l.total === 2 ? "both" : "all") : l.skipped} ${l.name} questions – may need support ${skipNeeds[l.name] ?? "with this level"}`,
    );
    actions.push(`Work through one ${l.name} question with ${first}, step by step`);
  });
  const weakest = [...asked].filter((l) => l.correct < l.answered).sort((a, b) => a.correct / a.answered - b.correct / b.answered);
  if (weakest.length) {
    const lvl = weakest[0],
      example = wrong.find((r) => r.question.level === demoData.bloomLevels.indexOf(lvl.name) + 1);
    needs.push(
      `Struggles with ${lvl.name}${example && example.chosen !== null ? ` – chose “${plainText(example.question.options[example.chosen])}” for “${shortText(example.question.text, 40)}”` : ""}`,
    );
  }
  const twoHints = d.results.filter((r) => r.hints >= 2);
  if (twoHints.length) needs.push(`Needed both hints on ${listNames(twoHints.map((r) => `Q${r.number}`))}`);
  else if (wrong.length > 1 && needs.length < 2) needs.push(`${wrong.length} wrong answers in total – check the misconceptions in the table`);
  const unanswered = d.results.filter((r) => !r.answered && !r.skipped);
  if (unanswered.length && needs.length < 2)
    needs.push(`Hasn't answered ${unanswered.length === 1 ? `Q${unanswered[0].number}` : `Q${unanswered[0].number}–Q${unanswered[unanswered.length - 1].number}`} yet`);
  if (!needs.length) needs.push("Nothing stands out – every answered question was correct");
  // Point actions at the lesson part that teaches the weak questions (matched by keywords in the question).
  const partFor = (html: string) => {
    const t = plainText(html);
    const find = (re: RegExp) => parts.find((p) => re.test(p));
    if (/[⁻]|negative|zero|⁰/i.test(t)) return find(/negative|zero/i);
    if (/[×÷]|\)|law|simplif/i.test(t)) return find(/law/i);
    return parts[0];
  };
  const weakParts = [...new Set(wrong.map((r) => partFor(r.question.text)).filter(Boolean))] as string[];
  if (weakParts[0]) actions.push(`Assign practice on ${weakParts[0].toLowerCase()}`);
  const hintPart = twoHints.length ? partFor(twoHints[0].question.text) : weakParts[1];
  if (hintPart) actions.push(`Review the ${hintPart} worked example together`);
  if (unanswered.length && actions.length < 2) actions.push(`Encourage ${first} to finish the quiz`);
  if (weakest[0] && actions.length < 2) actions.push(`Give ${first} two more ${weakest[0].name} questions`);
  if (actions.length < 2) actions.push(`Offer ${first} a Create-level challenge question`);
  if (actions.length < 2) actions.push(`Ask ${first} to explain one answer to a classmate`);
  return { strengths: strengths.slice(0, 2), needs: needs.slice(0, 2), actions: actions.slice(0, 2), levels };
}

// Insights for a lesson without a published quiz: based on reading only.
function readingInsights(first: string, d: StudentDetail, parts: string[]) {
  const total = parts.length,
    done = d.partsRead >= total;
  const strengths = [
    done ? `Read all ${total} parts of the lesson` : `Has read ${d.partsRead} of ${total} parts so far`,
    `Spent about ${d.readingMin} min reading`,
  ];
  const needs = done
    ? ["Nothing stands out yet – there is no quiz to check understanding"]
    : [`Hasn't read “${parts[d.partsRead] ?? parts[parts.length - 1]}” yet`];
  const actions = [
    done ? `Ask ${first} to summarise the lesson in three points` : `Encourage ${first} to finish the lesson`,
    "Publish a quiz to check understanding",
  ];
  return { strengths, needs, actions, levels: [] as { name: string; total: number; correct: number }[] };
}

function ProgressPage({ subject, lesson, quiz, parts, goBack, goDashboard, toast }: any) {
  const [search, setSearch] = useState(""),
    [sort, setSort] = useState<{ key: string; dir: number }>({ key: "name", dir: 1 }),
    [selectedId, setSelectedId] = useState<number | null>(null);
  // Students only see the published quiz: no published copy means no quiz yet.
  const questions: Question[] = quiz.published ?? [],
    total = questions.length,
    hasQuiz = total > 0;
  // This lesson's own demo rows (seeded by student + lesson).
  const roster = useMemo(() => lessonStudents(lesson, total), [lesson, total]);
  // Skips per student come from the same demo builder as the student detail page.
  const skipsOf = useMemo(() => {
    const m: Record<number, number> = {};
    roster.forEach((s) => (m[s.id] = buildStudentDetail(s, questions, parts.length, lesson.id).skipped.length));
    return m;
  }, [roster, questions, parts.length, lesson.id]);
  const students = useMemo(
    () =>
      roster
        .map((s) => ({ ...s, skipped: skipsOf[s.id] ?? 0 }))
        .filter((s) => s.name.toLowerCase().includes(search.toLowerCase()))
        .sort((a: any, b: any) => {
          const x = a[sort.key],
            y = b[sort.key];
          return (typeof x === "number" ? x - y : String(x).localeCompare(String(y))) * sort.dir;
        }),
    [roster, search, sort, skipsOf],
  );
  const sortBy = (key: string) => setSort((s) => ({ key, dir: s.key === key ? -s.dir : 1 }));
  // Summary cards: from this lesson's rows. Quiz averages count only students who started.
  const begun = roster.filter((s) => s.status !== "Not started"),
    notStarted = roster.length - begun.length;
  const avg = Math.round(roster.reduce((n, s) => n + s.completion, 0) / roster.length),
    score = begun.length
      ? (begun.reduce((n, s) => n + studentScore(s, total), 0) / begun.length).toFixed(1)
      : "0",
    avgSkips = begun.length
      ? (begun.reduce((n, s) => n + (skipsOf[s.id] ?? 0), 0) / begun.length).toFixed(1)
      : "0";
  const selected = roster.find((s) => s.id === selectedId);
  const pageTitle = `${lesson.title} – Student Progress`;
  if (selected)
    return (
      <>
        <InnerHeader
          subject={subject.fullName}
          onBack={() => setSelectedId(null)}
          goDashboard={goDashboard}
          goSubject={goBack}
        >
          <button onClick={() => setSelectedId(null)}>{pageTitle}</button>
          <span>/</span>
          <strong>{selected.name}</strong>
        </InnerHeader>
        <StudentDetailPage
          key={selected.id}
          student={selected}
          lessonId={lesson.id}
          questions={questions}
          parts={parts}
          back={() => setSelectedId(null)}
          toast={toast}
        />
      </>
    );
  return (
    <>
      <InnerHeader
        subject={subject.fullName}
        lesson={pageTitle}
        onBack={goBack}
        goDashboard={goDashboard}
        goSubject={goBack}
      />
      <main className="page progress-page">
        <div className="section-title compact-title">
          <h1>Student Progress</h1>
          {parts.length > 0 && <button className="button secondary">Export report</button>}
        </div>
        {parts.length === 0 ? (
          <section className="sd-empty">
            <span>
              <Icon name="book" />
            </span>
            <h2>Students can't see this lesson yet.</h2>
            <p className="sd-empty-note">Publish at least one part to start tracking progress.</p>
          </section>
        ) : (
        <>
        <div className="summary-grid five">
          {[
            {
              label: "Students following",
              value: subject.students,
              note: "10 shown in demo",
              icon: "users",
            },
            { label: "Average completion", value: `${avg}%`, note: "+8% this week", icon: "chart" },
            {
              label: "Average quiz score",
              value: hasQuiz ? `${score}/${total}` : "No quiz yet",
              note: hasQuiz ? "Students who started" : "Publish a quiz to see scores",
              icon: "check",
            },
            {
              label: "Students not started",
              value: String(notStarted),
              note: notStarted ? "Need attention" : "Everyone has started",
              icon: "clock",
            },
            {
              label: "Average skips per student",
              value: hasQuiz ? avgSkips : "No quiz yet",
              note: hasQuiz ? "Students who started" : "Skips show once a quiz is published",
              icon: "redo",
            },
          ].map((x, i) => (
            <div className={`summary-card sum-${i}`} key={x.label}>
              <span>
                <Icon name={x.icon} />
              </span>
              <div>
                <small>{x.label}</small>
                <strong>{x.value}</strong>
                <em>{x.note}</em>
              </div>
            </div>
          ))}
        </div>
        <section className="table-card">
          <div className="table-head">
            <div>
              <h2>All students</h2>
              <span>{students.length} records</span>
            </div>
            <div className="searchbox">
              <Icon name="search" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student..."
              />
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {[
                    ["name", "Student name"],
                    ["completion", "Completion"],
                    ["score", "Quiz score"],
                    ["skipped", "Skipped"],
                    ["lastActive", "Last active"],
                    ["status", "Status"],
                  ].map(([key, label]) => (
                    <th key={key}>
                      <button onClick={() => sortBy(key)}>
                        {label} <span>{sort.key === key ? (sort.dir === 1 ? "↑" : "↓") : "↕"}</span>
                      </button>
                    </th>
                  ))}
                  <th aria-label="Open" />
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => (
                  <tr
                    key={s.id}
                    className="student-row"
                    tabIndex={0}
                    aria-label={`Open ${s.name}'s progress`}
                    onClick={() => setSelectedId(s.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedId(s.id);
                      }
                    }}
                  >
                    <td>
                      <span className={`avatar av-${i % 5}`}>{s.initials}</span>
                      <strong>{s.name}</strong>
                    </td>
                    <td>
                      <div className="progress-cell">
                        <strong>{s.completion}%</strong>
                        <i>
                          <b style={{ width: `${s.completion}%` }} />
                        </i>
                      </div>
                    </td>
                    <td>
                      <strong>
                        {hasQuiz && s.status !== "Not started" ? `${studentScore(s, total)}/${total}` : "—"}
                      </strong>
                    </td>
                    <td>{hasQuiz && s.status !== "Not started" ? s.skipped : "—"}</td>
                    <td>{s.lastActive}</td>
                    <td>
                      <span
                        className={`student-status ${s.status.toLowerCase().replace(" ", "-")}`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="row-chevron" aria-hidden="true">
                      ›
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        </>
        )}
      </main>
    </>
  );
}

function StudentDetailPage({
  student,
  lessonId,
  questions,
  parts,
  back,
  toast,
}: {
  student: DemoStudent;
  lessonId: string;
  questions: Question[];
  parts: string[];
  back: () => void;
  toast: (message: string) => void;
}) {
  const first = student.name.split(" ")[0],
    total = questions.length;
  const detail = useMemo(
    () => buildStudentDetail(student, questions, parts.length, lessonId),
    [student, questions, parts.length, lessonId],
  );
  const hasQuiz = total > 0;
  const insights = useMemo(
    () => (hasQuiz ? buildInsights(first, detail, parts) : readingInsights(first, detail, parts)),
    [hasQuiz, first, detail, parts],
  );
  const [sort, setSort] = useState<{ key: "number" | "result" | "hints"; dir: number }>({
      key: "number",
      dir: 1,
    }),
    [editing, setEditing] = useState(false);
  const rank = (r: QuestionResult) => (r.correct ? 0 : r.answered ? 1 : r.skipped ? 2 : 3);
  const rows = [...detail.results].sort((a, b) => {
    const v =
      sort.key === "result"
        ? rank(a) - rank(b)
        : sort.key === "hints"
          ? a.hints - b.hints
          : a.number - b.number;
    return (v || a.number - b.number) * (v ? sort.dir : 1);
  });
  const sortBy = (key: "number" | "result" | "hints") =>
    setSort((s) => ({ key, dir: s.key === key ? -s.dir : 1 }));
  const arrow = (key: string) => (sort.key === key ? (sort.dir === 1 ? "↑" : "↓") : "↕");
  const statusClass = student.status.toLowerCase().replace(" ", "-");
  const pct = total ? Math.round((detail.score / total) * 100) : 0;
  return (
    <main className="page progress-page student-detail">
      <button className="sd-back" onClick={back}>
        ‹ Back to all students
      </button>
      <div className="sd-header">
        <span className={`avatar av-${(student.id - 1) % 5}`}>{student.initials}</span>
        <div>
          <h1>{student.name}</h1>
          <div className="sd-meta">
            <span>Grade 8</span>
            <span className={`student-status ${statusClass}`}>{student.status}</span>
            <span>Last active: {student.lastActive}</span>
          </div>
        </div>
      </div>
      {student.status === "Not started" ? (
        <section className="sd-empty">
          <span>
            <Icon name="clock" />
          </span>
          <h2>{first} hasn’t started this lesson yet.</h2>
          <button className="button primary" onClick={() => toast(`Reminder sent to ${first}`)}>
            Send reminder
          </button>
        </section>
      ) : (
        <>
          <div className="summary-grid five sd-stats">
            <div className="summary-card sum-2">
              <span>
                <Icon name="check" />
              </span>
              <div>
                <small>Quiz score</small>
                {hasQuiz ? (
                  <>
                    <strong>
                      {detail.score}/{total}
                    </strong>
                    <em>
                      {pct}%{detail.answered < total ? ` · ${detail.answered} of ${total} answered` : ""}
                    </em>
                  </>
                ) : (
                  <>
                    <strong>No quiz yet</strong>
                    <em>Nothing to score</em>
                  </>
                )}
              </div>
            </div>
            <div className="summary-card sum-1">
              <span>
                <Icon name="book" />
              </span>
              <div>
                <small>Lesson completion</small>
                <strong>
                  {detail.partsRead} of {parts.length} parts read
                </strong>
                <i className="sd-bar">
                  <b style={{ width: `${parts.length ? (detail.partsRead / parts.length) * 100 : 0}%` }} />
                </i>
              </div>
            </div>
            <div className="summary-card sum-0">
              <span>
                <Icon name="sparkle" />
              </span>
              <div>
                <small>Average hints per question</small>
                <strong>
                  {!hasQuiz
                    ? "—"
                    : detail.answered + detail.skipped.length
                      ? (detail.hints / (detail.answered + detail.skipped.length)).toFixed(1)
                      : "0"}
                </strong>
                <em>
                  {hasQuiz ? `${detail.hints} ${detail.hints === 1 ? "hint" : "hints"} in total` : "No quiz yet"}
                </em>
              </div>
            </div>
            <div className="summary-card sum-3">
              <span>
                <Icon name="clock" />
              </span>
              <div>
                <small>Time spent</small>
                <strong>{detail.readingMin + detail.quizMin} min</strong>
                <em>
                  reading {detail.readingMin} · quiz {detail.quizMin}
                </em>
              </div>
            </div>
            <div className="summary-card sum-4">
              <span>
                <Icon name="redo" />
              </span>
              <div>
                <small>Questions skipped</small>
                <strong>{hasQuiz ? detail.skipped.length : "—"}</strong>
                <em>
                  {!hasQuiz
                    ? "No quiz yet"
                    : detail.skipped.length
                      ? `${detail.skipped.length === 1 ? "Question" : "Questions"} ${detail.skipped.join(", ")} · counted as not correct`
                      : "None skipped"}
                </em>
              </div>
            </div>
          </div>
          <div className="sd-columns">
            <div className="sd-main">
              {!hasQuiz ? (
                <section className="sd-card sd-noquiz">
                  <h2>Quiz</h2>
                  <p>This lesson has no published quiz yet.</p>
                </section>
              ) : (
              <>
              <section className="sd-card">
                <h2>Bloom’s levels</h2>
                <div className="sd-levels">
                  {insights.levels.map((l, i) => (
                    <div key={l.name} className={`sd-level bloom-${i + 1}`}>
                      <span>{l.name}</span>
                      <i>
                        <b style={{ width: `${l.total ? (l.correct / l.total) * 100 : 0}%` }} />
                      </i>
                      <strong>
                        {l.correct}/{l.total}
                      </strong>
                    </div>
                  ))}
                </div>
              </section>
              <section className="sd-card">
                <h2>Question breakdown</h2>
                <div className="table-scroll">
                  <table className="sd-table">
                    <thead>
                      <tr>
                        <th>
                          <button onClick={() => sortBy("number")}>
                            # <span>{arrow("number")}</span>
                          </button>
                        </th>
                        <th>Question</th>
                        <th>
                          <button onClick={() => sortBy("result")}>
                            Result <span>{arrow("result")}</span>
                          </button>
                        </th>
                        <th>Answer chosen</th>
                        <th>
                          <button onClick={() => sortBy("hints")}>
                            Hints <span>{arrow("hints")}</span>
                          </button>
                        </th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.question.id}>
                          <td>
                            <span
                              className={`sd-qnum bloom-${r.question.level}`}
                              title={demoData.bloomLevels[r.question.level - 1]}
                            >
                              {r.number}
                            </span>
                          </td>
                          <td className="sd-qtext" title={plainText(r.question.text)}>
                            <MathText text={r.question.text} />
                          </td>
                          <td>
                            {r.skipped ? (
                              <span className="sd-result none">↷ Skipped</span>
                            ) : !r.answered ? (
                              <span className="sd-result none">Not answered</span>
                            ) : r.correct ? (
                              <span className="sd-result good">✓ Correct</span>
                            ) : (
                              <span className="sd-result bad">✗ Wrong</span>
                            )}
                          </td>
                          <td>
                            {r.chosen === null ? (
                              "—"
                            ) : (
                              <>
                                {String.fromCharCode(65 + r.chosen)}.{" "}
                                <MathText text={r.question.options[r.chosen]} />
                              </>
                            )}
                          </td>
                          <td>{r.answered || r.skipped ? r.hints : "—"}</td>
                          <td>{r.answered || r.skipped ? formatSeconds(r.seconds) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              </>
              )}
            </div>
            <aside className="sd-insights">
              <div className="sd-insights-head">
                <span>
                  <Icon name="sparkle" size={16} />
                </span>
                <div>
                  <strong>AI insights</strong>
                  <small>AI suggestion – review before acting</small>
                </div>
              </div>
              {[
                ["Strengths", insights.strengths],
                ["Needs improvement", insights.needs],
                ["Suggested actions", insights.actions],
              ].map(([title, items]) => (
                <div key={title as string} className="sd-insight-block">
                  <h3>{title as string}</h3>
                  <ul>
                    {(items as string[]).map((t, i) => (
                      <li
                        key={i}
                        contentEditable={editing}
                        suppressContentEditableWarning
                        className={editing ? "editing" : ""}
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="sd-insight-actions">
                <button className="button primary" onClick={() => toast(`Practice sent to ${first}`)}>
                  Send practice to student
                </button>
                <button className="button secondary" onClick={() => setEditing(!editing)}>
                  {editing ? "Done editing" : "Edit suggestion"}
                </button>
              </div>
            </aside>
          </div>
        </>
      )}
    </main>
  );
}

function Toast({ message }: { message: string }) {
  return (
    <div className="toast">
      <span>
        <Icon name="check" />
      </span>
      {message}
    </div>
  );
}

const starterSubparts = (l: Lesson) =>
  [
    [
      "intro",
      `Introduction to ${l.title}`,
      `<h1>Introduction to ${l.title}</h1><p>In this lesson, students will explore <strong>${l.title.toLowerCase()}</strong> and why it matters in everyday life.</p><h2>Learning objectives</h2><ul><li>Explain what ${l.title.toLowerCase()} means in their own words</li><li>Recognise ${l.title.toLowerCase()} in real-world examples</li><li>Use the key vocabulary correctly</li></ul><h2>Starter question</h2><p>Where might you have seen ${l.title.toLowerCase()} before? Write down one example.</p>`,
    ],
    [
      "key-ideas",
      "Key ideas and worked examples",
      `<h1>Key ideas and worked examples</h1><p>Introduce the main idea of ${l.title.toLowerCase()} step by step.</p><h2>Key idea</h2><p>Describe the rule or concept here.</p><h2>Worked example</h2><p><strong>Example 1:</strong> Show a complete solution, explaining each step.</p><p><strong>Example 2:</strong> Add a slightly harder example.</p>`,
    ],
    [
      "practice",
      "Practice and review",
      `<h1>Practice and review</h1><p>Give students a chance to apply what they learned about ${l.title.toLowerCase()}.</p><h2>Try these</h2><ol><li>Question 1</li><li>Question 2</li><li>Question 3</li></ol><h2>Summary</h2><p>Recap the most important points from this lesson.</p>`,
    ],
  ].map(([id, title, content], i) => ({
    id: `${l.id}-${id}`,
    title: `Subpart ${i + 1} – ${title}`,
    status: "Draft" as Status,
    versions: [
      {
        number: 1,
        status: "Draft" as Status,
        date: "Today",
        savedAt: new Date().toISOString(),
        content,
      },
    ],
  }));

// Everything teachers create is saved here, so it is still there after a refresh
// and when a student logs in on the same device.
const STORAGE_KEY = "studygo-data-v6";
type SavedData = {
  lessons: Record<string, Lesson[]>;
  subpartsByLesson: Record<string, any[]>;
  quizzesByLesson: Record<string, Quiz>;
  chatsByLesson?: Record<string, AIChat[]>;
};
const isRecord = (x: unknown): x is Record<string, any> =>
  !!x && typeof x === "object" && !Array.isArray(x);
// Returns null (use demo data) if nothing is saved or the saved data looks wrong.
function loadSavedData(): SavedData | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!isRecord(d) || !isRecord(d.lessons) || !isRecord(d.subpartsByLesson)) return null;
    if (!isRecord(d.quizzesByLesson)) return null;
    if (!demoData.subjects.every((s) => Array.isArray(d.lessons[s.id]))) return null;
    const lessonsOk = Object.values(d.lessons).every(
      (list) =>
        Array.isArray(list) &&
        list.every(
          (l: any) => isRecord(l) && typeof l.id === "string" && typeof l.title === "string",
        ),
    );
    const subpartsOk = Object.values(d.subpartsByLesson).every(
      (list) =>
        Array.isArray(list) &&
        list.every(
          (sp: any) =>
            isRecord(sp) &&
            typeof sp.id === "string" &&
            Array.isArray(sp.versions) &&
            sp.versions.length > 0,
        ),
    );
    const quizzesOk = Object.values(d.quizzesByLesson).every(
      (q) => isRecord(q) && typeof q.status === "string" && Array.isArray(q.questions),
    );
    if (!(lessonsOk && subpartsOk && quizzesOk)) return null;
    // Data saved before AI chats were kept (or broken chat data): start from the demo chats.
    const chatsOk =
      isRecord(d.chatsByLesson) &&
      Object.values(d.chatsByLesson).every(
        (list) =>
          Array.isArray(list) &&
          list.every(
            (c: any) =>
              isRecord(c) &&
              typeof c.id === "string" &&
              typeof c.title === "string" &&
              typeof c.savedAt === "string" &&
              Array.isArray(c.messages),
          ),
      );
    if (!chatsOk) delete d.chatsByLesson;
    // Data saved before quizzes had a published copy: a Published quiz's questions are its published copy.
    for (const q of Object.values(d.quizzesByLesson) as any[]) {
      if (!Array.isArray(q.published)) q.published = q.status === "Published" ? q.questions : null;
    }
    return d as SavedData;
  } catch {
    return null;
  }
}
const DEMO_TEACHER = "Ms. Perera",
  DEMO_STUDENT = "Ravindu";

export default function App() {
  const [saved] = useState(loadSavedData);
  const [screen, setScreen] = useState<Screen>("auth"),
    [user, setUser] = useState<User | null>(null),
    // Which portal is showing. Starts as the user's role; teachers can switch views for demos.
    [view, setView] = useState<Role>("Teacher"),
    [grade, setGrade] = useState(8),
    [subjectId, setSubjectId] = useState("maths"),
    [lesson, setLesson] = useState<Lesson | null>(null),
    [subpartId, setSubpartId] = useState("intro"),
    [lessons, setLessons] = useState<any>(() => saved?.lessons ?? demoData.lessons),
    [subpartsByLesson, setSubpartsByLesson] = useState<Record<string, any[]>>(
      () => saved?.subpartsByLesson ?? { powers: demoData.subparts, ...demoData.lessonSubparts },
    ),
    [quizzesByLesson, setQuizzesByLesson] = useState<Record<string, Quiz>>(
      () =>
        saved?.quizzesByLesson ?? {
          powers: {
            status: "Published",
            questions: demoData.questions,
            published: demoData.questions,
          },
          ...Object.fromEntries(
            Object.entries(demoData.lessonQuizzes).map(([id, questions]) => [
              id,
              { status: "Published" as Status, questions, published: questions },
            ]),
          ),
        },
    ),
    [chatsByLesson, setChatsByLesson] = useState<Record<string, AIChat[]>>(
      () => saved?.chatsByLesson ?? demoData.lessonChats,
    ),
    [toastMessage, setToastMessage] = useState("");
  const subject = demoData.subjects.find((s) => s.id === subjectId)!;
  const toast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => setToastMessage(""), 2800);
  };
  const saveFailed = useRef(false);
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ lessons, subpartsByLesson, quizzesByLesson, chatsByLesson }),
      );
      saveFailed.current = false;
    } catch {
      // Usually storage is full (large images). Warn once until a save succeeds again.
      if (!saveFailed.current) toast("Couldn't save on this device – storage may be full");
      saveFailed.current = true;
    }
  }, [lessons, subpartsByLesson, quizzesByLesson, chatsByLesson]);
  const resetData = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
    window.location.reload();
  };
  const catalog = useMemo(
    () =>
      buildStudentCatalog({
        subjects: demoData.subjects,
        lessons,
        subpartsByLesson,
        // Students only ever get the published copy of each quiz.
        quizzes: Object.fromEntries(
          Object.entries(quizzesByLesson).map(([id, q]) => [
            id,
            { status: q.published ? "Published" : "Draft", questions: q.published ?? [] },
          ]),
        ),
        openSubjects: ["maths", "science"],
      }),
    [lessons, subpartsByLesson, quizzesByLesson],
  );
  const quiz = lesson ? (quizzesByLesson[lesson.id] ?? emptyQuiz()) : emptyQuiz();
  const setQuiz = (update: (q: Quiz) => Quiz) =>
    lesson &&
    setQuizzesByLesson((all) => ({ ...all, [lesson.id]: update(all[lesson.id] ?? emptyQuiz()) }));
  const dashboard = () => setScreen("dashboard"),
    goSubject = () => setScreen("subject");
  const openSubject = (id: string) => {
    setSubjectId(id);
    setScreen("subject");
  };
  // Each lesson owns its subparts; a lesson opened for the first time is seeded with starter drafts.
  const openLesson = (l: Lesson) => {
    setSubpartsByLesson((all) => (all[l.id] ? all : { ...all, [l.id]: starterSubparts(l) }));
    setLesson(l);
    setScreen("subparts");
  };
  const subparts = lesson ? (subpartsByLesson[lesson.id] ?? []) : [];
  const setSubparts = (update: any[] | ((list: any[]) => any[])) =>
    lesson &&
    setSubpartsByLesson((all) => ({
      ...all,
      [lesson.id]: typeof update === "function" ? update(all[lesson.id] ?? []) : update,
    }));
  const patterns: Record<string, string> = { maths: mathsPattern, science: sciencePattern };
  const pattern = patterns[subjectId];
  // Background pattern strength per subject (the Science picture is busier, so it is fainter).
  const patternOpacity: Record<string, number> = { maths: 0.24, science: 0.08 };
  const themed = !["auth", "grades", "dashboard"].includes(screen) && !!pattern;
  const logout = () => {
    setUser(null);
    setScreen("auth");
  };
  // Browser tab title: the student portal (also a teacher's preview of it) or the teacher portal.
  const studentView = !!user && screen !== "auth" && (user.role === "Student" || view === "Student");
  useEffect(() => {
    document.title = `${APP_NAME} – ${studentView ? "Student" : "Teacher Portal"}`;
  }, [studentView]);
  if (!user || screen === "auth")
    return (
      <AuthScreen
        onAuth={(u) => {
          setUser(u);
          setView(u.role);
          setScreen("grades");
        }}
      />
    );
  // Student portal: full screen with its own header, outside the teacher layout.
  // A logged-in student only ever sees this; a teacher can preview it as the demo student
  // and go back to the teacher page they came from (the teacher screen state is kept).
  if (user.role === "Student" || view === "Student")
    return (
      <StudentApp
        userName={user.role === "Student" ? user.name : DEMO_STUDENT}
        grade={grade}
        catalog={catalog}
        onLogout={logout}
        onExitPreview={user.role === "Teacher" ? () => setView("Teacher") : undefined}
      />
    );
  // When a student switches to the teacher view, show a demo teacher name.
  const teacher: User =
    user.role === "Teacher" ? user : { ...user, name: DEMO_TEACHER, role: "Teacher" };
  return (
    <GradeContext.Provider value={grade}>
      <div
        className={`app ${themed ? "theme-maths" : ""}`}
        style={
          themed
            ? ({
                "--subject-pattern": `url(${pattern})`,
                "--pattern-opacity": patternOpacity[subjectId] ?? 0.24,
              } as React.CSSProperties)
            : undefined
        }
      >
        <NavBar
          user={teacher}
          goHome={() => setScreen("grades")}
          logout={logout}
          switchToStudent={() => setView("Student")}
          resetData={resetData}
        />
        {screen === "grades" && (
          <GradesScreen
            user={teacher}
            openGrade={(g) => {
              setGrade(g);
              setScreen("dashboard");
            }}
          />
        )}
        {screen === "dashboard" && (
          <Dashboard
            openSubject={openSubject}
            grade={grade}
            name={teacher.name}
            changeGrade={() => setScreen("grades")}
          />
        )}
        {screen === "subject" && (
          <SubjectPage
            subjectId={subjectId}
            lessons={lessons}
            subpartsByLesson={subpartsByLesson}
            setLessons={setLessons}
            openLesson={openLesson}
            openProgress={(l: Lesson) => {
              setLesson(l);
              setScreen("progress");
            }}
            toast={toast}
            goDashboard={dashboard}
          />
        )}
        {screen === "subparts" && lesson && (
          <SubpartsPage
            subject={subject}
            lesson={lesson}
            subparts={subparts}
            setSubparts={setSubparts}
            openEditor={(id: string) => {
              setSubpartId(id);
              setScreen("editor");
            }}
            openQuiz={() => setScreen("quiz")}
            goSubject={goSubject}
            goDashboard={dashboard}
          />
        )}
        {screen === "editor" && lesson && (
          <EditorPage
            subject={subject}
            lesson={lesson}
            subparts={subparts}
            setSubparts={setSubparts}
            subpartId={subpartId}
            goSubparts={() => setScreen("subparts")}
            goDashboard={dashboard}
            toast={toast}
            chats={chatsByLesson[lesson.id] ?? []}
            setChats={(update: (list: AIChat[]) => AIChat[]) =>
              setChatsByLesson((all) => ({ ...all, [lesson.id]: update(all[lesson.id] ?? []) }))
            }
          />
        )}
        {screen === "quiz" && lesson && (
          <QuizBuilder
            subject={subject}
            lesson={lesson}
            quiz={quiz}
            setQuiz={setQuiz}
            goBack={() => setScreen("subparts")}
            goDashboard={dashboard}
            toast={toast}
            chats={chatsByLesson[`${lesson.id}:quiz`] ?? []}
            setChats={(update: (list: AIChat[]) => AIChat[]) =>
              setChatsByLesson((all) => {
                const key = `${lesson.id}:quiz`;
                return { ...all, [key]: update(all[key] ?? []) };
              })
            }
          />
        )}
        {screen === "progress" && lesson && (
          <ProgressPage
            subject={subject}
            lesson={lesson}
            quiz={quiz}
            // Lesson parts students can read (published only), without the "Subpart N – " prefix.
            // None published: Student Progress shows an empty state.
            parts={subparts
              .filter((sp) => (sp.versions ?? []).some((v: { status: string }) => v.status === "Published"))
              .map((sp) => sp.title.replace(/^Subpart \d+ – /, ""))}
            goBack={goSubject}
            goDashboard={dashboard}
            toast={toast}
          />
        )}
        {toastMessage && <Toast message={toastMessage} />}
      </div>
    </GradeContext.Provider>
  );
}
