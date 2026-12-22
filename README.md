# JoinEazy Assignment Dashboard (Round 2)

Frontend Intern Assignment, Round 2, for JoinEazy: student, group and assignment management with two roles, Student and Professor.

- Live site: https://joineazydashboard.netlify.app
- Demo video: TODO
- Repo: https://github.com/premsingh314work-dev/Joineazy-Dashboard

The React app is in the `frontend/` folder. There is no backend. A mock API on top of localStorage stands in for one.

## What it does

### Both roles

- Register with a role (Student or Professor) and log in. Both forms validate input and show clear errors.
- A JWT-style session: a token stored in localStorage that expires after 24 hours. Logging out clears it. Protected pages redirect to login without a valid token, and each role is sent to its own dashboard.
- Dark mode, toasts, loading, empty and error states, and a responsive layout for phone, tablet and desktop.

### Professor

- Dashboard with a card for each course they teach, and an overview below it: totals, a status dial for all submissions, pending late submissions to review, and upcoming deadlines.
- Create and edit courses on the Courses page.
- Each course has an Assignments page where they create, edit and view assignments with a title, description, deadline (date and time), OneDrive link and submission type (Individual or Group).
- For individual assignments they can assign to all enrolled students or to a selected list.
- Tracking for every assignment: how many students (or groups) have submitted out of the total, a progress bar, and a drill-down list of who has and has not submitted. Students who are not in any group are listed separately on group assignments.
- Late submissions wait for approval, and the professor accepts or rejects them from the assignment or from the dashboard.
- Search, status filter and deadline sort on the assignments page.

### Student

- Dashboard with a card for each enrolled course, and an overall progress section: a status dial across all courses that filters the assignment list when you click a segment, plus per-course progress bars.
- The My Courses page lists enrolled courses and the courses available to join. Students join a course themselves.
- Each course page shows every assignment with its name, description, deadline, OneDrive link, submission type and acknowledgement status. Overdue work is highlighted.
- Individual assignments: "Yes, I have submitted", then a confirmation dialog. The time of the acknowledgement is stored.
- Group assignments: only the group leader can acknowledge. After that, every member sees "Acknowledged by [Leader] on [date and time]".
- A student with no group sees "You are not part of any group. Create or join one to submit this assignment." with a button to do that.
- A Groups page lists the student's groups per course. Students can create or join a group (the creator becomes the leader) and leave or delete one, as long as it has not acknowledged anything.
- A submission made after the deadline is marked late and waits for the professor's approval.

## Demo logins

All demo accounts use the password `password123`.

Professors
| Name | Email | Courses |
|---|---|---|
| Dr. Elena Vance | elena@demo.com | CS301 Software Engineering, CS305 Distributed Systems |
| Prof. Marcus Sterling | marcus@demo.com | DS202 Applied Machine Learning |

Students
| Name | Email |
|---|---|
| Aarav Patel | aarav@demo.com |
| Maya Lin | maya@demo.com |
| Liam O'Connor | liam@demo.com |
| Sofia Rodriguez | sofia@demo.com |
| Noah Kim | noah@demo.com |

The login page also lists these accounts, plus any account registered in this browser. Passwords are shown there on purpose: this is a mock with no real security.

Things to try:

- Aarav leads Team Alpha in CS301. Maya is a member. The CS301 group assignment "Team Sprint: Campus Event Planner" is already acknowledged by Aarav, so Maya sees it as acknowledged by him.
- Liam and Sofia are in CS301 without a group, so they see the no-group message on group assignments.
- Maya has a late submission waiting for approval on "REST API Design & OpenAPI Spec". Log in as Elena to accept or reject it.
- Register a new student and join a course from My Courses.
- "Reset Demo Data" in the sidebar restores the seed data and keeps you signed in.

## Setup

Needs Node 20 or newer.

```bash
cd frontend
npm install
npm run dev
```

Open the address shown in the terminal (usually http://localhost:5173).

Build for production:

```bash
npm run build
```

When deploying, set the base directory to `frontend`, the build command to `npm run build` and the publish directory to `frontend/dist`. `frontend/public/_redirects` makes page refreshes work on Netlify.

Use both roles in the same browser window. Data is stored in that browser's localStorage, so a second browser or an incognito window starts with its own separate data.

## Screenshots

### Login

![Login](docs/screenshots/login.png)

### Professor Dashboard

![Professor Dashboard](docs/screenshots/professor-dashboard.png)

### Student Dashboard

![Student Dashboard](docs/screenshots/student-dashboard.png)

## Folder structure

```text
frontend/
  public/_redirects        Netlify rewrite for client-side routes
  src/
    api/                   mock API (auth, courses, assignments, groups, acknowledgements)
    components/            shared UI: Modal, ListToolbar, ProgressBar, dial, forms, panels
    context/               AuthContext (session) and AppContext (theme, demo reset)
    data/seedData.ts       demo users, courses, assignments, groups, acknowledgements
    hooks/                 useAsyncData, useLocalStorage
    pages/                 Login, Register, student pages, professor pages
    types/                 shared TypeScript types
    utils/                 date helpers
    App.tsx                routes and route guards
```

## Component structure

```mermaid
flowchart TD
  App --> AuthProvider --> AppProvider --> Routes
  Routes --> Login
  Routes --> Register
  Routes --> ProtectedRoute
  ProtectedRoute --> Layout[Navbar + Sidebar]
  Layout --> ProfessorPages[Professor pages]
  Layout --> StudentPages[Student pages]
  ProfessorPages --> CourseAssignmentModal
  ProfessorPages --> AssignmentTrackingPanel
  StudentPages --> SubmissionConfirmModal
  StudentPages --> CourseGroupsSection
  StudentPages --> AssignmentStatusDial
  ProfessorPages --> ListToolbar
  StudentPages --> ListToolbar
  ProfessorPages --> API[(Mock API)]
  StudentPages --> API
  API --> LS[(localStorage)]
```

## Design choices

- **Mock API, not direct localStorage reads in components.** Every action goes through async functions in `src/api/` that wait a short time and throw real errors. The screens then handle loading and error states the way they would with a real backend, and swapping in a real API later only touches that folder.
- **Simulated token.** Login creates a base64 token with the user id and an expiry and stores it in localStorage. Every API call except login and register checks it first. If it is missing or expired, the user is sent back to login.
- **Role rules live in the API.** Only professors can create or edit assignments in their own courses, and only the group leader can acknowledge a group assignment. The screens hide the buttons, but the API enforces the rules as well.
- **One group per student per course.** That group is used for every group assignment in the course, so students do not have to rebuild it each time. A group acknowledgement is one record for the whole group, which is why every member sees the leader's acknowledgement straight away.
- **Individual targeting.** Individual assignments can go to everyone enrolled or to a selected list. Group assignments always apply to every group in the course.
- **Late submissions need approval.** A submission after the deadline is saved as pending, and only approved submissions count as submitted in progress bars and totals.
- **Self-enrolment.** Professors create courses and students join them, which keeps the professor flow simple.
- **Shared building blocks.** One `Modal` (focus trap, Escape, backdrop click) backs every dialog, and one `ListToolbar` provides search, filter and sort on both sides. The status dial is reused on the student and professor dashboards.
- **Theme variables.** Colors come from CSS variables, so dark mode works everywhere without per-component overrides.
- **Dates.** Deadlines are stored as ISO date-times and shown as DD/MM/YYYY, hh:mm. An assignment is overdue as soon as the current time passes its deadline.

## Limitations

- There is no real backend or authentication. Passwords are stored in plain text in localStorage, which is only acceptable for a mock.
- Data lives in one browser. Clearing site data removes it, and another browser or an incognito window has its own copy.
- Group acknowledgement is one-way: once a group has acknowledged an assignment, members cannot leave and the group cannot be deleted.
