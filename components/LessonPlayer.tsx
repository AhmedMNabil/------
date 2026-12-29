import React, { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { formatClock, Lesson } from '../course';
import type { CourseProgressApi } from '../hooks/useCourseProgress';
import { useFullscreen } from '../hooks/useFullscreen';
import { useIsTouch } from '../hooks/useIsTouch';
import { PlayIcon } from './icons';
import TouchControls from './TouchControls';

const SAVE_EVERY_MS = 1500;
/** A lesson counts as watched a little before the very end. */
const WATCHED_AT = 0.9;

export interface LessonPlayerHandle {
  pause: () => void;
  togglePlay: () => void;
  toggleFullscreen: () => void;
}

interface LessonPlayerProps {
  lesson: Lesson;
  next: Lesson | null;
  progress: CourseProgressApi;
  /** Start as soon as the lesson loads. Read when `lesson` changes. */
  autoStart: boolean;
  onPlay: () => void;
  onNext: () => void;
}

const LessonPlayer = forwardRef<LessonPlayerHandle, LessonPlayerProps>(
  ({ lesson, next, progress, autoStart, onPlay, onNext }, handle) => {
    const boxRef = useRef<HTMLDivElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const isTouch = useIsTouch();
    const fullscreen = useFullscreen(boxRef, videoRef);
    const [phase, setPhase] = useState<'idle' | 'started' | 'ended' | 'error'>('idle');
    const wantsPlay = useRef(false);
    const lastSave = useRef(0);
    // The element is reused between lessons so fullscreen survives autoplay. Until
    // the new file reports its metadata, its events must not touch saved progress.
    const loadedPath = useRef<string | null>(null);

    const play = () => {
      wantsPlay.current = true;
      setPhase('started');
      videoRef.current?.play().catch((e) => {
        // Browsers may refuse to start without a click; show the button again.
        if (e.name !== 'NotAllowedError') return;
        wantsPlay.current = false;
        setPhase('idle');
      });
    };

    useLayoutEffect(() => {
      loadedPath.current = null;
      wantsPlay.current = autoStart;
      setPhase('idle');
      // Ask right away, while the tap still counts. Playback waits for the file by itself.
      if (autoStart) play();
      // `autoStart` describes the navigation that brought this lesson, nothing later.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lesson.path]);

    const save = (time: number) => {
      lastSave.current = Date.now();
      progress.savePosition(lesson.path, time);
    };

    const togglePlay = () => {
      const el = videoRef.current;
      if (!el || phase === 'error') return;
      if (el.paused) play();
      else el.pause();
    };

    useImperativeHandle(handle, () => ({
      pause: () => videoRef.current?.pause(),
      togglePlay,
      toggleFullscreen: () => {
        if (isTouch) fullscreen.toggle();
        else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else videoRef.current?.requestFullscreen?.().catch(() => {});
      },
    }));

    const handleLoadedMetadata = () => {
      const el = videoRef.current;
      if (!el) return;
      if (Number.isFinite(el.duration)) progress.saveDuration(lesson.path, el.duration);
      const resume = progress.resumeAt(lesson);
      if (resume) el.currentTime = resume;
      loadedPath.current = lesson.path;
      if (wantsPlay.current) play();
    };

    const handleTimeUpdate = () => {
      const el = videoRef.current;
      if (!el || loadedPath.current !== lesson.path || el.paused) return;
      if (Date.now() - lastSave.current < SAVE_EVERY_MS) return;
      save(el.currentTime);
      if (el.duration && el.currentTime / el.duration >= WATCHED_AT) progress.setWatched(lesson.path, true);
    };

    const handleEnded = () => {
      progress.setWatched(lesson.path, true);
      save(0);
      // Moving on would throw away a question that is still being typed.
      const typing = document.activeElement;
      const isWriting = typing instanceof HTMLTextAreaElement && typing.value.trim() !== '';
      if (progress.autoplay && next && !isWriting) onNext();
      else {
        setPhase('ended');
        // What to do next is on the page, and a phone has no key to get back to it.
        if (isTouch) fullscreen.exit();
      }
    };

    const resume = progress.resumeAt(lesson);
    const bigButton =
      'flex h-16 w-16 items-center justify-center rounded-full bg-now text-now-ink transition-transform duration-200 group-hover:scale-105 sm:h-24 sm:w-24';

    return (
      // The outer box keeps its place on the page while the inner one is expanded.
      <div className={`stick-player aspect-video w-full ${fullscreen.isExpanded ? 'z-[60]' : 'z-20'}`}>
        <div
          ref={boxRef}
          className={`overflow-hidden bg-black ${
            fullscreen.isExpanded ? 'player-expanded' : 'relative h-full w-full'
          } ${fullscreen.isFullscreen ? '' : 'sm:rounded-2xl'}`}
        >
          <video
            ref={videoRef}
            controls={phase === 'started' && !isTouch}
            playsInline
            preload="metadata"
            poster={lesson.poster}
            src={`/${lesson.path}`}
            aria-label={lesson.title}
            className="absolute inset-0 h-full w-full"
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            onPlay={() => {
              setPhase('started');
              onPlay();
            }}
            onPause={(e) => {
              if (loadedPath.current === lesson.path && !e.currentTarget.ended) save(e.currentTarget.currentTime);
            }}
            onEnded={handleEnded}
            onError={() => {
              setPhase('error');
              if (isTouch) fullscreen.exit();
            }}
          />

          {phase === 'started' && isTouch && (
            <TouchControls
              video={videoRef}
              title={lesson.title}
              isFullscreen={fullscreen.isFullscreen}
              onTogglePlay={togglePlay}
              onToggleFullscreen={fullscreen.toggle}
            />
          )}

          {phase === 'idle' && (
            <button type="button" onClick={play} className="group absolute inset-0" aria-label={`شغّل ${lesson.title}`}>
              <img src={lesson.poster} alt="" className="h-full w-full object-cover" />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className={bigButton}>
                  <PlayIcon className="h-9 w-9 sm:h-12 sm:w-12" />
                </span>
              </span>
              {resume > 0 && (
                <span className="absolute bottom-4 start-4 rounded-lg bg-now px-3 py-1.5 text-sm font-bold text-now-ink">
                  كمّل من {formatClock(resume)}
                </span>
              )}
            </button>
          )}

          {phase === 'ended' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#0B2A33]/95 p-5 text-center text-white">
              <p className="text-lg font-bold sm:text-2xl">خلّصت «{lesson.title}»</p>
              <div className="flex flex-wrap justify-center gap-3">
                {next && (
                  <button
                    type="button"
                    onClick={onNext}
                    className="flex h-12 items-center gap-2 rounded-xl bg-now px-5 font-bold text-now-ink transition-opacity hover:opacity-90"
                  >
                    <PlayIcon className="h-5 w-5" />
                    الجاي: {next.title}
                  </button>
                )}
                <button
                  type="button"
                  onClick={play}
                  className="h-12 rounded-xl bg-white/15 px-5 font-semibold transition-colors hover:bg-white/25"
                >
                  شغّله تاني
                </button>
              </div>
            </div>
          )}

          {phase === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0B2A33] p-5 text-center text-white">
              <p className="text-lg font-bold">الفيديو مش راضي يشتغل</p>
              <p className="max-w-md text-sm leading-relaxed text-white/80">
                اتأكد من الإنترنت وجرّب تاني. لو لسه مش شغال، يبقى الملف ناقص على السيرفر:
              </p>
              <code dir="ltr" className="font-latin text-sm text-white/80">
                {lesson.path}
              </code>
              <button
                type="button"
                onClick={() => {
                  setPhase('started');
                  wantsPlay.current = true;
                  videoRef.current?.load();
                }}
                className="mt-2 h-11 rounded-xl bg-now px-5 font-bold text-now-ink transition-opacity hover:opacity-90"
              >
                جرّب تاني
              </button>
            </div>
          )}
        </div>
      </div>
    );
  },
);

LessonPlayer.displayName = 'LessonPlayer';

export default LessonPlayer;
