# EduNova — AI Student Notes Sharing Platform

EduNova is a full-stack academic notes sharing and AI study platform built with React, TypeScript, Tailwind CSS v4, Express, and the Google Gemini API.

Students can share lecture notes, organize their library, and turn their own material into study guides, flashcards, practice quizzes, exam questions, personalized study plans, and grounded AI tutor conversations.

## Features

- **EduNova Design System:** Centralized brand tokens in `src/index.css` (Navy `#16284c`, Charcoal `#2c2830`, Amber `#ffb547`, Cream `#F5F0E8`), responsive layouts for mobile, tablet, and desktop, accessible cards, pills, buttons, skeletons, and empty states.
- **Landing & Authentication:** Branded landing page with real library counts and featured notes; login/registration with salted `scrypt` password hashing and HMAC-signed Bearer session tokens.
- **Notes Library:** Full-text search across title, description, content, tags, and author; filters by category, semester, department, and bookmarks; sorting by newest, popularity, and rating; star ratings and bookmarking.
- **Note Upload & Reader:** Upload `.txt`/`.md`, paste lecture text, or upload `.pdf` files (extracted into structured notes using Gemini on the backend). Reader includes light/sepia/dark themes, adjustable font size, in-note search, pagination controls, downloads, and select-text-to-ask-AI.
- **Gemini AI Study Workspace (grounded in the active note):**
  - **Study Guide:** Structured Markdown summary with core concepts, definitions, formulas, and exam-focused revision points.
  - **Flashcards:** Interactive active-recall cards with hints; sets can be saved to your account for later review.
  - **Practice Quiz:** Auto-graded multiple-choice quiz with explanations; results can be saved to your quiz history.
  - **Important Questions:** Exam-focused questions derived from the note.
  - **Study Plan:** Customizable day count and daily minutes plan based on the note content.
  - **AI Tutor:** Context-aware Q&A chat referencing the note, including highlighted passages from the reader.
- **Personal Dashboard & Productivity:** Real database-backed study stats, daily streak, study goal progress, planner tasks, achievements, recently viewed notes, personalized recommendations, private personal notes, saved flashcard sets, and quiz history.
- **Profile & Administration:** Account profile with real upload/view/download/rating stats, authored notes, bookmarked notes, and author note deletion. Admin accounts (provisioned in `data/store.json`) get an overview of platform totals and top notes.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure your Gemini API key:
   ```env
   GEMINI_API_KEY="your_gemini_api_key_here"
   ```
3. Run in development mode (Express API + Vite middleware on one port):
   ```bash
   npm run dev
   ```
4. Build and run in production mode:
   ```bash
   npm run build
   npm start
   ```
5. Type-check:
   ```bash
   npm run lint
   ```

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for AI features & PDF extraction) | — | Google Gemini API key. Read **only** on the Express backend; never shipped to the browser. |
| `GEMINI_MODEL` | No | `gemini-3.1-flash-lite` | Gemini model ID used for generation. |
| `SESSION_SECRET` | No | Random 32-byte value per boot | Secret for signing HMAC session tokens. Set a stable, long random value in production so sessions survive restarts. |
| `PORT` | No | `3000` | Port for the single Express server. |
| `NODE_ENV` | No | — | Set to `production` to serve the built frontend from `dist/`. |

## Data Storage

Notes, users, and per-user study data (streaks, goals, bookmarks, recently viewed notes, quiz history, saved flashcards, personal notes, planner tasks, achievements) are persisted in `data/store.json`. Legacy store files are normalized on load, so existing installations migrate automatically.

### Seed Course Library

The initial store ships with **53 notes**: 3 cross-subject samples plus a **50-note Operating Systems course library** (`os-note-01` … `os-note-50`, Semesters 3–6) covering OS structure, system calls, processes and threads, CPU scheduling, synchronization and deadlocks, memory management and virtual memory, file systems and storage, I/O and interrupts, protection and security, virtualization, boot/security, and multiprocessor/NUMA scheduling. Each lesson includes structured study content and a *Trusted sources* section referencing:

- Arpaci-Dusseau, *Operating Systems: Three Easy Pieces (OSTEP)* — https://pages.cs.wisc.edu/~remzi/OSTEP/
- MIT 6.S081 / xv6 book — https://pdos.csail.mit.edu/6.828/2024/xv6/book-riscv-rev4.pdf
- Linux Kernel Documentation — https://docs.kernel.org/
- Linux man-pages (syscalls, POSIX) — https://man7.org/linux/man-pages/man2/syscalls.2.html
- Silberschatz, Galvin & Gagne, *Operating System Concepts*
- Bryant & O'Hallaron, *Computer Systems: A Programmer's Perspective* — https://www.cs.cmu.edu/~213/
- OWASP Password Storage Cheat Sheet, NIST SP 800-63B, UEFI/TPM specifications

The seeded library gives the dashboard, notes catalog, filters, recommendations, and all Gemini study tools realistic course material to demonstrate with immediately.

## Hosting Online

This project runs as a single Node.js + Express server on `process.env.PORT` (default `3000`) serving the built Vite frontend from `dist/`:

- **Build command:** `npm install && npm run build`
- **Start command:** `npm start`
- **Required environment variable:** `GEMINI_API_KEY`

## Security Notes

- The Gemini API key is read from `process.env` on the server only; no API key is exposed in frontend code or bundled assets.
- Passwords are hashed with `scrypt` and a per-user random salt; session tokens are HMAC-signed and expire after 7 days.
- Public registration creates `student` or `instructor` accounts only; admin privileges must be provisioned directly in the data store.
