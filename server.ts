import crypto from "crypto";
import dotenv from "dotenv";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import fs from "fs";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const AI_MODEL = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString("hex");

type CategoryType =
  | "computer-science" | "mathematics" | "physics" | "chemistry"
  | "biology" | "history" | "literature" | "business";
type FileType = "pdf" | "doc" | "txt" | "ppt";
type UserRole = "student" | "instructor" | "admin";

interface StoredUser { id: string; username: string; email: string; passwordHash: string; role: UserRole; bio: string; joinedDate: string; }
interface PublicUser { id: string; username: string; email: string; role: UserRole; bio: string; joinedDate: string; }
interface StoredNote {
  id: string; title: string; description: string; category: CategoryType; author: string; authorId: string;
  uploadDate: string; uploadTimestamp: number; fileSize: string; fileType: FileType;
  downloads: number; views: number; rating: number; ratingCount: number; ratingsByUser: Record<string, number>;
  content: string; tags: string[]; semester?: string; department?: string;
}
interface QuizAttempt { id: string; noteId: string; noteTitle: string; score: number; total: number; completedAt: string; timestamp: number; }
interface PlannerTask { id: string; title: string; subject: string; dueDate: string; completed: boolean; createdAt: string; }
interface StudyGoal { dailyMinutesTarget: number; weeklyNotesTarget: number; }
interface UserStats {
  streakCount: number; lastStudyDate: string; studyMinutesToday: number; studyDate: string;
  goals: StudyGoal; bookmarks: string[]; recentlyViewed: { noteId: string; viewedAt: number }[];
  quizHistory: QuizAttempt[]; savedFlashcards: { id: string; noteId: string; noteTitle: string; cards: any[]; savedAt: string }[];
  plannerTasks: PlannerTask[]; achievements: string[];
  personalNotes: { id: string; title: string; content: string; updatedAt: string; noteId?: string }[];
  downloadedNoteIds: string[];
}
interface StoreData { users: StoredUser[]; notes: StoredNote[]; userStats: Record<string, UserStats>; }
interface AuthenticatedRequest extends Request { user?: PublicUser; }

const VALID_CATEGORIES = new Set<CategoryType>(["computer-science","mathematics","physics","chemistry","biology","history","literature","business"]);
const VALID_FILE_TYPES = new Set<FileType>(["pdf","doc","txt","ppt"]);

const DEFAULT_NOTES: StoredNote[] = [
  {
    id: "note-1", title: "Binary Search Trees (BST) - Operations and Complexity",
    description: "Detailed walkthrough of search, insertion, and deletion in a Binary Search Tree, including recursive logic and best/average/worst-case complexity bounds.",
    category: "computer-science", author: "Prof. Alexander", authorId: "seed-instructor-1",
    uploadDate: "May 28, 2026", uploadTimestamp: Date.parse("2026-05-28"), fileSize: "128 KB", fileType: "pdf",
    downloads: 45, views: 132, rating: 4.8, ratingCount: 12, ratingsByUser: {},
    tags: ["algorithms","data-structures","trees"], semester: "Semester 3", department: "CSE",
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
Visiting Left -> Root -> Right on any valid BST yields all stored keys in strictly ascending sorted order.`
  },
  {
    id: "note-2", title: "Vector Calculus: Line Integrals & Green's Theorem",
    description: "Study sheet covering conservative vector fields, potential functions, path independence, and converting closed-loop line integrals into double integrals.",
    category: "mathematics", author: "Sarah Jenkins", authorId: "seed-student-2",
    uploadDate: "June 01, 2026", uploadTimestamp: Date.parse("2026-06-01"), fileSize: "245 KB", fileType: "pdf",
    downloads: 23, views: 89, rating: 4.9, ratingCount: 9, ratingsByUser: {},
    tags: ["calculus","vector-fields","greens-theorem"], semester: "Semester 2", department: "Mathematics",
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
- Computing planar area using A = (1/2) * Integral_C (x dy - y dx).`
  },
  {
    id: "note-3", title: "Organic Chemistry: Carbonyl Addition Reactions",
    description: "Concise reaction mechanism guide reviewing nucleophilic additions (Grignard reagents, hemiacetals, acetals, and imines) on aldehydes and ketones.",
    category: "chemistry", author: "Elena Petrova", authorId: "seed-instructor-3",
    uploadDate: "June 04, 2026", uploadTimestamp: Date.parse("2026-06-04"), fileSize: "89 KB", fileType: "txt",
    downloads: 12, views: 43, rating: 4.6, ratingCount: 5, ratingsByUser: {},
    tags: ["organic","carbonyls","mechanisms"], semester: "Semester 4", department: "Chemistry",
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
- Imine Formation: Primary amines (R-NH2) react with aldehydes/ketones under mild acid catalysis (pH 4-5) to form C=N imines with loss of H2O.`
  }
];

function defaultStats(): UserStats {
  return { streakCount:0,lastStudyDate:"",studyMinutesToday:0,studyDate:"",goals:{dailyMinutesTarget:30,weeklyNotesTarget:3},bookmarks:[],recentlyViewed:[],quizHistory:[],savedFlashcards:[],plannerTasks:[],achievements:[],personalNotes:[],downloadedNoteIds:[] };
}

function ensureStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    const initial: StoreData = { users: [], notes: DEFAULT_NOTES, userStats: {} };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const notes = (Array.isArray(parsed.notes) && parsed.notes.length > 0 ? parsed.notes : DEFAULT_NOTES).map((n: any) => ({
      ...n,
      uploadTimestamp: n.uploadTimestamp || Date.parse(n.uploadDate) || Date.now(),
      semester: n.semester || "",
      department: n.department || "",
    }));
    return { users: Array.isArray(parsed.users) ? parsed.users : [], notes, userStats: parsed.userStats && typeof parsed.userStats === "object" ? parsed.userStats : {} };
  } catch {
    return { users: [], notes: DEFAULT_NOTES, userStats: {} };
  }
}
let store: StoreData = ensureStore();

function persistStore(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), "utf8");
  fs.renameSync(tmpPath, STORE_PATH);
}
function getStats(userId: string): UserStats {
  if (!store.userStats[userId]) store.userStats[userId] = defaultStats();
  const s = store.userStats[userId];
  s.bookmarks ||= []; s.recentlyViewed ||= []; s.quizHistory ||= []; s.savedFlashcards ||= []; s.plannerTasks ||= []; s.achievements ||= []; s.personalNotes ||= []; s.downloadedNoteIds ||= []; s.goals ||= { dailyMinutesTarget: 30, weeklyNotesTarget: 3 };
  return s;
}
function todayKey(): string { return new Date().toISOString().slice(0,10); }
function diffDays(a: string,b: string): number { return Math.round((Date.parse(b+"T00:00:00Z")-Date.parse(a+"T00:00:00Z"))/86400000); }
function awardAchievements(userId: string) {
  const stats = getStats(userId);
  const userNotes = store.notes.filter(n=>n.authorId===userId).length;
  const badges: [string, boolean][] = [
    ["first-upload", userNotes>=1], ["five-uploads", userNotes>=5], ["first-bookmark", stats.bookmarks.length>=1],
    ["quiz-starter", stats.quizHistory.length>=1], ["quiz-ace", stats.quizHistory.some(q=>q.total>0 && q.score/q.total>=0.8)],
    ["streak-3", stats.streakCount>=3], ["streak-7", stats.streakCount>=7], ["planner", stats.plannerTasks.length>=1],
  ];
  for (const [badge,ok] of badges) if (ok && !stats.achievements.includes(badge)) stats.achievements.push(badge);
}
function recordStudyActivity(userId: string, minutes = 2) {
  const stats = getStats(userId); const today = todayKey();
  if (stats.studyDate !== today) { stats.studyDate = today; stats.studyMinutesToday = 0; }
  stats.studyMinutesToday += minutes;
  if (stats.lastStudyDate !== today) {
    if (stats.lastStudyDate && diffDays(stats.lastStudyDate, today) === 1) stats.streakCount += 1;
    else stats.streakCount = 1;
    stats.lastStudyDate = today;
  }
  awardAchievements(userId);
}
function hashPassword(password: string): string { const salt = crypto.randomBytes(16).toString("hex"); const derived = crypto.scryptSync(password, salt, 64).toString("hex"); return `${salt}:${derived}`; }
function verifyPassword(password: string, storedHash: string): boolean { const parts = storedHash.split(":"); if (parts.length!==2) return false; const [salt,keyHex]=parts; if(!salt||!keyHex) return false; const expected=Buffer.from(keyHex,"hex"); const actual=crypto.scryptSync(password,salt,64); if(expected.length!==actual.length) return false; return crypto.timingSafeEqual(expected,actual); }
function signSessionToken(userId: string): string { const payload=Buffer.from(JSON.stringify({userId,exp:Date.now()+SESSION_TTL_MS}),"utf8").toString("base64url"); const sig=crypto.createHmac("sha256",SESSION_SECRET).update(payload).digest("base64url"); return `${payload}.${sig}`; }
function verifySessionToken(token: string): string | null { const parts=token.split("."); if(parts.length!==2) return null; const [payload,sig]=parts; if(!payload||!sig) return null; const expectedSig=crypto.createHmac("sha256",SESSION_SECRET).update(payload).digest("base64url"); const sigBuf=Buffer.from(sig); const expectedBuf=Buffer.from(expectedSig); if(sigBuf.length!==expectedBuf.length) return null; if(!crypto.timingSafeEqual(sigBuf,expectedBuf)) return null; try { const decoded=JSON.parse(Buffer.from(payload,"base64url").toString("utf8")) as {userId?:string;exp?:number}; if(!decoded.userId||!decoded.exp||decoded.exp<Date.now()) return null; return decoded.userId; } catch { return null; } }
function toPublicUser(user: StoredUser): PublicUser { return { id:user.id, username:user.username, email:user.email, role:user.role, bio:user.bio, joinedDate:user.joinedDate }; }
function toPublicNote(note: StoredNote) { const { ratingsByUser: _i, ...rest } = note; return rest; }
function getAuthenticatedUser(req: Request): PublicUser | null { const authHeader=req.headers.authorization; if(!authHeader||!authHeader.startsWith("Bearer ")) return null; const token=authHeader.slice(7).trim(); const userId=verifySessionToken(token); if(!userId) return null; const found=store.users.find(u=>u.id===userId); return found?toPublicUser(found):null; }
function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void { const user=getAuthenticatedUser(req); if(!user){ res.status(401).json({error:"Please sign in to perform this action."}); return; } req.user=user; next(); }

let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") throw new Error("GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to your environment variables to enable AI study tools.");
    aiClient = new GoogleGenAI({ apiKey, httpOptions: { timeout: 30000, retryOptions: { attempts: 1, maxDelay: 4 } } });
  }
  return aiClient;
}
async function generateContentWithRetry(params: Parameters<GoogleGenAI["models"]["generateContent"]>[0], maxRetries=3, initialDelay=1500) {
  let attempt=0; let delay=initialDelay;
  while (true) {
    try { return await getGeminiClient().models.generateContent(params); }
    catch (err:any) { attempt++; const msg=err?.message||""; const code=err?.status||err?.code; const transient = code===503||code===429||msg.includes("503")||msg.includes("UNAVAILABLE"); if (transient && attempt<=maxRetries){ await new Promise(r=>setTimeout(r,delay)); delay*=1.5; continue; } throw err; }
  }
}
function safeJsonParse<T>(text: string, fallback: T): T { try { return JSON.parse(text) as T; } catch { return fallback; } }
function noteSnippet(note: StoredNote, max=12000) { return note.content.slice(0, max); }

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "8mb" }));
  app.get("/api/health", (_req,res)=>res.json({ok:true}));

  // AUTH
  app.post("/api/auth/register", (req,res)=>{
    const rawUsername = typeof req.body?.username==="string"?req.body.username.trim():"";
    const rawEmail = typeof req.body?.email==="string"?req.body.email.trim().toLowerCase():"";
    const rawPassword = typeof req.body?.password==="string"?req.body.password:"";
    const rawRole = (["student","instructor"].includes(req.body?.role)?req.body.role:"student") as UserRole;
    const rawBio = typeof req.body?.bio==="string"?req.body.bio.trim().slice(0,300):"";
    if (rawUsername.length<2||rawUsername.length>40) return res.status(400).json({error:"Username must be between 2 and 40 characters."});
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) return res.status(400).json({error:"Please enter a valid email address."});
    if (rawPassword.length<6) return res.status(400).json({error:"Password must be at least 6 characters long."});
    const exists = store.users.find(u=>u.email.toLowerCase()===rawEmail || u.username.toLowerCase()===rawUsername.toLowerCase());
    if (exists) return res.status(409).json({error:"An account with that email or username already exists."});
    const newUser: StoredUser = { id:`user-${crypto.randomUUID().slice(0,8)}`, username:rawUsername, email:rawEmail, passwordHash:hashPassword(rawPassword), role:rawRole, bio:rawBio, joinedDate:new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}) };
    store.users.push(newUser); getStats(newUser.id); persistStore();
    const token = signSessionToken(newUser.id);
    return res.status(201).json({user:toPublicUser(newUser), token});
  });
  app.post("/api/auth/login",(req,res)=>{
    const rawEmail = typeof req.body?.email==="string"?req.body.email.trim().toLowerCase():"";
    const rawPassword = typeof req.body?.password==="string"?req.body.password:"";
    if (!rawEmail || !rawPassword) return res.status(400).json({error:"Email and password are required."});
    const user = store.users.find(u=>u.email.toLowerCase()===rawEmail);
    if (!user || !verifyPassword(rawPassword,user.passwordHash)) return res.status(401).json({error:"Invalid email or password."});
    recordStudyActivity(user.id,1); persistStore();
    return res.json({user:toPublicUser(user), token:signSessionToken(user.id)});
  });
  app.get("/api/auth/me", requireAuth, (req:AuthenticatedRequest,res)=>res.json({user:req.user}));

  // NOTES
  app.get("/api/notes", (req,res)=>{
    const user=getAuthenticatedUser(req);
    res.json(store.notes.map(n=>({...toPublicNote(n), ...(user && n.ratingsByUser[user.id] ? {myRating:n.ratingsByUser[user.id]} : {})})));
  });

  app.post("/api/notes/extract-file", requireAuth, async (req:AuthenticatedRequest,res)=>{
    try {
      const base64Data = typeof req.body?.base64Data==="string"?req.body.base64Data:"";
      const mimeType = typeof req.body?.mimeType==="string"?req.body.mimeType:"application/pdf";
      const fileName = typeof req.body?.fileName==="string"?req.body.fileName:"document.pdf";
      if (!base64Data || base64Data.length>7_000_000) return res.status(400).json({error:"Please upload a PDF smaller than 5 MB."});
      if (mimeType!=="application/pdf") return res.status(400).json({error:"Automatic extraction currently supports PDF files and plain text files."});
      const response = await generateContentWithRetry({ model: AI_MODEL, contents: { parts: [
        { inlineData: { mimeType:"application/pdf", data: base64Data } },
        { text: `Extract and transcribe the full educational content from this study document ("${fileName}") as clean, structured plain-text study notes with clear headings, formulas, and bullet points. Preserve all technical terms, equations, and definitions accurately without summarizing away important details.` }
      ]}});
      const extractedText = (response.text||"").trim();
      if (!extractedText) return res.status(422).json({error:"No readable text could be extracted from this PDF."});
      return res.json({content:extractedText});
    } catch (err:any) { return res.status(500).json({error: err?.message || "Failed to extract PDF content."}); }
  });

  app.post("/api/notes", requireAuth, (req:AuthenticatedRequest,res)=>{
    const user=req.user!;
    const title = typeof req.body?.title==="string"?req.body.title.trim().slice(0,140):"";
    const description = typeof req.body?.description==="string"?req.body.description.trim().slice(0,400):"";
    const category = req.body?.category as CategoryType;
    const fileType = (VALID_FILE_TYPES.has(req.body?.fileType)?req.body.fileType:"pdf") as FileType;
    const content = typeof req.body?.content==="string"?req.body.content.trim().slice(0,100_000):"";
    const semester = typeof req.body?.semester==="string"?req.body.semester.trim().slice(0,40):"";
    const department = typeof req.body?.department==="string"?req.body.department.trim().slice(0,60):"";
    const rawTags: unknown[] = Array.isArray(req.body?.tags)?req.body.tags:[];
    if (!title || title.length<3) return res.status(400).json({error:"Please enter a descriptive note title (at least 3 characters)."});
    if (!VALID_CATEGORIES.has(category)) return res.status(400).json({error:"Please select a valid academic subject category."});
    if (!content || content.length<20) return res.status(400).json({error:"Please include at least 20 characters of note content."});
    const tags = rawTags.filter((t):t is string=>typeof t==="string").map(t=>t.trim().toLowerCase().replace(/^#/,"")).filter(Boolean).slice(0,8);
    const bytes = Buffer.byteLength(content,"utf8");
    const fileSize = bytes>=1024?`${Math.max(1,Math.round(bytes/1024))} KB`:`${bytes} B`;
    const newNote: StoredNote = { id:`note-${crypto.randomUUID().slice(0,8)}`, title, description: description || `${title} - shared study notes.`, category, author:user.username, authorId:user.id, uploadDate:new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}), uploadTimestamp:Date.now(), fileSize, fileType, downloads:0, views:0, rating:0, ratingCount:0, ratingsByUser:{}, tags: tags.length>0?tags:[category], semester, department, content };
    store.notes.unshift(newNote); recordStudyActivity(user.id,5); awardAchievements(user.id); persistStore();
    return res.status(201).json({message:"Note published to the catalog.", note:toPublicNote(newNote)});
  });

  app.delete("/api/notes/:id", requireAuth, (req:AuthenticatedRequest,res)=>{
    const user=req.user!; const idx=store.notes.findIndex(n=>n.id===req.params.id);
    if (idx===-1) return res.status(404).json({error:"Note not found."});
    if (store.notes[idx].authorId!==user.id && user.role!=="admin") return res.status(403).json({error:"You can only delete notes that you uploaded."});
    store.notes.splice(idx,1);
    for (const s of Object.values(store.userStats)) s.bookmarks = (s.bookmarks||[]).filter(id=>id!==req.params.id);
    persistStore();
    return res.json({success:true});
  });

  app.post("/api/notes/:id/action",(req,res)=>{
    const note=store.notes.find(n=>n.id===req.params.id);
    if (!note) return res.status(404).json({error:"Note not found."});
    const actionType=req.body?.type; const user=getAuthenticatedUser(req);
    if (actionType==="view") { note.views+=1; if(user){ const stats=getStats(user.id); stats.recentlyViewed=[{noteId:note.id,viewedAt:Date.now()},...(stats.recentlyViewed||[]).filter(r=>r.noteId!==note.id)].slice(0,20); recordStudyActivity(user.id,1);} }
    else if (actionType==="download") { note.downloads+=1; if(user){ const stats=getStats(user.id); if(!stats.downloadedNoteIds.includes(note.id)) stats.downloadedNoteIds.push(note.id); recordStudyActivity(user.id,1);} }
    else return res.status(400).json({error:"Invalid action type."});
    persistStore();
    return res.json({success:true, downloads:note.downloads, views:note.views});
  });

  app.post("/api/notes/:id/rate", requireAuth, (req:AuthenticatedRequest,res)=>{
    const user=req.user!; const note=store.notes.find(n=>n.id===req.params.id);
    if (!note) return res.status(404).json({error:"Note not found."});
    const score = Number(req.body?.rating);
    if (!Number.isInteger(score)||score<1||score>5) return res.status(400).json({error:"Rating must be a whole number from 1 to 5."});
    const prev = note.ratingsByUser[user.id]; const total = note.rating*note.ratingCount;
    if (prev!==undefined) { note.rating = Number(((total - prev + score)/Math.max(1,note.ratingCount)).toFixed(1)); }
    else { note.ratingCount += 1; note.rating = Number(((total + score)/note.ratingCount).toFixed(1)); }
    note.ratingsByUser[user.id]=score; recordStudyActivity(user.id,1); persistStore();
    return res.json({success:true, rating:note.rating, ratingCount:note.ratingCount});
  });

  // BOOKMARKS
  app.get("/api/me/bookmarks", requireAuth, (req:AuthenticatedRequest,res)=>{
    const stats=getStats(req.user!.id);
    const notes = stats.bookmarks.map(id=>store.notes.find(n=>n.id===id)).filter(Boolean).map(n=>toPublicNote(n as StoredNote));
    res.json({bookmarks: stats.bookmarks, notes});
  });
  app.post("/api/notes/:id/bookmark", requireAuth, (req:AuthenticatedRequest,res)=>{
    const note=store.notes.find(n=>n.id===req.params.id); if(!note) return res.status(404).json({error:"Note not found."});
    const stats=getStats(req.user!.id); const idx=stats.bookmarks.indexOf(note.id);
    if (idx>=0) stats.bookmarks.splice(idx,1); else stats.bookmarks.unshift(note.id);
    awardAchievements(req.user!.id); persistStore();
    res.json({bookmarked: stats.bookmarks.includes(note.id), bookmarks: stats.bookmarks});
  });

  // DASHBOARD & USER DATA
  app.get("/api/me/dashboard", requireAuth, (req:AuthenticatedRequest,res)=>{
    const user=req.user!; const stats=getStats(user.id);
    const myNotes = store.notes.filter(n=>n.authorId===user.id);
    const totals = {
      uploadedNotes: myNotes.length,
      downloadedNotes: stats.downloadedNoteIds.length,
      totalViews: myNotes.reduce((a,n)=>a+n.views,0),
      averageRating: myNotes.filter(n=>n.rating>0).length ? Number((myNotes.filter(n=>n.rating>0).reduce((a,n)=>a+n.rating,0)/myNotes.filter(n=>n.rating>0).length).toFixed(1)) : 0,
      bookmarksCount: stats.bookmarks.length,
      quizzesTaken: stats.quizHistory.length,
    };
    const recentlyViewedNotes = stats.recentlyViewed.map(r=>store.notes.find(n=>n.id===r.noteId)).filter(Boolean).slice(0,6).map(n=>toPublicNote(n as StoredNote));
    // recommendations: same categories as viewed/bookmarked/uploaded, not already viewed
    const interestCats = new Set<string>([
      ...myNotes.map(n=>n.category),
      ...stats.bookmarks.map(id=>store.notes.find(n=>n.id===id)?.category).filter(Boolean) as string[],
      ...stats.recentlyViewed.map(r=>store.notes.find(n=>n.id===r.noteId)?.category).filter(Boolean) as string[],
    ]);
    let recommended = store.notes.filter(n=>!stats.recentlyViewed.some(r=>r.noteId===n.id) && (interestCats.size===0 || interestCats.has(n.category)));
    if (recommended.length < 4) recommended = store.notes.filter(n=>!myNotes.some(m=>m.id===n.id));
    recommended = recommended.sort((a,b)=> (b.rating*b.ratingCount + b.views*0.1) - (a.rating*a.ratingCount + a.views*0.1)).slice(0,6);
    const recentActivity = [
      ...stats.quizHistory.slice(0,5).map(q=>({id:`q-${q.id}`, text:`Completed quiz for "${q.noteTitle}" (${q.score}/${q.total})`, time:q.completedAt, type:"quiz", ts:q.timestamp})),
      ...stats.recentlyViewed.slice(0,5).map(r=>{ const n=store.notes.find(x=>x.id===r.noteId); return {id:`v-${r.noteId}-${r.viewedAt}`, text:`Viewed "${n?.title||'a note'}"`, time:new Date(r.viewedAt).toLocaleString(), type:"view", ts:r.viewedAt}; }),
      ...myNotes.slice(0,3).map(n=>({id:`u-${n.id}`, text:`Uploaded "${n.title}"`, time:n.uploadDate, type:"upload", ts:n.uploadTimestamp})),
    ].sort((a,b)=>b.ts-a.ts).slice(0,8).map(({ts:_ts,...rest})=>rest);
    res.json({ user, stats, totals, recentlyViewedNotes, recommendedNotes: recommended.map(toPublicNote), recentActivity });
  });

  app.get("/api/me/stats", requireAuth, (req:AuthenticatedRequest,res)=>{ res.json({ stats:getStats(req.user!.id) }); });
  app.post("/api/me/goals", requireAuth, (req:AuthenticatedRequest,res)=>{
    const stats=getStats(req.user!.id);
    const daily = Number(req.body?.dailyMinutesTarget); const weekly = Number(req.body?.weeklyNotesTarget);
    if (Number.isFinite(daily) && daily>=5 && daily<=600) stats.goals.dailyMinutesTarget = Math.round(daily);
    if (Number.isFinite(weekly) && weekly>=1 && weekly<=50) stats.goals.weeklyNotesTarget = Math.round(weekly);
    persistStore(); res.json({goals:stats.goals});
  });
  app.post("/api/me/study-tick", requireAuth, (req:AuthenticatedRequest,res)=>{
    const minutes = Math.min(60, Math.max(1, Number(req.body?.minutes)||1));
    recordStudyActivity(req.user!.id, minutes); persistStore();
    const stats=getStats(req.user!.id);
    res.json({streakCount:stats.streakCount, studyMinutesToday:stats.studyMinutesToday, goals:stats.goals, achievements:stats.achievements});
  });

  // PLANNER
  app.get("/api/me/planner", requireAuth, (req:AuthenticatedRequest,res)=>{ res.json({tasks:getStats(req.user!.id).plannerTasks}); });
  app.post("/api/me/planner", requireAuth, (req:AuthenticatedRequest,res)=>{
    const stats=getStats(req.user!.id);
    const title = typeof req.body?.title==="string"?req.body.title.trim().slice(0,120):"";
    if(!title) return res.status(400).json({error:"Task title is required."});
    const task: PlannerTask = { id:`task-${crypto.randomUUID().slice(0,8)}`, title, subject: typeof req.body?.subject==="string"?req.body.subject.trim().slice(0,60):"General", dueDate: typeof req.body?.dueDate==="string"?req.body.dueDate:"", completed:false, createdAt:new Date().toISOString() };
    stats.plannerTasks.unshift(task); awardAchievements(req.user!.id); persistStore();
    res.status(201).json({task});
  });
  app.patch("/api/me/planner/:taskId", requireAuth, (req:AuthenticatedRequest,res)=>{
    const stats=getStats(req.user!.id); const task=stats.plannerTasks.find(t=>t.id===req.params.taskId);
    if(!task) return res.status(404).json({error:"Task not found."});
    if (typeof req.body?.completed === "boolean") task.completed = req.body.completed;
    if (typeof req.body?.title === "string") task.title = req.body.title.trim().slice(0,120) || task.title;
    if (typeof req.body?.dueDate === "string") task.dueDate = req.body.dueDate;
    persistStore(); res.json({task});
  });
  app.delete("/api/me/planner/:taskId", requireAuth, (req:AuthenticatedRequest,res)=>{
    const stats=getStats(req.user!.id); stats.plannerTasks = stats.plannerTasks.filter(t=>t.id!==req.params.taskId); persistStore(); res.json({success:true});
  });

  // QUIZ HISTORY & SAVED FLASHCARDS
  app.post("/api/me/quiz-history", requireAuth, (req:AuthenticatedRequest,res)=>{
    const stats=getStats(req.user!.id);
    const noteId = String(req.body?.noteId||""); const note=store.notes.find(n=>n.id===noteId);
    const score = Number(req.body?.score); const total = Number(req.body?.total);
    if(!note || !Number.isFinite(score) || !Number.isFinite(total) || total<=0) return res.status(400).json({error:"Invalid quiz result."});
    const attempt: QuizAttempt = { id:`qa-${crypto.randomUUID().slice(0,8)}`, noteId, noteTitle:note.title, score, total, completedAt:new Date().toLocaleString(), timestamp:Date.now() };
    stats.quizHistory.unshift(attempt); stats.quizHistory = stats.quizHistory.slice(0,50);
    recordStudyActivity(req.user!.id, 5); awardAchievements(req.user!.id); persistStore();
    res.status(201).json({attempt, achievements:stats.achievements});
  });
  app.post("/api/me/saved-flashcards", requireAuth, (req:AuthenticatedRequest,res)=>{
    const stats=getStats(req.user!.id); const noteId=String(req.body?.noteId||""); const note=store.notes.find(n=>n.id===noteId);
    const cards = Array.isArray(req.body?.cards)?req.body.cards.slice(0,20):[];
    if(!note || cards.length===0) return res.status(400).json({error:"No flashcards to save."});
    const entry = { id:`sf-${crypto.randomUUID().slice(0,8)}`, noteId, noteTitle:note.title, cards, savedAt:new Date().toLocaleString() };
    // replace existing for same note
    stats.savedFlashcards = [entry, ...stats.savedFlashcards.filter(f=>f.noteId!==noteId)].slice(0,30);
    awardAchievements(req.user!.id); persistStore();
    res.status(201).json({saved:true, entry});
  });
  app.get("/api/me/saved-flashcards", requireAuth, (req:AuthenticatedRequest,res)=>{ res.json({items:getStats(req.user!.id).savedFlashcards}); });

  // PERSONAL NOTES
  app.get("/api/me/personal-notes", requireAuth, (req:AuthenticatedRequest,res)=>{ res.json({notes:getStats(req.user!.id).personalNotes}); });
  app.post("/api/me/personal-notes", requireAuth, (req:AuthenticatedRequest,res)=>{
    const stats=getStats(req.user!.id); const title=typeof req.body?.title==="string"?req.body.title.trim().slice(0,120):"Untitled note";
    const content=typeof req.body?.content==="string"?req.body.content.trim().slice(0,10000):"";
    if(!content) return res.status(400).json({error:"Note content is required."});
    const item={ id:`pn-${crypto.randomUUID().slice(0,8)}`, title: title||"Untitled note", content, updatedAt:new Date().toLocaleString(), noteId: typeof req.body?.noteId==="string"?req.body.noteId:undefined };
    stats.personalNotes.unshift(item); stats.personalNotes=stats.personalNotes.slice(0,50); persistStore(); res.status(201).json({note:item});
  });
  app.delete("/api/me/personal-notes/:id", requireAuth, (req:AuthenticatedRequest,res)=>{
    const stats=getStats(req.user!.id); stats.personalNotes = stats.personalNotes.filter(n=>n.id!==req.params.id); persistStore(); res.json({success:true});
  });

  // AI STUDY TOOLS
  app.post("/api/notes/:id/ai-summary", async (req,res)=>{
    try {
      const note=store.notes.find(n=>n.id===req.params.id); if(!note) return res.status(404).json({error:"Note not found in catalog."});
      const response = await generateContentWithRetry({
        model: AI_MODEL,
        contents: `Create a clear, structured academic study guide in Markdown based ONLY on the lecture note below.

Include these sections:
## Core Concepts
## Key Definitions
## Important Formulas / Rules (if any)
## Exam-Focused Summary
## Quick Revision (5 bullets)

Rules:
- Ground every point in the note content.
- If a formula/definition appears, keep it accurate.
- At the end add a short "Source sections" line listing which headings/parts of the note were used.

NOTE TITLE: ${note.title}
NOTE CONTENT:
${noteSnippet(note)}`,
        config: { systemInstruction: "You are a precise university study assistant. Produce concise, well-formatted Markdown grounded strictly in the provided note. Do not invent facts." }
      });
      recordIfAuthed(req, 2);
      return res.json({ summary: response.text||"" });
    } catch(err:any){ return res.status(500).json({error: err?.message||"Failed to generate study guide."}); }
  });

  app.post("/api/notes/:id/ai-flashcards", async (req,res)=>{
    try {
      const note=store.notes.find(n=>n.id===req.params.id); if(!note) return res.status(404).json({error:"Note not found."});
      const response = await generateContentWithRetry({
        model: AI_MODEL,
        contents: `Generate 8 high-quality active-recall flashcards from this note. Focus on definitions, key concepts, formulas, and distinctions. Use only note content.\n\nNOTE:\n${noteSnippet(note)}`,
        config: { responseMimeType:"application/json", responseSchema: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { front:{type:Type.STRING}, back:{type:Type.STRING}, hint:{type:Type.STRING} }, required:["front","back"] } } }
      });
      const flashcards = safeJsonParse<any[]>( (response.text||"[]").trim(), []);
      recordIfAuthed(req,2);
      return res.json({ flashcards });
    } catch(err:any){ return res.status(500).json({error: err?.message||"Failed to generate flashcards."}); }
  });

  app.post("/api/notes/:id/ai-quiz", async (req,res)=>{
    try {
      const note=store.notes.find(n=>n.id===req.params.id); if(!note) return res.status(404).json({error:"Note not found."});
      const response = await generateContentWithRetry({
        model: AI_MODEL,
        contents: `Create a 5-question multiple-choice quiz from this note. Questions should test understanding (not trivia). Each question must have exactly 4 options and one correct answer. Explanations must reference the note.\n\nNOTE:\n${noteSnippet(note)}`,
        config: { responseMimeType:"application/json", responseSchema: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { id:{type:Type.INTEGER}, question:{type:Type.STRING}, options:{type:Type.ARRAY, items:{type:Type.STRING}}, answerIndex:{type:Type.INTEGER}, explanation:{type:Type.STRING} }, required:["id","question","options","answerIndex","explanation"] } } }
      });
      const quiz = safeJsonParse<any[]>((response.text||"[]").trim(), []);
      recordIfAuthed(req,2);
      return res.json({ quiz });
    } catch(err:any){ return res.status(500).json({error: err?.message||"Failed to generate quiz."}); }
  });

  app.post("/api/notes/:id/ai-important-questions", async (req,res)=>{
    try {
      const note=store.notes.find(n=>n.id===req.params.id); if(!note) return res.status(404).json({error:"Note not found."});
      const response = await generateContentWithRetry({
        model: AI_MODEL,
        contents: `From the note below, generate exam-important questions grounded in the content. Return Markdown with sections: "Short Answer Questions", "Long Answer Questions", and "Very Important / Likely Exam Questions". For each question include a one-line hint about where in the note the answer comes from.\n\nNOTE:\n${noteSnippet(note)}`,
        config: { systemInstruction: "You are an exam-prep tutor. Only use the provided note." }
      });
      recordIfAuthed(req,2);
      res.json({ questions: response.text||"" });
    } catch(err:any){ res.status(500).json({error: err?.message||"Failed to generate important questions."}); }
  });

  app.post("/api/notes/:id/ai-study-plan", async (req,res)=>{
    try {
      const note=store.notes.find(n=>n.id===req.params.id); if(!note) return res.status(404).json({error:"Note not found."});
      const days = Math.min(30, Math.max(1, Number(req.body?.days)||5));
      const minutesPerDay = Math.min(720, Math.max(15, Number(req.body?.minutesPerDay)||90));
      const response = await generateContentWithRetry({
        model: AI_MODEL,
        contents: `Build a practical ${days}-day study plan for this note. The student can study ${minutesPerDay} minutes per day. Base the plan on the actual note topics/headings. Return Markdown with a day-by-day plan, review checkpoints, and a final self-test suggestion. Mention which note sections to focus on each day.\n\nNOTE TITLE: ${note.title}\nNOTE CONTENT:\n${noteSnippet(note)}`,
        config: { systemInstruction: "You are a practical study coach. Be specific and realistic." }
      });
      recordIfAuthed(req,2);
      res.json({ plan: response.text||"" });
    } catch(err:any){ res.status(500).json({error: err?.message||"Failed to generate study plan."}); }
  });

  app.post("/api/notes/:id/ai-chat", async (req,res)=>{
    try {
      const note=store.notes.find(n=>n.id===req.params.id); if(!note) return res.status(404).json({error:"Note not found."});
      const userMessage = typeof req.body?.userMessage==="string"?req.body.userMessage.trim().slice(0,2000):"";
      const rawMessages: unknown[] = Array.isArray(req.body?.messages)?req.body.messages:[];
      if (!userMessage) return res.status(400).json({error:"Please enter a question for the tutor."});
      const history = rawMessages.slice(-8).filter((m): m is {sender:string;text:string} => typeof m==="object" && m!==null && typeof (m as any).text==="string").map(m=>({ role: m.sender==="user"?"user":"model", parts:[{text: String((m as any).text).slice(0,2000)}]}));
      const response = await generateContentWithRetry({
        model: AI_MODEL,
        contents: [...history, { role:"user", parts:[{text:userMessage}] }],
        config: { systemInstruction: `You are a helpful AI tutor for a student notes platform. Answer using ONLY the provided note when possible. If the user asks something outside the note, say so briefly then give a helpful general explanation.
When answering, cite the relevant heading/line from the note when you can (e.g. "From section: ...").
Be clear, encouraging, and exam-oriented.

NOTE TITLE: ${note.title}
NOTE CONTENT:
${noteSnippet(note)}` }
      });
      recordIfAuthed(req,1);
      return res.json({ text: response.text||"" });
    } catch(err:any){ return res.status(500).json({error: err?.message||"Failed to reach tutor assistant."}); }
  });

  function recordIfAuthed(req: Request, minutes: number) {
    const user = getAuthenticatedUser(req);
    if (user) { recordStudyActivity(user.id, minutes); persistStore(); }
  }

  // ADMIN (basic)
  app.get("/api/admin/overview", requireAuth, (req:AuthenticatedRequest,res)=>{
    if (req.user!.role !== "admin") return res.status(403).json({error:"Admin access required."});
    const totalUsers = store.users.length;
    const totalNotes = store.notes.length;
    const totalDownloads = store.notes.reduce((a,n)=>a+n.downloads,0);
    const totalViews = store.notes.reduce((a,n)=>a+n.views,0);
    const topNotes = [...store.notes].sort((a,b)=>b.views-a.views).slice(0,5).map(toPublicNote);
    res.json({ totalUsers, totalNotes, totalDownloads, totalViews, topNotes });
  });

  // VITE / STATIC
  const isProduction = process.env.NODE_ENV === "production";
  if (!isProduction) {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req,res)=>res.sendFile(path.join(distPath,"index.html")));
  }

  app.listen(PORT, "0.0.0.0", ()=>{ console.log(`EduNova server listening on http://localhost:${PORT}`); });
}

startServer();
