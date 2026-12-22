export type UserRole = 'student' | 'instructor' | 'admin';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  bio?: string;
  joinedDate: string;
}

export type CategoryType =
  | 'computer-science'
  | 'mathematics'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'history'
  | 'literature'
  | 'business';

export type FileType = 'pdf' | 'doc' | 'txt' | 'ppt';

export interface Note {
  id: string;
  title: string;
  description: string;
  category: CategoryType;
  author: string;
  authorId: string;
  uploadDate: string;
  uploadTimestamp: number;
  fileSize: string;
  fileType: FileType;
  downloads: number;
  views: number;
  rating: number;
  ratingCount: number;
  content: string;
  tags: string[];
  semester?: string;
  department?: string;
  myRating?: number;
}

export interface Flashcard {
  front: string;
  back: string;
  hint?: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export interface QuizAttempt {
  id: string;
  noteId: string;
  noteTitle: string;
  score: number;
  total: number;
  completedAt: string;
  timestamp: number;
}

export interface PlannerTask {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  completed: boolean;
  createdAt: string;
}

export interface StudyGoal {
  dailyMinutesTarget: number;
  weeklyNotesTarget: number;
}

export interface UserStats {
  streakCount: number;
  lastStudyDate: string;
  studyMinutesToday: number;
  studyDate: string;
  goals: StudyGoal;
  bookmarks: string[];
  recentlyViewed: { noteId: string; viewedAt: number }[];
  quizHistory: QuizAttempt[];
  savedFlashcards: { id: string; noteId: string; noteTitle: string; cards: Flashcard[]; savedAt: string }[];
  plannerTasks: PlannerTask[];
  achievements: string[];
  personalNotes: { id: string; title: string; content: string; updatedAt: string; noteId?: string }[];
}

export interface DashboardData {
  user: User;
  stats: UserStats;
  totals: {
    uploadedNotes: number;
    downloadedNotes: number;
    totalViews: number;
    averageRating: number;
    bookmarksCount: number;
    quizzesTaken: number;
  };
  recentlyViewedNotes: Note[];
  recommendedNotes: Note[];
  recentActivity: { id: string; text: string; time: string; type: string }[];
}
