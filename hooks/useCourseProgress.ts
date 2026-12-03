import { useCallback, useMemo } from 'react';
import { useLocalStorage } from '../utils';
import {
  allLessons,
  COURSE_PROGRESS_KEY,
  CourseProgress,
  DEFAULT_COURSE_PROGRESS,
  Lesson,
  lessonByPath,
} from '../course';

/** Below this a saved position is treated as "not started". */
const MIN_RESUME = 8;

export function useCourseProgress() {
  const [progress, setProgress] = useLocalStorage<CourseProgress>(
    COURSE_PROGRESS_KEY,
    DEFAULT_COURSE_PROGRESS,
  );

  const watched = useMemo(
    () => new Set(progress.watched.filter((path) => lessonByPath(path))),
    [progress.watched],
  );

  const durationOf = (lesson: Lesson) => progress.durations[lesson.path] || lesson.duration;

  /** Seconds to resume from, or 0 to start from the beginning. */
  const resumeAt = (lesson: Lesson) => {
    // Progress saved before per-lesson positions existed only has `lastTime`.
    const saved =
      progress.positions[lesson.path] ??
      (progress.lastPath === lesson.path ? progress.lastTime : 0);
    return saved > MIN_RESUME && saved < durationOf(lesson) - MIN_RESUME ? saved : 0;
  };

  const fractionOf = (lesson: Lesson) =>
    watched.has(lesson.path) ? 1 : resumeAt(lesson) / durationOf(lesson);

  /** The lesson to offer when the app opens. */
  const currentLesson = (): Lesson => {
    const last = lessonByPath(progress.lastPath) ?? allLessons[0];
    if (!watched.has(last.path)) return last;
    const unwatched = allLessons.filter((l) => !watched.has(l.path));
    return unwatched.find((l) => l.index > last.index) ?? unwatched[0] ?? last;
  };

  const savePosition = useCallback(
    (path: string, time: number) =>
      setProgress((p) => ({
        ...p,
        lastPath: path,
        lastTime: time,
        positions: { ...p.positions, [path]: time },
      })),
    [setProgress],
  );

  const saveDuration = useCallback(
    (path: string, duration: number) =>
      setProgress((p) =>
        p.durations[path] === duration ? p : { ...p, durations: { ...p.durations, [path]: duration } },
      ),
    [setProgress],
  );

  const setWatched = useCallback(
    (path: string, value: boolean) =>
      setProgress((p) => {
        if (p.watched.includes(path) === value) return p;
        return {
          ...p,
          watched: value ? [...p.watched, path] : p.watched.filter((w) => w !== path),
        };
      }),
    [setProgress],
  );

  const setAutoplay = useCallback(
    (autoplay: boolean) => setProgress((p) => ({ ...p, autoplay })),
    [setProgress],
  );

  return {
    watched,
    autoplay: progress.autoplay,
    durationOf,
    resumeAt,
    fractionOf,
    currentLesson,
    savePosition,
    saveDuration,
    setWatched,
    setAutoplay,
  };
}

export type CourseProgressApi = ReturnType<typeof useCourseProgress>;
