import crypto from "crypto";
import dotenv from "dotenv";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import fs from "fs";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config({ override: true });

const AI_MODEL = "gemini-4-hydrogen";
const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString("hex");

type CategoryType =
  | "computer-science"
  | "mathematics"
  | "physics"
  | "chemistry"
  | "biology"
  | "history"
  | "literature"
  | "business";

type FileType = "pdf" | "doc" | "txt" | "ppt";

interface StoredUser {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  role: "student" | "instructor";
  bio: string;
  joinedDate: string;
}

interface PublicUser {
  id: string;
  username: string;
  email: string;
  role: "student" | "instructor";
  bio: string;
  joinedDate: string;
}

interface StoredNote {
  id: string;
  title: string;
  description: string;
  category: CategoryType;
  author: string;
  authorId: string;
  uploadDate: string;
  fileSize: string;
  fileType: FileType;
  downloads: number;
  views: number;
  rating: number;
  ratingCount: number;
  ratingsByUser: Record<string, number>;
  content: string;
  tags: string[];
}

interface StoreData {
  users: StoredUser[];
  notes: StoredNote[];
}

interface AuthenticatedRequest extends Request {
  user?: PublicUser;
}

const VALID_CATEGORIES = new Set<CategoryType>([
  "computer-science",
  "mathematics",
  "physics",
  "chemistry",
  "biology",
  "history",
  "literature",
  "business",
]);

const VALID_FILE_TYPES = new Set<FileType>(["pdf", "doc", "txt", "ppt"]);

const DEFAULT_NOTES: StoredNote[] = [
  {
    id: "note-1",
    title: "Binary Search Trees (BST) - Operations and Complexity",
    description:
      "Detailed walkthrough of search, insertion, and deletion in a Binary Search Tree, including recursive logic and best/average/worst-case complexity bounds.",
    category: "computer-science",
    author: "Prof. Alexander",
    authorId: "seed-instructor-1",
    uploadDate: "May 28, 2026",
    fileSize: "128 KB",
    fileType: "pdf",
    downloads: 45,
    views: 132,
    rating: 4.8,
    ratingCount: 12,
    ratingsByUser: {},
    tags: ["algorithms", "data-structures", "trees"],
    content: `BINARY SEARCH TREE (BST) - CORE LESSON NOTES

1. DEFINITION
A Binary Search Tree is a node-based binary tree data structure with these invariants:
- The left subtree of a node contains only nodes with keys strictly less than the node's key.
- The right subtree of a node contains only nodes with keys strictly greater than the node's key.
- Both left and right subtrees must themselves be valid Binary Search Trees.
- No duplicate keys are allowed in the standard definition.

2. SEARCH OPERATION
To search for a target key in a BST, compare it with the current root:
- If key == root.val, return the node.
- If key > root.val, recur into root.right.
- If key < root.val, recur into root.left.
Time Complexity:
- Best Case: O(1) when the target key sits at the root.
- Average Case: O(log N) for balanced trees of N nodes.
- Worst Case: O(N) when the tree degenerates into a linked list (skewed input order).

3. INSERTION OPERATION
Insertion traces from the root until reaching a NULL child pointer:
- Compare insertKey with root.val.
- If insertKey < root.val: traverse left.
- If insertKey > root.val: traverse right.
- Instantiate the new leaf node at the empty NULL slot.
Time Complexity: O(log N) average, O(N) worst case.

4. IN-ORDER TRAVERSAL PROPERTY
Visiting Left -> Root -> Right on any valid BST yields all stored keys in strictly ascending sorted order.`,
  },
  {
    id: "note-2",
    title: "Vector Calculus: Line Integrals & Green's Theorem",
    description:
      "Study sheet covering conservative vector fields, potential functions, path independence, and converting closed-loop line integrals into double integrals.",
    category: "mathematics",
    author: "Sarah Jenkins",
    authorId: "seed-student-2",
    uploadDate: "June 01, 2026",
    fileSize: "245 KB",
    fileType: "pdf",
    downloads: 23,
    views: 89,
    rating: 4.9,
    ratingCount: 9,
    ratingsByUser: {},
    tags: ["calculus", "vector-fields", "greens-theorem"],
    content: `VECTOR CALCULUS STUDY NOTES - LINE INTEGRALS & GREEN'S THEOREM

1. CONSERVATIVE VECTOR FIELDS
A vector field F = <P, Q> is conservative if there exists a scalar potential function f such that F = grad(f).
Component Test in 2D (on a simply connected open domain):
dP/dy = dQ/dx

Path Independence:
The line integral of F along curve C depends only on the endpoints, never the intermediate path, if and only if F is conservative.
Consequently, the circulation integral of a conservative field around any closed loop C is exactly 0.

2. GREEN'S THEOREM
Green's Theorem connects a counterclockwise line integral around a piecewise-smooth simple closed curve C to a double integral over the interior plane region D bounded by C:

Integral_C (P dx + Q dy) = DoubleIntegral_D (dQ/dx - dP/dy) dA

Key Applications:
- Replacing complicated boundary parameterizations with straightforward rectangular or polar area integrals.
- Computing planar area using A = (1/2) * Integral_C (x dy - y dx).`,
  },
  {
    id: "note-3",
    title: "Organic Chemistry: Carbonyl Addition Reactions",
    description:
      "Concise reaction mechanism guide reviewing nucleophilic additions (Grignard reagents, hemiacetals, acetals, and imines) on aldehydes and ketones.",
    category: "chemistry",
    author: "Elena Petrova",
    authorId: "seed-instructor-3",
    uploadDate: "June 04, 2026",
    fileSize: "89 KB",
    fileType: "txt",
    downloads: 12,
    views: 43,
    rating: 4.6,
    ratingCount: 5,
    ratingsByUser: {},
    tags: ["organic", "carbonyls", "mechanisms"],
    content: `ORGANIC CHEMISTRY - CARBONYL ADDITION MECHANISMS

I. POLARITY OF THE CARBONYL GROUP
The C=O bond is strongly polarized because oxygen is significantly more electronegative than carbon.
- The carbonyl carbon carries a partial positive charge (delta+) and acts as an electrophile.
- The carbonyl oxygen carries a partial negative charge (delta-) and acts as a weak nucleophile / hydrogen-bond acceptor.

II. GENERAL NUCLEOPHILIC ADDITION MECHANISM
Step 1: Nucleophile attacks the electrophilic carbonyl carbon at the Burgi-Dunitz angle (~107 degrees). The pi bond electrons shift onto oxygen, forming a tetrahedral alkoxide intermediate.
Step 2: Protonation of the alkoxide intermediate yields the neutral alcohol product.

III. KEY REACTIONS
- Grignard Reagents (R-MgX): Form new C-C bonds. Strongly basic, so anhydrous conditions (dry ether or THF) are mandatory. Aldehydes give secondary alcohols; ketones give tertiary alcohols.
- Hemiacetal & Acetal Formation: Acid-catalyzed reversible addition of alcohols (R-OH). Two equivalents of alcohol convert aldehydes or ketones into protecting-group acetals.
- Imine Formation: Primary amines (R-NH2) react with aldehydes/ketones under mild acid catalysis (pH 4-5) to form C=N imines with loss of H2O.`,
  },
];

function ensureStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: StoreData = { users: [], notes: DEFAULT_NOTES };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      notes: Array.isArray(parsed.notes) && parsed.notes.length > 0 ? parsed.notes : DEFAULT_NOTES,
    };
  } catch {
    return { users: [], notes: DEFAULT_NOTES };
  }
}

let store: StoreData = ensureStore();

function persistStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), "utf8");
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function signSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ userId, exp: Date.now() + SESSION_TTL_MS }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      userId?: string;
      exp?: number;
    };
    if (!decoded.userId || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return decoded.userId;
  } catch {
    return null;
  }
}

function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    bio: user.bio,
    joinedDate: user.joinedDate,
  };
}

function toPublicNote(note: StoredNote) {
  const { ratingsByUser: _ignored, ...rest } = note;
  return rest;
}

function getAuthenticatedUser(req: Request): PublicUser | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  const userId = verifySessionToken(token);
  if (!userId) return null;
  const found = store.users.find((u) => u.id === userId);
  return found ? toPublicUser(found) : null;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: "Please sign in to perform this action." });
    return;
  }
  req.user = user;
  next();
}

let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      throw new Error(
        "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to your environment variables to enable AI study tools."
      );
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

async function generateContentWithRetry(
  params: Parameters<GoogleGenAI["models"]["generateContent"]>[0],
  maxRetries = 2,
  initialDelay = 1000
) {
  let attempt = 0;
  let delay = initialDelay;
  while (true) {
    try {
      const client = getGeminiClient();
      return await client.models.generateContent(params);
    } catch (err: unknown) {
      attempt++;
      const errObj = err as { message?: string; status?: number; code?: number };
      const message = errObj?.message || "";
      const statusCode = errObj?.status || errObj?.code;
      const isTransient =
        statusCode === 503 ||
        statusCode === 429 ||
        message.includes("503") ||
        message.includes("UNAVAILABLE");
      if (isTransient && attempt <= maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 1.5;
        continue;
      }
      throw err;
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "8mb" }));

  // --- HEALTH ---
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // --- AUTH ---
  app.post("/api/auth/register", (req, res) => {
    const rawUsername = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const rawPassword = typeof req.body?.password === "string" ? req.body.password : "";
    const rawRole = req.body?.role === "instructor" ? "instructor" : "student";
    const rawBio = typeof req.body?.bio === "string" ? req.body.bio.trim().slice(0, 300) : "";

    if (rawUsername.length < 2 || rawUsername.length > 40) {
      return res.status(400).json({ error: "Username must be between 2 and 40 characters." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (rawPassword.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters long." });
    }

    const exists = store.users.find(
      (u) => u.email.toLowerCase() === rawEmail || u.username.toLowerCase() === rawUsername.toLowerCase()
    );
    if (exists) {
      return res.status(409).json({ error: "An account with that email or username already exists." });
    }

    const newUser: StoredUser = {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      username: rawUsername,
      email: rawEmail,
      passwordHash: hashPassword(rawPassword),
      role: rawRole,
      bio: rawBio,
      joinedDate: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    };

    store.users.push(newUser);
    persistStore();

    const token = signSessionToken(newUser.id);
    return res.status(201).json({
      user: toPublicUser(newUser),
      token,
    });
  });

  app.post("/api/auth/login", (req, res) => {
    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const rawPassword = typeof req.body?.password === "string" ? req.body.password : "";

    if (!rawEmail || !rawPassword) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = store.users.find((u) => u.email.toLowerCase() === rawEmail);
    if (!user || !verifyPassword(rawPassword, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = signSessionToken(user.id);
    return res.json({
      user: toPublicUser(user),
      token,
    });
  });

  app.get("/api/auth/me", requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  // --- NOTES ---
  app.get("/api/notes", (_req, res) => {
    res.json(store.notes.map(toPublicNote));
  });

  app.post("/api/notes/extract-file", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const base64Data = typeof req.body?.base64Data === "string" ? req.body.base64Data : "";
      const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType : "application/pdf";
      const fileName = typeof req.body?.fileName === "string" ? req.body.fileName : "document.pdf";

      if (!base64Data || base64Data.length > 7_000_000) {
        return res.status(400).json({ error: "Please upload a PDF smaller than 5 MB." });
      }
      if (mimeType !== "application/pdf") {
        return res.status(400).json({ error: "Automatic extraction currently supports PDF files and plain text files." });
      }

      const response = await generateContentWithRetry({
        model: AI_MODEL,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: "application/pdf",
                data: base64Data,
              },
            },
            {
              text: `Extract and transcribe the full educational content from this study document ("${fileName}") as clean, structured plain-text study notes with clear headings, formulas, and bullet points. Preserve all technical terms, equations, and definitions accurately without summarizing away important details.`,
            },
          ],
        },
      });

      const extractedText = (response.text || "").trim();
      if (!extractedText) {
        return res.status(422).json({ error: "No readable text could be extracted from this PDF." });
      }
      return res.json({ content: extractedText });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to extract PDF content.";
      return res.status(500).json({ error: message });
    }
  });

  app.post("/api/notes", requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const title = typeof req.body?.title === "string" ? req.body.title.trim().slice(0, 140) : "";
    const description =
      typeof req.body?.description === "string"
        ? req.body.description.trim().slice(0, 400)
        : "";
    const category = req.body?.category as CategoryType;
    const fileType = (VALID_FILE_TYPES.has(req.body?.fileType) ? req.body.fileType : "pdf") as FileType;
    const content = typeof req.body?.content === "string" ? req.body.content.trim().slice(0, 100_000) : "";
    const rawTags: unknown[] = Array.isArray(req.body?.tags) ? req.body.tags : [];

    if (!title || title.length < 3) {
      return res.status(400).json({ error: "Please enter a descriptive note title (at least 3 characters)." });
    }
    if (!VALID_CATEGORIES.has(category)) {
      return res.status(400).json({ error: "Please select a valid academic subject category." });
    }
    if (!content || content.length < 20) {
      return res.status(400).json({ error: "Please include at least 20 characters of note content." });
    }

    const tags = rawTags
      .filter((t): t is string => typeof t === "string")
      .map((t) => t.trim().toLowerCase().replace(/^#/, ""))
      .filter(Boolean)
      .slice(0, 5);

    const bytes = Buffer.byteLength(content, "utf8");
    const fileSize = bytes >= 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${bytes} B`;

    const newNote: StoredNote = {
      id: `note-${crypto.randomUUID().slice(0, 8)}`,
      title,
      description: description || `${title} — shared study notes.`,
      category,
      author: user.username,
      authorId: user.id,
      uploadDate: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      fileSize,
      fileType,
      downloads: 0,
      views: 0,
      rating: 0,
      ratingCount: 0,
      ratingsByUser: {},
      tags: tags.length > 0 ? tags : [category],
      content,
    };

    store.notes.unshift(newNote);
    persistStore();

    return res.status(201).json({
      message: "Note published to the catalog.",
      note: toPublicNote(newNote),
    });
  });

  app.delete("/api/notes/:id", requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const idx = store.notes.findIndex((n) => n.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: "Note not found." });
    }
    if (store.notes[idx].authorId !== user.id) {
      return res.status(403).json({ error: "You can only delete notes that you uploaded." });
    }
    store.notes.splice(idx, 1);
    persistStore();
    return res.json({ success: true });
  });

  app.post("/api/notes/:id/action", (req, res) => {
    const note = store.notes.find((n) => n.id === req.params.id);
    if (!note) {
      return res.status(404).json({ error: "Note not found." });
    }
    const actionType = req.body?.type;
    if (actionType === "view") note.views += 1;
    else if (actionType === "download") note.downloads += 1;
    else return res.status(400).json({ error: "Invalid action type." });

    persistStore();
    return res.json({ success: true, downloads: note.downloads, views: note.views });
  });

  app.post("/api/notes/:id/rate", requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const note = store.notes.find((n) => n.id === req.params.id);
    if (!note) {
      return res.status(404).json({ error: "Note not found." });
    }
    const score = Number(req.body?.rating);
    if (!Number.isInteger(score) || score < 1 || score > 5) {
      return res.status(400).json({ error: "Rating must be a whole number from 1 to 5." });
    }

    const previousUserRating = note.ratingsByUser[user.id];
    const currentTotal = note.rating * note.ratingCount;
    if (previousUserRating !== undefined) {
      const nextTotal = currentTotal - previousUserRating + score;
      note.rating = Number((nextTotal / Math.max(1, note.ratingCount)).toFixed(1));
    } else {
      note.ratingCount += 1;
      note.rating = Number(((currentTotal + score) / note.ratingCount).toFixed(1));
    }
    note.ratingsByUser[user.id] = score;
    persistStore();

    return res.json({ success: true, rating: note.rating, ratingCount: note.ratingCount });
  });

  // --- AI STUDY TOOLS (SERVER-SIDE GEMINI) ---
  app.post("/api/notes/:id/ai-summary", async (req, res) => {
    try {
      const note = store.notes.find((n) => n.id === req.params.id);
      if (!note) return res.status(404).json({ error: "Note not found in catalog." });

      const response = await generateContentWithRetry({
        model: AI_MODEL,
        contents: `Generate a clear, well-structured Academic Study Guide in Markdown based strictly on these lecture notes:

Include:
- **Core Concepts & Formulas** (highlight key terms and formulas cleanly)
- **Essential Definitions**
- **Rapid Revision Takeaways** (3 concise bullet points)

NOTE CONTENT:
${note.content}`,
        config: {
          systemInstruction:
            "You are a focused university tutor. Write concise, well-formatted Markdown study guides grounded in the provided notes.",
        },
      });

      return res.json({ summary: response.text || "" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to generate study guide.";
      return res.status(500).json({ error: message });
    }
  });

  app.post("/api/notes/:id/ai-flashcards", async (req, res) => {
    try {
      const note = store.notes.find((n) => n.id === req.params.id);
      if (!note) return res.status(404).json({ error: "Note not found." });

      const response = await generateContentWithRetry({
        model: AI_MODEL,
        contents: `Extract 5 active-recall study flashcards covering key definitions, formulas, and concepts from the following note:\n\n${note.content}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            description: "List of 5 active-recall study flashcards",
            items: {
              type: Type.OBJECT,
              properties: {
                front: { type: Type.STRING, description: "Concise question or term on the front." },
                back: { type: Type.STRING, description: "Accurate answer or definition on the back." },
                hint: { type: Type.STRING, description: "Optional short memory clue." },
              },
              required: ["front", "back"],
            },
          },
        },
      });

      const flashcards = JSON.parse((response.text || "[]").trim());
      return res.json({ flashcards });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to generate flashcards.";
      return res.status(500).json({ error: message });
    }
  });

  app.post("/api/notes/:id/ai-quiz", async (req, res) => {
    try {
      const note = store.notes.find((n) => n.id === req.params.id);
      if (!note) return res.status(404).json({ error: "Note not found." });

      const response = await generateContentWithRetry({
        model: AI_MODEL,
        contents: `Create a 3-question multiple-choice quiz testing comprehension of the core concepts in this study note:\n\n${note.content}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            description: "List of 3 multiple-choice quiz questions",
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                question: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Exactly 4 distinct answer choices.",
                },
                answerIndex: {
                  type: Type.INTEGER,
                  description: "0-based index of the single correct option.",
                },
                explanation: {
                  type: Type.STRING,
                  description: "Concise explanation referencing the note material.",
                },
              },
              required: ["id", "question", "options", "answerIndex", "explanation"],
            },
          },
        },
      });

      const quiz = JSON.parse((response.text || "[]").trim());
      return res.json({ quiz });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to generate quiz.";
      return res.status(500).json({ error: message });
    }
  });

  app.post("/api/notes/:id/ai-chat", async (req, res) => {
    try {
      const note = store.notes.find((n) => n.id === req.params.id);
      if (!note) return res.status(404).json({ error: "Note not found." });

      const userMessage = typeof req.body?.userMessage === "string" ? req.body.userMessage.trim().slice(0, 2000) : "";
      const rawMessages: unknown[] = Array.isArray(req.body?.messages) ? req.body.messages : [];
      if (!userMessage) {
        return res.status(400).json({ error: "Please enter a question for the tutor." });
      }

      const history = rawMessages
        .slice(-6)
        .filter(
          (m): m is { sender: string; text: string } =>
            typeof m === "object" &&
            m !== null &&
            typeof (m as { text?: unknown }).text === "string"
        )
        .map((m) => ({
          role: m.sender === "user" ? "user" : "model",
          parts: [{ text: m.text.slice(0, 2000) }],
        }));

      const response = await generateContentWithRetry({
        model: AI_MODEL,
        contents: [
          ...history,
          {
            role: "user",
            parts: [{ text: userMessage }],
          },
        ],
        config: {
          systemInstruction: `You are a concise, encouraging academic tutor answering questions grounded in this study note:\n\n${note.content}\n\nCite exact formulas or terms from the note when helpful. If the question goes beyond the note, briefly answer or guide the student back to the note's core concepts.`,
        },
      });

      return res.json({ text: response.text || "" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to reach tutor assistant.";
      return res.status(500).json({ error: message });
    }
  });

  // --- VITE / STATIC SERVING ---
  const isProduction = process.env.NODE_ENV === "production";
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`EduNotes AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
