export enum MessageRole {
  USER = 'user',
  ASSISTANT = 'assistant',
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  liked?: boolean;
  disliked?: boolean;
  video_path?: string;
  /** The backend returned an error instead of an answer. */
  failed?: boolean;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
  /** Set when the conversation was started from a lesson. */
  lessonId?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export type ThemePreference = 'light' | 'dark' | 'system';
export type RadiusPreference = 'sm' | 'md' | 'lg' | 'xl';

export interface AppSettings {
  language: 'en' | 'ar';
  fontSize: 'sm' | 'base' | 'lg';
  theme: ThemePreference;
  /** Primary accent: watched lessons, links, and focus. */
  accentColor: string;
  /** Empty string = follow light/dark theme canvas. */
  canvasColor: string;
  radius: RadiusPreference;
}
