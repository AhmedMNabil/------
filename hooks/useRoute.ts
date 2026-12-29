import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { lessonById } from '../course';

export type Route =
  | { page: 'map' }
  | { page: 'lesson'; lessonId: string }
  | { page: 'questions'; chatId: string | null };

const parse = (hash: string): Route => {
  const [page, id] = hash.replace(/^#\/?/, '').split('/');
  if (page === 'lesson' && lessonById(id)) return { page: 'lesson', lessonId: id };
  if (page === 'questions') return { page: 'questions', chatId: id ? decodeURIComponent(id) : null };
  return { page: 'map' };
};

export const hrefs = {
  map: '#/',
  lesson: (id: string) => `#/lesson/${id}`,
  questions: (chatId?: string) => (chatId ? `#/questions/${encodeURIComponent(chatId)}` : '#/questions'),
};

const listeners = new Set<() => void>();

/** Hash routes, so the back button and shared links work on any static host. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash));
    listeners.add(onChange);
    window.addEventListener('hashchange', onChange);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener('hashchange', onChange);
    };
  }, []);

  return route;
}

export const navigate = (href: string) => {
  window.location.hash = href;
  // `hashchange` comes too late for phones: a video may only start with sound
  // while the tap that asked for it is still being handled.
  flushSync(() => listeners.forEach((notify) => notify()));
};
