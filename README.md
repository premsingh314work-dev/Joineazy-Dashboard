# JoinEazy — Student Assignment Dashboard

A responsive role-based student assignment management dashboard built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **React Router**, and **Lucide React**. All state is persisted locally in `localStorage` with seeded demo accounts.

## Features

- **Mock Login & Role Switcher**: 2 seeded Professors (Admins) and 5 seeded Students. Switch accounts anytime from the header or sidebar.
- **Student Dashboard**:
  - View only assignments assigned to the logged-in student (or all students).
  - See title, description, due date (with overdue highlighting), status badge, and Google Drive submission link.
  - Two-step submission confirmation: click **"Yes, I have submitted"** → final confirmation dialog → status updates to **Submitted**.
  - Overall progress indicator (`X of Y submitted`) with animated progress bar.
  - Search, status filtering (`All`, `Pending`, `Overdue`, `Submitted`), and due-date sorting.
- **Admin (Professor) Dashboard**:
  - View only assignments created by the logged-in professor.
  - Create, edit, and delete assignments with Google Drive links.
  - Assign to **All Students** or **Selected Students**.
  - View per-assignment class completion progress bar and expandable per-student submission status (`Submitted` / `Not Submitted`).
- **General**:
  - Responsive mobile drawer & desktop sidebar layout.
  - Dark mode toggle persisted in `localStorage`.
  - Loading, error, and empty states, plus a **Reset Demo Data** action in the sidebar.

## Getting Started

```bash
npm install
npm run dev
```

## Build & Type Check

```bash
npx tsc --noEmit
npm run build
```
