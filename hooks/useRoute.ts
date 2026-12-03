import { useEffect, useState } from 'react';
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

/** Hash routes, so the back button and shared links work on any static host. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}

export const navigate = (href: string) => {
  window.location.hash = href;
};
