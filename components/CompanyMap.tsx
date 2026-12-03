import React from 'react';
import { courseSections, formatLength, Lesson, toArabicDigits } from '../course';
import type { CourseProgressApi } from '../hooks/useCourseProgress';

interface CompanyMapProps {
  progress: CourseProgressApi;
  selectedId: string;
  onSelect: (lesson: Lesson) => void;
}

/** Each section is a floor, and floors get wider on the way down. */
const FLOOR_WIDTHS = ['roomy:w-[78%]', 'roomy:w-[89%]', ''];
const MINI_WIDTHS = [78, 89, 100];

/**
 * The course menu, drawn as a building that fills in. Rooms always read in
 * lesson order: first lesson at the top, along each row, then down.
 */
const CompanyMap: React.FC<CompanyMapProps> = ({ progress, selectedId, onSelect }) => {
  const room = (lesson: Lesson, className: string) => {
    const selected = lesson.id === selectedId;
    const watched = progress.watched.has(lesson.path);
    const fraction = progress.fractionOf(lesson);
    const status = watched ? 'اتفرجت عليه' : fraction > 0 ? 'لسه مكملتهوش' : '';

    return (
      <li key={lesson.id} className={`flex min-w-0 ${className}`}>
        <button
          type="button"
          onClick={() => onSelect(lesson)}
          aria-pressed={selected}
          className={`relative flex min-h-[3.4rem] w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-lg px-2.5 py-2 text-start transition-colors duration-200 roomy:min-h-[5.4rem] ${
            selected
              ? 'bg-now text-now-ink ring-[3px] ring-inset ring-now-ink'
              : watched
                ? 'bg-brand text-brand-ink hover:opacity-90'
                : 'bg-room text-ink hover:bg-surface'
          }`}
        >
          {!watched && !selected && fraction > 0 && (
            <span
              aria-hidden
              className="absolute inset-y-0 start-0 bg-brand/35"
              style={{ width: `${Math.max(6, fraction * 100)}%` }}
            />
          )}
          <span className="relative min-w-[1.4rem] flex-none text-center text-xl font-extrabold leading-none">
            {toArabicDigits(lesson.index)}
          </span>
          <span className="relative flex min-w-0 flex-col gap-0.5">
            <span className="text-[0.85rem] font-semibold leading-snug sm:text-[0.94rem]">{lesson.title}</span>
            <span className="hidden text-xs leading-snug sm:block">{formatLength(progress.durationOf(lesson))}</span>
          </span>
          {status && <span className="sr-only">{status}</span>}
        </button>
      </li>
    );
  };

  return (
    <div className="flex flex-col items-center">
      {courseSections.map((section, floor) => {
        const { lessons } = section;
        const watchedCount = lessons.filter((l) => progress.watched.has(l.path)).length;
        return (
          <section
            key={section.id}
            aria-labelledby={`floor-${section.id}`}
            className={`w-full bg-beam p-1.5 sm:p-2 ${FLOOR_WIDTHS[floor]} ${
              floor === 0 ? 'rounded-t-xl' : 'pt-0 sm:pt-0 roomy:rounded-t-xl roomy:!pt-2'
            }`}
          >
            <div className="rounded-xl bg-elevated p-2 sm:p-2.5">
              <div className="flex items-baseline justify-between gap-3 px-1 pb-2">
                <h3 id={`floor-${section.id}`} className="font-bold leading-relaxed">
                  {section.title}
                </h3>
                <span className="text-[0.82rem] text-muted">
                  {toArabicDigits(watchedCount)} من {toArabicDigits(lessons.length)}
                </span>
              </div>
              {/* Seven lessons sit as three then four, so no row is left with a gap. */}
              <ol className="grid grid-cols-2 gap-1.5 sm:gap-2 roomy:grid-cols-12">
                {lessons.map((l, i) =>
                  room(
                    l,
                    `${lessons.length % 2 && i === 0 ? 'col-span-2' : ''} ${
                      lessons.length === 7 && i >= 3 ? 'roomy:col-span-3' : 'roomy:col-span-4'
                    }`,
                  ),
                )}
              </ol>
            </div>
          </section>
        );
      })}
      <div aria-hidden className="h-3 w-full rounded-b-xl bg-ground" />
    </div>
  );
};

interface MiniMapProps {
  label: string;
  /** Background class for a room, by lesson id. */
  roomClass: (lessonId: string) => string;
  /** Room height in rem. */
  roomHeight?: number;
  /** Stack the floors one by one on first paint. */
  animated?: boolean;
}

/** The same building with no text, used as a "you are here" and on the sign-in page. */
export const MiniMap: React.FC<MiniMapProps> = ({ label, roomClass, roomHeight = 1.25, animated = false }) => {
  const rise = (fromGround: number) =>
    animated ? { className: ' animate-build', style: { animationDelay: `${fromGround * 110}ms` } } : { className: '', style: {} };
  const ground = rise(0);

  return (
    <span role="img" aria-label={label} className="flex flex-col items-center">
      {courseSections.map((section, floor) => {
        const r = rise(courseSections.length - floor);
        return (
          <span
            key={section.id}
            className={`flex flex-col gap-1 rounded-t-md bg-beam p-1${r.className}`}
            style={{ ...r.style, width: `${MINI_WIDTHS[floor]}%` }}
          >
            {[section.lessons.slice(0, 3), section.lessons.slice(3)].map((row) => (
              <span key={row[0].id} className="flex gap-1">
                {row.map((l) => (
                  <span
                    key={l.id}
                    className={`flex-1 rounded-[3px] ${roomClass(l.id)}`}
                    style={{ height: `${roomHeight}rem` }}
                  />
                ))}
              </span>
            ))}
          </span>
        );
      })}
      <span className={`h-2 w-full rounded-b-md bg-ground${ground.className}`} style={ground.style} />
    </span>
  );
};

export default CompanyMap;
