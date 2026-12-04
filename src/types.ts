export type UserRole = 'student' | 'instructor';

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
  fileSize: string;
  fileType: FileType;
  downloads: number;
  views: number;
  rating: number;
  ratingCount: number;
  content: string;
  tags: string[];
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
