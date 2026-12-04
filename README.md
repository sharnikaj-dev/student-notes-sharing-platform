# EduNotes AI — Student Notes Sharing Platform

A mobile-first, full-stack academic notes sharing and AI study platform built with React, TypeScript, Tailwind CSS, Express, and the Google Gemini API.

## Features

- **Notes Library & Search:** Browse peer lecture notes by subject (`Computer Science`, `Mathematics`, `Physics`, `Chemistry`, `Biology`, `History`, `Literature`, `Business`) or filter by title, description, tags, and author.
- **PDF & Text Upload:** Upload `.txt`/`.md` files directly or `.pdf` documents (automatically extracted into structured study notes using Gemini), or paste lecture text manually.
- **Mobile-First Study Reader:** Switch smoothly between the Note Reader (light/sepia/dark themes, adjustable text size, in-note search, tap-to-ask AI) and the AI Workspace on mobile, or view both side-by-side on desktop.
- **Gemini AI Study Tools:**
  - **Study Guide:** Structured Markdown summaries with key formulas and revision points.
  - **Flashcards:** Interactive active-recall cards with optional hints.
  - **Practice Quiz:** Auto-graded 3-question multiple-choice quizzes with explanations.
  - **AI Tutor:** Grounded Q&A chat referencing the active note.
- **Persistent Accounts & Library:** Salted `scrypt` password hashing, HMAC-signed Bearer session tokens, persistent file storage (`data/store.json`), note ratings, and author note deletion.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Gemini API key:
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   ```
3. Run in development mode:
   ```bash
   npm run dev
   ```
4. Build and run in production mode:
   ```bash
   npm run build
   npm start
   ```

## Hosting Online

This project runs as a single Node.js + Express server on `process.env.PORT` (default `3000`) serving the built Vite frontend from `dist/`:

- **Build command:** `npm install && npm run build`
- **Start command:** `npm start`
- **Required environment variable:** `GEMINI_API_KEY` (and optional `SESSION_SECRET`)
