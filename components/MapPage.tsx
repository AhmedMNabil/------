import React, { useEffect, useRef, useState } from 'react';
import {
  adjacentLessons,
  findSectionFor,
  formatClock,
  formatLength,
  Lesson,
  toArabicDigits,
  totalLessons,
} from '../course';
import type { CourseProgressApi } from '../hooks/useCourseProgress';
import { AskIcon, ForwardIcon, PlayIcon } from './icons';
import CompanyMap from './CompanyMap';

/** Shorter than this is a tap that slipped, not a swipe. */
const SWIPE_PX = 45;

interface MapPageProps {
  progress: CourseProgressApi;
  lesson: Lesson;
  onSelect: (lesson: Lesson) => void;
  onOpen: (lesson: Lesson, intent: 'play' | 'ask') => void;
}

const MapPage: React.FC<MapPageProps> = ({ progress, lesson, onSelect, onOpen }) => {
  const { prev, next } = adjacentLessons(lesson.path);
  const touch = useRef<{ x: number; y: number } | null>(null);
  /** Which way the last swipe or arrow went, so the picture slides in from there. */
  const [slide, setSlide] = useState<'prev' | 'next' | null>(null);
  const resume = progress.resumeAt(lesson);
  const watched = progress.watched.has(lesson.path);
  const duration = progress.durationOf(lesson);
  const playLabel = watched ? 'شغّله تاني' : resume ? `كمّل من ${formatClock(resume)}` : 'شغّل الدرس';

  // So a swipe lands on a picture, not on a gap.
  useEffect(() => {
    [prev, next].forEach((l) => l && (new Image().src = l.poster));
  }, [prev, next]);

  const step = (way: 'prev' | 'next') => {
    const target = way === 'next' ? next : prev;
    if (!target) return;
    setSlide(way);
    onSelect(target);
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const from = touch.current;
    touch.current = null;
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    // In Arabic the next lesson waits on the left, so it is pulled in rightwards.
    const isRtl = document.documentElement.dir === 'rtl';
    step(dx > 0 === isRtl ? 'next' : 'prev');
  };

  const arrow =
    'absolute top-1/2 z-10 -mt-[1.375rem] flex h-11 w-11 items-center justify-center rounded-full bg-[#0B2A33]/55 text-white lg:hidden';

  return (
    <main className="flex flex-col gap-x-8 gap-y-6 px-4 pb-10 lg:flex-row lg:items-start lg:px-9">
      <section
        aria-label="الدرس المختار"
        className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:w-[39%] lg:flex-none"
      >
        <div className="stick-lesson -mx-4 bg-canvas pb-2 sm:mx-0 lg:pb-0">
          <div
            className="relative touch-pan-y touch-pinch-zoom"
            onTouchStart={(e) => {
              touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
            }}
            onTouchEnd={onTouchEnd}
          >
            <button
              type="button"
              onClick={() => onOpen(lesson, 'play')}
              aria-label={`${playLabel}: ${lesson.title}`}
              className="group relative block w-full overflow-hidden bg-elevated sm:rounded-2xl"
            >
              <img
                key={lesson.id}
                src={lesson.poster}
                alt=""
                width={1280}
                height={720}
                className={`block aspect-video w-full object-cover max-lg:max-h-[38vh] ${
                  slide === 'next' ? 'animate-slide-from-end' : slide === 'prev' ? 'animate-slide-from-start' : ''
                }`}
              />
              <span className="absolute inset-0 m-auto flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full bg-now text-now-ink shadow-pop transition-transform duration-200 group-hover:scale-105 sm:h-[4.75rem] sm:w-[4.75rem] lg:inset-auto lg:bottom-4 lg:end-4 lg:m-0 lg:shadow-none">
                <PlayIcon className="h-9 w-9" />
              </span>
              {resume > 0 && !watched && (
                <span className="absolute bottom-4 start-4 rounded-lg bg-now px-3 py-1.5 text-sm font-bold text-now-ink lg:hidden">
                  {playLabel}
                </span>
              )}
              {/* Runs left to right, like the player's own timeline. */}
              <span dir="ltr" className="absolute inset-x-0 bottom-0 h-1.5">
                <span className="block h-full bg-ground" style={{ width: `${progress.fractionOf(lesson) * 100}%` }} />
              </span>
            </button>
            {prev && (
              <button type="button" onClick={() => step('prev')} aria-label={`الدرس اللي قبله: ${prev.title}`} className={`${arrow} start-3`}>
                <ForwardIcon className="h-5 w-5 rotate-180" />
              </button>
            )}
            {next && (
              <button type="button" onClick={() => step('next')} aria-label={`الدرس الجاي: ${next.title}`} className={`${arrow} end-3`}>
                <ForwardIcon className="h-5 w-5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 px-4 pt-3 sm:px-0 lg:pt-4">
            <div className="min-w-0 flex-1" aria-live="polite">
              <h1 className="text-balance text-[1.45rem] font-extrabold leading-snug sm:text-3xl sm:leading-snug xl:text-[2.6rem] xl:leading-[1.5]">
                {lesson.title}
              </h1>
              <p className="mt-1.5 text-[0.82rem] leading-relaxed text-muted sm:text-base">
                الدرس {toArabicDigits(lesson.index)} من {toArabicDigits(totalLessons)} في قسم{' '}
                {findSectionFor(lesson.path)?.title}،{' '}
                {resume && !watched ? `باقي ${formatLength(duration - resume)}` : formatLength(duration)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpen(lesson, 'ask')}
              aria-label="اسأل عن الدرس"
              className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-elevated transition-colors hover:bg-surface lg:hidden"
            >
              <AskIcon className="h-[1.4rem] w-[1.4rem]" />
            </button>
          </div>
        </div>

        <p className="hidden max-w-[60ch] text-[0.95rem] leading-loose lg:block">{lesson.topics.join('، ')}</p>

        <div className="hidden flex-wrap gap-3 lg:flex">
          <button
            type="button"
            onClick={() => onOpen(lesson, 'play')}
            className="flex h-14 flex-auto grow-[4] items-center whitespace-nowrap justify-center gap-2.5 rounded-xl bg-ink px-5 text-[1.05rem] font-bold text-canvas transition-opacity hover:opacity-90"
          >
            <PlayIcon className="h-5 w-5" />
            {playLabel}
          </button>
          <button
            type="button"
            onClick={() => onOpen(lesson, 'ask')}
            className="flex h-14 flex-auto items-center justify-center gap-2.5 whitespace-nowrap rounded-xl bg-elevated px-5 font-semibold transition-colors hover:bg-surface"
          >
            <AskIcon className="h-5 w-5" />
            اسأل عن الدرس
          </button>
        </div>

        {next && (
          <button
            type="button"
            onClick={() => onSelect(next)}
            className="hidden items-center gap-3.5 rounded-xl bg-elevated p-2.5 text-start transition-colors hover:bg-surface lg:flex"
          >
            <img
              src={next.thumb}
              alt=""
              width={320}
              height={180}
              className="aspect-video w-28 flex-none rounded-lg object-cover ring-1 ring-line"
            />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-[0.82rem] text-muted">الدرس الجاي</span>
              <span className="font-semibold">{next.title}</span>
            </span>
            <ForwardIcon className="me-2 h-5 w-5 flex-none" />
          </button>
        )}
      </section>

      <section aria-label="خريطة الكورس" className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 className="text-lg font-bold sm:text-xl">ابني شركتك درس درس</h2>
          <p className="text-[0.95rem] text-muted">
            اتفرجت على {toArabicDigits(progress.watched.size)} من {toArabicDigits(totalLessons)}
          </p>
        </div>
        <CompanyMap
          progress={progress}
          selectedId={lesson.id}
          onSelect={(l) => {
            setSlide(null);
            if (l.id === lesson.id) onOpen(l, 'play');
            else onSelect(l);
          }}
        />
      </section>
    </main>
  );
};

export default MapPage;
