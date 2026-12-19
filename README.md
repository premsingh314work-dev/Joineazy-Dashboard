# JoinEazy Dashboard

A role-based assignment dashboard for students and professors. Students see their assigned work and submit it. Professors create assignments and track how the class is doing.

- Live site: https://joineazydashboard.netlify.app/
- Demo video: TODO
- Repo: https://github.com/premsingh314work-dev/Joineazy-Dashboard

There is no backend. Everything is stored in the browser's localStorage.

## Demo accounts

Professors

- Dr. Elena Vance (Computer Science)
- Prof. Marcus Sterling (Data Science)

Students

- Aarav Patel (B.Tech CS)
- Maya Lin (B.Tech CS)
- Liam O'Connor (B.Sc Data Science)
- Sofia Rodriguez (B.Tech CS)
- Noah Kim (B.Sc Data Science)

Pick any account on the sign-in page. You can switch accounts at any time.

## Features

Student

- See the assignments given to you or to the whole class, with title, description, due date, status and Drive link.
- Search by title or description, filter by status (All, Pending, Awaiting Approval, Overdue, Submitted) and sort by due date.
- A status dial shows how many assignments are in each state. Click a segment to filter the list.
- Overall progress shows as "X of Y submitted" with a progress bar. Overdue assignments get a badge and a red border.
- Submitting takes two steps: click "Yes, I have submitted", then confirm in a dialog. You can add a link to your uploaded file there.
- Late submissions are allowed. They stay in "Awaiting teacher approval" until the professor accepts or rejects them.

Professor

- See only the assignments you created.
- Create, edit and delete assignments, and assign them to all students or selected students. Deleting an assignment also removes its submission records.
- Search, filter (All, Active, Overdue) and sort by due date.
- The header shows your assignment count, average class completion and overdue count. Each assignment has its own completion bar.
- Expand an assignment to see each student's status and submitted file link. Accept or reject late submissions from there.

General

- Dark mode, saved between visits.
- Loading, empty and error states.
- "Reset Demo Data" in the sidebar restores the seeded assignments and submissions.
- Dialogs close with Escape or a click outside, keep keyboard focus inside while open, and return focus when closed.
- Works on mobile (drawer menu) and desktop (sidebar).

## Tech stack

React, TypeScript, Vite, Tailwind CSS, React Router, Lucide React, Oxlint.

## Setup

Needs Node 20 or newer.

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Folder structure

```text
src/
  App.tsx                       routes and role-based route guard
  main.tsx                      entry point
  index.css                     global styles and theme variables
  components/
    AssignmentCard.tsx          assignment display for students and professors
    AssignmentModal.tsx         create and edit form
    AssignmentStatusDial.tsx    student status chart and filter
    ConfirmDialog.tsx           delete confirmation
    ErrorBanner.tsx             dismissible error message
    ListToolbar.tsx             search, filter and sort controls
    LoadingSkeleton.tsx         loading placeholder
    Modal.tsx                   shared dialog with focus handling
    Navbar.tsx                  header and account controls
    ProgressBar.tsx             completion bar
    Sidebar.tsx                 navigation and demo reset
    SubmissionConfirmModal.tsx  two-step submission dialog
  context/
    AppContext.tsx              users, assignments, submissions and actions
  data/
    seedData.ts                 demo users, assignments and submissions
  hooks/
    useLocalStorage.ts          state that persists in localStorage
  pages/
    AdminDashboard.tsx          professor view
    Login.tsx                   account selection
    StudentDashboard.tsx        student view
  types/
    index.ts                    shared types
```

## Component architecture

`AppContext` holds all shared data and the actions that change it. Pages and components read it through the `useApp` hook. `App.tsx` checks the user's role before showing the student or professor dashboard, and the navbar and sidebar wrap both.

Both dashboards are built from the same pieces: `ListToolbar` for search, filter and sort, `AssignmentCard` for each assignment, and `ProgressBar` for completion. The student page also uses `AssignmentStatusDial`. All three dialogs (`AssignmentModal`, `SubmissionConfirmModal`, `ConfirmDialog`) sit on top of one shared `Modal`.

## Design decisions

- **Context API for state.** The app is small, so a state library would add more than it saves. Every component reads the same account, assignments and submissions.
- **One `useLocalStorage` hook.** All persistence goes through it. If reading or writing fails, the error shows up in the error banner.
- **Submissions are stored by assignment, then by student.** Each record has the submit time, whether it was late, its approval status and an optional file link. This makes "has this student submitted?" a direct lookup.
- **Ownership checks live in the context.** Professors can only edit or delete assignments they created.
- **Overdue means after the end of the due day.** The check compares the current time with 23:59:59 on the due date.
- **Late work needs approval.** A submission after the deadline is saved as pending until the professor accepts or rejects it.
- **Shared `Modal` and `ListToolbar`.** Dialog behavior and list controls are written once so both dashboards behave the same.
- **Seed data with a reset.** The demo always has realistic content, and "Reset Demo Data" brings it back. It does not change the signed-in account or the dark mode setting.
- **At least one student per assignment.** The form blocks saving an assignment aimed at "Selected Students" with nobody selected, so every assignment has a class to measure completion against.

## Limitations

- Sign-in is a mock account picker. There is no real authentication.
- Data lives only in the browser, so it is per device and is lost if site data is cleared.
