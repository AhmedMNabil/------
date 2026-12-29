import React, { useEffect, useRef } from 'react';
import {
  adjacentLessons,
  allLessons,
  findSectionFor,
  Lesson,
  toArabicDigits,
  totalLessons,
} from '../course';
import type { CourseProgressApi } from '../hooks/useCourseProgress';
import type { ChatsApi } from '../hooks/useChats';
import { hrefs } from '../hooks/useRoute';
import { CheckIcon, ForwardIcon, MapIcon } from './icons';
import { MiniMap } from './CompanyMap';
import LessonPlayer, { LessonPlayerHandle } from './LessonPlayer';
import QuestionPanel, { QuestionPanelHandle } from './QuestionPanel';

const LESSON_PROMPTS = [
  'لخّص لي أهم أفكار الدرس',
  'إيه التطبيق العملي اللي أعمله بعد الدرس ده؟',
  'اديني تمرين على الدرس',
];

interface WatchPageProps {
  lesson: Lesson;
  /** What the learner clicked to get here. `null` when they landed on the URL. */
  intent: 'play' | 'ask' | null;
  progress: CourseProgressApi;
  chats: ChatsApi;
  onOpen: (lesson: Lesson, intent: 'play') => void;
}

const WatchPage: React.FC<WatchPageProps> = ({ lesson, intent, progress, chats, onOpen }) => {
  const player = useRef<LessonPlayerHandle>(null);
  const questions = useRef<QuestionPanelHandle>(null);
  const { prev, next } = adjacentLessons(lesson.path);
  const section = findSectionFor(lesson.path);
  const watched = progress.watched.has(lesson.path);
  const chat = chats.chats.find((c) => c.lessonId === lesson.id) ?? null;
  const upNext = allLessons.slice(lesson.index, lesson.index + 3);

  useEffect(() => {
    if (intent === 'ask') questions.current?.focus();
    else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select, dialog')) return;
      const key = e.code;
      if (key === 'KeyN' && next) onOpen(next, 'play');
      else if (key === 'KeyP' && prev) onOpen(prev, 'play');
      else if (key === 'KeyF') player.current?.toggleFullscreen();
      else if (key === 'Space' && !target.closest('button, a, video')) player.current?.togglePlay();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, onOpen]);

  const pauseClips = () =>
    document.querySelectorAll<HTMLVideoElement>('[data-clip]').forEach((clip) => clip.pause());

  const action =
    'flex h-12 items-center justify-center gap-2 rounded-xl px-4 text-[0.94rem] font-semibold transition-colors max-sm:flex-1 max-sm:whitespace-nowrap max-sm:px-2';

  return (
    <main className="flex flex-col gap-7 pb-12 sm:px-4 lg:flex-row lg:items-start lg:px-9">
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <LessonPlayer
          ref={player}
          lesson={lesson}
          next={next}
          progress={progress}
          autoStart={intent === 'play'}
          onPlay={pauseClips}
          onNext={() => next && onOpen(next, 'play')}
        />

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 px-4 sm:px-0">
          <div className="min-w-0">
            <h1 className="text-balance text-[1.65rem] font-extrabold leading-snug sm:text-[2.1rem] sm:leading-snug">
              {lesson.title}
            </h1>
            <p className="mt-1 text-[0.95rem] text-muted">
              الدرس {toArabicDigits(lesson.index)} من {toArabicDigits(totalLessons)} في قسم {section?.title}
            </p>
          </div>
          <div className="flex items-center gap-2.5 max-sm:w-full">
            <button
              type="button"
              onClick={() => progress.setWatched(lesson.path, !watched)}
              aria-pressed={watched}
              className={`${action} ${
                watched ? 'bg-brand text-brand-ink hover:opacity-90' : 'bg-elevated hover:bg-surface'
              }`}
            >
              <CheckIcon className="h-5 w-5" />
              {watched ? 'الدرس خلص' : 'خلّصت الدرس'}
            </button>
            {next && (
              <button
                type="button"
                onClick={() => onOpen(next, 'play')}
                className={`${action} bg-ink text-canvas hover:opacity-90`}
              >
                الدرس الجاي
                <ForwardIcon className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        <QuestionPanel
          ref={questions}
          key={lesson.id}
          chats={chats}
          chat={chat}
          lessonId={lesson.id}
          placeholder="اسأل عن الدرس"
          prompts={LESSON_PROMPTS}
          onClipPlay={() => player.current?.pause()}
          className="bg-elevated p-4 sm:rounded-2xl sm:p-6"
        />
      </div>

      <aside className="flex flex-col gap-8 px-4 sm:px-0 lg:w-80 lg:flex-none">
        <a href={hrefs.map} className="group flex flex-col gap-4 rounded-xl">
          <span className="text-[1.05rem] font-bold">إنت هنا في قسم {section?.title}</span>
          <MiniMap
            label={`خريطة الكورس، إنت في الدرس ${toArabicDigits(lesson.index)} من ${toArabicDigits(totalLessons)}`}
            roomClass={(id) => {
              const l = allLessons.find((x) => x.id === id);
              if (id === lesson.id) return 'bg-now';
              return l && progress.watched.has(l.path) ? 'bg-brand' : 'bg-elevated';
            }}
          />
          <span className="flex items-center gap-2 text-[0.95rem] font-semibold text-brand group-hover:underline">
            <MapIcon className="h-5 w-5" />
            ارجع للخريطة
          </span>
        </a>

        {upNext.length > 0 && (
          <section className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[1.05rem] font-bold">بعد كده</h2>
              <button
                type="button"
                role="switch"
                aria-checked={progress.autoplay}
                onClick={() => progress.setAutoplay(!progress.autoplay)}
                className="flex min-h-[2.75rem] items-center gap-2.5 rounded-lg text-[0.88rem] text-muted hover:text-ink"
              >
                تشغيل ورا بعض
                <span
                  className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
                    progress.autoplay ? 'justify-end bg-brand' : 'justify-start bg-muted/60'
                  }`}
                >
                  <span className="h-5 w-5 rounded-full bg-white" />
                </span>
              </button>
            </div>
            <ul className="flex flex-col gap-3">
              {upNext.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(l, 'play')}
                    className="group flex w-full items-center gap-3 rounded-lg text-start"
                  >
                    <img
                      src={l.thumb}
                      alt=""
                      width={320}
                      height={180}
                      className="aspect-video w-[6.5rem] flex-none rounded-lg object-cover ring-1 ring-line"
                    />
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="text-[0.82rem] text-muted">الدرس {toArabicDigits(l.index)}</span>
                      <span className="text-[0.95rem] font-semibold leading-snug group-hover:underline">{l.title}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </main>
  );
};

export default WatchPage;
