import { useCallback, useEffect, useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { onValue, ref, set } from 'firebase/database';
import { Chat, Message, MessageRole, User } from '../types';
import { askQuestion } from '../services/api';
import { database } from '../services/firebase';
import { findSectionFor, lessonById } from '../course';

/** The backend only sees text, so the first question about a lesson has to name it. */
const promptFor = (chat: Chat, message: Message): string => {
  const lesson = lessonById(chat.lessonId);
  if (!lesson || chat.messages[0]?.id !== message.id) return message.content;
  const section = findSectionFor(lesson.path)?.title ?? '';
  return `سؤال عن درس «${lesson.title}» من قسم «${section}» في كورس التعليم هو الحل:\n${message.content}`;
};

// Reveals the finished answer on a fixed timeline (~0.9s) rather than a fixed
// per-character delay, so a long answer does not take half a minute to appear.
const revealText = (text: string, onUpdate: (partial: string) => void, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const DURATION = 900;
    const start = performance.now();
    const tick = () => {
      if (signal.aborted || !text) return resolve();
      const progress = Math.min(1, (performance.now() - start) / DURATION);
      const eased = 1 - Math.pow(1 - progress, 2);
      onUpdate(text.slice(0, Math.max(1, Math.ceil(text.length * eased))));
      if (progress >= 1) return resolve();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

export function useChats(user: User | null) {
  const userId = user?.id ?? null;
  const [chats, setChats] = useState<Chat[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [typingIds, setTypingIds] = useState<string[]>([]);

  // Answers can take minutes and several can be pending at once, so updates are
  // applied to this ref and never to a list captured when the question was sent.
  const chatsRef = useRef<Chat[]>([]);
  const controllers = useRef(new Map<string, AbortController>());

  const abortAll = useCallback(() => {
    controllers.current.forEach((c) => c.abort());
    controllers.current.clear();
    setTypingIds([]);
  }, []);

  useEffect(() => {
    chatsRef.current = [];
    setChats([]);
    setStatus('loading');
    if (!userId) return;

    const unsubscribe = onValue(
      ref(database, `users/${userId}/chats`),
      (snapshot) => {
        const data = snapshot.val();
        // Firebase returns sparse arrays as objects with numeric keys.
        const raw: any[] = data ? (Array.isArray(data) ? data : Object.values(data)) : [];
        const loaded = raw
          .filter(Boolean)
          .map((c) => ({ ...c, messages: Array.isArray(c.messages) ? c.messages.filter(Boolean) : [] }) as Chat)
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        chatsRef.current = loaded;
        setChats(loaded);
        setStatus('ready');
      },
      (error) => {
        console.error('Firebase onValue error:', error);
        setStatus('error');
      },
    );

    return () => {
      unsubscribe();
      abortAll();
    };
  }, [userId, abortAll]);

  const commit = useCallback(
    (update: (prev: Chat[]) => Chat[], persist = true) => {
      const next = update(chatsRef.current);
      chatsRef.current = next;
      setChats(next);
      if (!persist || !userId) return;
      set(ref(database, `users/${userId}/chats`), next).catch((error) =>
        console.error('Error saving chats to Firebase:', error),
      );
    },
    [userId],
  );

  const patchChat = useCallback(
    (chatId: string, patch: (chat: Chat) => Chat, persist = true) =>
      commit((prev) => prev.map((c) => (c.id === chatId ? patch(c) : c)), persist),
    [commit],
  );

  const patchMessage = useCallback(
    (chatId: string, messageId: string, patch: Partial<Message>, persist = true) =>
      patchChat(
        chatId,
        (c) => ({ ...c, messages: c.messages.map((m) => (m.id === messageId ? { ...m, ...patch } : m)) }),
        persist,
      ),
    [patchChat],
  );

  const requestAnswer = async (chatId: string, answerId: string, prompt: string) => {
    controllers.current.get(chatId)?.abort();
    const controller = new AbortController();
    controllers.current.set(chatId, controller);
    setTypingIds((ids) => (ids.includes(chatId) ? ids : [...ids, chatId]));

    try {
      const { result, video_path } = await askQuestion(prompt, chatId, controller);
      await revealText(result, (content) => patchMessage(chatId, answerId, { content }, false), controller.signal);
      patchMessage(chatId, answerId, { content: result ?? '', video_path: video_path ?? '', failed: !result });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      console.error('Error asking question:', error);
      patchMessage(chatId, answerId, { content: '', failed: true });
    } finally {
      // A newer request for this chat may already own the slot.
      if (controllers.current.get(chatId) === controller) {
        controllers.current.delete(chatId);
        setTypingIds((ids) => ids.filter((id) => id !== chatId));
      }
    }
  };

  const newMessage = (role: MessageRole, content: string): Message => ({
    id: uuidv4(),
    role,
    content,
    timestamp: new Date().toISOString(),
  });

  /** Adds a question to `chatId`, or starts a conversation, and returns its id. */
  const ask = (text: string, target: { chatId?: string; lessonId?: string } = {}): string | null => {
    // Saving replaces the whole list, so never write before the saved one has loaded.
    if (status !== 'ready') return null;

    const question = newMessage(MessageRole.USER, text);
    const answer = newMessage(MessageRole.ASSISTANT, '');
    const now = new Date().toISOString();
    const existing = chatsRef.current.find((c) => c.id === target.chatId);
    const chat: Chat = existing
      ? { ...existing, messages: [...existing.messages, question, answer], updatedAt: now }
      : {
          id: uuidv4(),
          title: text.slice(0, 60),
          messages: [question, answer],
          createdAt: now,
          updatedAt: now,
          ...(target.lessonId ? { lessonId: target.lessonId } : {}),
        };

    commit((prev) => [chat, ...prev.filter((c) => c.id !== chat.id)]);
    void requestAnswer(chat.id, answer.id, promptFor(chat, question));
    return chat.id;
  };

  /** Answers the last question again, replacing whatever came after it. */
  const retry = (chatId: string) => {
    const chat = chatsRef.current.find((c) => c.id === chatId);
    const at = chat ? chat.messages.map((m) => m.role).lastIndexOf(MessageRole.USER) : -1;
    if (!chat || at < 0) return;
    const answer = newMessage(MessageRole.ASSISTANT, '');
    patchChat(chatId, (c) => ({ ...c, messages: [...c.messages.slice(0, at + 1), answer] }));
    void requestAnswer(chatId, answer.id, promptFor(chat, chat.messages[at]));
  };

  const stop = (chatId: string) => {
    controllers.current.get(chatId)?.abort();
    controllers.current.delete(chatId);
    setTypingIds((ids) => ids.filter((id) => id !== chatId));
  };

  const rate = (chatId: string, messageId: string, rating: 'like' | 'dislike') =>
    patchChat(chatId, (c) => ({
      ...c,
      messages: c.messages.map((m) =>
        m.id === messageId
          ? { ...m, liked: rating === 'like' && !m.liked, disliked: rating === 'dislike' && !m.disliked }
          : m,
      ),
    }));

  const rename = (chatId: string, title: string) => {
    if (title.trim()) patchChat(chatId, (c) => ({ ...c, title: title.trim() }));
  };

  const remove = (chatId: string) => {
    stop(chatId);
    commit((prev) => prev.filter((c) => c.id !== chatId));
  };

  const clear = () => {
    abortAll();
    commit(() => []);
  };

  return { chats, status, typingIds, ask, retry, stop, rate, rename, remove, clear };
}

export type ChatsApi = ReturnType<typeof useChats>;
