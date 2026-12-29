import React, { RefObject, useEffect, useRef, useState } from 'react';
import { formatClock, toArabicDigits } from '../course';
import { JumpIcon, MaximizeIcon, MinimizeIcon, PauseIcon, PlayIcon } from './icons';

const HIDE_AFTER_MS = 3000;
const DOUBLE_TAP_MS = 280;
const SKIP_SECONDS = 10;
const SPEEDS = [1, 1.25, 1.5, 2];

/** Everything on screen that comes from the <video>. */
const read = (el: HTMLVideoElement) => ({
  playing: !el.paused && !el.ended,
  waiting: (!el.paused && el.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) || el.seeking,
  time: el.currentTime,
  duration: Number.isFinite(el.duration) ? el.duration : 0,
  buffered: el.buffered.length ? el.buffered.end(el.buffered.length - 1) : 0,
  rate: el.playbackRate,
});

const EVENTS = [
  'play', 'pause', 'playing', 'waiting', 'seeking', 'seeked', 'timeupdate',
  'progress', 'canplay', 'loadstart', 'durationchange', 'ratechange',
];

interface TouchControlsProps {
  video: RefObject<HTMLVideoElement | null>;
  title: string;
  isFullscreen: boolean;
  onTogglePlay: () => void;
  onToggleFullscreen: () => void;
}

/**
 * Player controls sized for a thumb. Tap to show or hide them, double tap a
 * side to jump ten seconds. Laid out left to right, like the video's timeline.
 */
const TouchControls: React.FC<TouchControlsProps> = ({ video, title, isFullscreen, onTogglePlay, onToggleFullscreen }) => {
  const [media, setMedia] = useState(() => (video.current ? read(video.current) : null));
  const [isVisible, setIsVisible] = useState(true);
  /** Bumped on every touch, so the controls stay while they are in use. */
  const [touches, setTouches] = useState(0);
  const [scrubTo, setScrubTo] = useState<number | null>(null);
  const [jump, setJump] = useState<{ side: -1 | 1; seconds: number } | null>(null);
  const lastTap = useRef({ side: 0, at: 0 });
  const tapTimer = useRef(0);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const sync = () => setMedia(read(el));
    sync();
    EVENTS.forEach((name) => el.addEventListener(name, sync));
    return () => EVENTS.forEach((name) => el.removeEventListener(name, sync));
  }, [video]);

  useEffect(() => () => window.clearTimeout(tapTimer.current), []);

  const { playing, waiting, time, duration, buffered, rate } = media ?? {
    playing: false, waiting: true, time: 0, duration: 0, buffered: 0, rate: 1,
  };
  const isScrubbing = scrubTo !== null;
  const shownTime = scrubTo ?? time;
  const percent = (seconds: number) => `${duration ? Math.min(100, (seconds / duration) * 100) : 0}%`;
  // Nothing to look at behind a paused video, so its controls stay.
  const isShown = isVisible || !playing;

  useEffect(() => {
    if (!isVisible || !playing || isScrubbing) return;
    const timer = window.setTimeout(() => setIsVisible(false), HIDE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [isVisible, playing, isScrubbing, touches]);

  useEffect(() => {
    if (!jump) return;
    const timer = window.setTimeout(() => setJump(null), 650);
    return () => window.clearTimeout(timer);
  }, [jump]);

  const seek = (to: number) => {
    const el = video.current;
    if (el && duration) el.currentTime = Math.max(0, Math.min(duration - 0.5, to));
  };

  const skip = (side: -1 | 1) => {
    if (!video.current) return;
    seek(video.current.currentTime + side * SKIP_SECONDS);
    // Quick repeats add up: 10, 20, 30.
    setJump((j) => ({ side, seconds: (j?.side === side ? j.seconds : 0) + SKIP_SECONDS }));
  };

  const onTap = (e: React.MouseEvent<HTMLButtonElement>) => {
    const x = e.nativeEvent.offsetX / e.currentTarget.offsetWidth;
    const side = x < 0.35 ? -1 : x > 0.65 ? 1 : 0;
    const isRepeat = side !== 0 && lastTap.current.side === side && e.timeStamp - lastTap.current.at < DOUBLE_TAP_MS;
    lastTap.current = { side, at: e.timeStamp };
    window.clearTimeout(tapTimer.current);
    if (isRepeat) {
      skip(side as -1 | 1);
      return;
    }
    // On the sides, wait to see whether a second tap is coming.
    tapTimer.current = window.setTimeout(
      () => {
        setIsVisible(!isShown);
        setTouches((n) => n + 1);
      },
      side ? DOUBLE_TAP_MS : 0,
    );
  };

  const cycleSpeed = () => {
    const el = video.current;
    if (!el) return;
    const next = SPEEDS[(SPEEDS.indexOf(rate) + 1) % SPEEDS.length];
    // Loading the next lesson resets the rate to the default one.
    el.defaultPlaybackRate = next;
    el.playbackRate = next;
  };

  // `offsetX` ignores transforms, so this also holds when the player is turned sideways.
  const timeAt = (e: React.PointerEvent<HTMLDivElement>) =>
    Math.max(0, Math.min(1, e.nativeEvent.offsetX / e.currentTarget.offsetWidth)) * duration;

  const onSliderKey = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 60, PageDown: -60 }[e.key];
    if (step) seek(time + step);
    else if (e.key === 'Home') seek(0);
    else if (e.key === 'End') seek(duration);
    else return;
    e.preventDefault();
  };

  const round = 'flex items-center justify-center rounded-full';
  const small = `${round} h-11 min-w-[2.75rem] flex-none`;

  const jumpButton = (side: -1 | 1, label: string) => (
    <button
      type="button"
      onClick={() => skip(side)}
      aria-label={label}
      className={`${round} pointer-events-auto relative h-[3.25rem] w-[3.25rem] bg-black/45`}
    >
      <JumpIcon className={`h-10 w-10 ${side < 0 ? '-scale-x-100' : ''}`} />
      <span className="absolute inset-0 flex items-center justify-center pt-px text-[0.68rem] font-bold leading-none">
        {toArabicDigits(SKIP_SECONDS)}
      </span>
    </button>
  );

  return (
    <div dir="ltr" className="absolute inset-0 select-none text-white" onPointerDown={() => setTouches((n) => n + 1)}>
      <button
        type="button"
        data-no-press
        onClick={onTap}
        aria-label={isShown ? 'خبّي أزرار الفيديو' : 'اظهر أزرار الفيديو'}
        className="absolute inset-0 touch-manipulation outline-offset-[-4px]"
      />

      {jump && (
        <div
          key={`${jump.side}-${jump.seconds}`}
          role="status"
          className={`pointer-events-none absolute inset-y-0 flex w-[38%] animate-jump flex-col items-center justify-center gap-1 bg-white/20 ${
            jump.side < 0 ? 'left-0 rounded-r-[50%]' : 'right-0 rounded-l-[50%]'
          }`}
        >
          <JumpIcon className={`h-8 w-8 ${jump.side < 0 ? '-scale-x-100' : ''}`} />
          <span dir="rtl" className="text-sm font-bold">
            {toArabicDigits(jump.seconds)} {jump.seconds > 10 ? 'ثانية' : 'ثواني'}
          </span>
        </div>
      )}

      {waiting && !isShown && (
        <div className="pointer-events-none absolute inset-0 flex animate-late items-center justify-center">
          <span className="h-14 w-14 animate-spin rounded-full border-4 border-white/30 border-t-now" />
        </div>
      )}

      {/* The thin line that stays when the controls are away. */}
      <div aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/25 ${isShown ? 'opacity-0' : ''}`}>
        <div className="h-full bg-ground" style={{ width: percent(time) }} />
      </div>

      <div
        // `visibility` too, so hidden controls cannot catch the tap that brings them back.
        className={`pointer-events-none absolute inset-0 transition-[opacity,visibility] ease-out ${
          isShown ? 'visible opacity-100 duration-150' : 'invisible opacity-0 duration-300'
        }`}
      >
        <div className="absolute inset-0 bg-black/40" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 to-transparent" />

        {isFullscreen && (
          <p dir="rtl" className="player-gutter absolute inset-x-0 top-0 truncate pt-4 text-lg font-bold leading-loose">
            {title}
          </p>
        )}

        <div
          className={`absolute inset-0 flex items-center justify-center gap-8 transition-opacity duration-150 sm:gap-14 ${
            isScrubbing ? 'opacity-0' : ''
          }`}
        >
          {jumpButton(-1, 'ارجع ١٠ ثواني')}
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={playing ? 'وقّف الفيديو' : 'شغّل الفيديو'}
            className={`${round} pointer-events-auto relative h-16 w-16 bg-now text-now-ink sm:h-20 sm:w-20`}
          >
            {waiting && (
              <span className="absolute -inset-1.5 animate-late">
                <span className="block h-full w-full animate-spin rounded-full border-4 border-white/30 border-t-white" />
              </span>
            )}
            {playing ? <PauseIcon className="h-8 w-8 sm:h-10 sm:w-10" /> : <PlayIcon className="h-9 w-9 sm:h-11 sm:w-11" />}
          </button>
          {jumpButton(1, 'قدّم ١٠ ثواني')}
        </div>

        {isScrubbing && (
          <p className="absolute inset-0 flex items-center justify-center text-4xl font-extrabold">{formatClock(scrubTo)}</p>
        )}

        <div className={`absolute inset-x-0 bottom-0 flex flex-col ${isFullscreen ? 'player-gutter pb-4' : 'px-3 pb-1'}`}>
          <div className="flex items-center gap-1.5 text-sm font-semibold">
            {/* Separate spans: a slash between Arabic numerals would swap them. */}
            <span>{formatClock(shownTime)}</span>
            <span className="text-white/70">/</span>
            <span className="me-auto text-white/70">{formatClock(duration)}</span>
            <button
              type="button"
              onClick={cycleSpeed}
              aria-label={`سرعة الفيديو ${toArabicDigits(rate)}`}
              className={`${small} pointer-events-auto px-2 text-base font-bold`}
            >
              {toArabicDigits(rate).replace('.', '٫')}×
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'صغّر الشاشة' : 'كبّر الشاشة'}
              className={`${small} pointer-events-auto -me-2`}
            >
              {isFullscreen ? <MinimizeIcon className="h-7 w-7" /> : <MaximizeIcon className="h-7 w-7" />}
            </button>
          </div>

          <div
            role="slider"
            tabIndex={0}
            aria-label="مكانك في الفيديو"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(shownTime)}
            aria-valuetext={formatClock(shownTime)}
            onKeyDown={onSliderKey}
            onPointerDown={(e) => {
              if (!duration || !e.isPrimary) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setScrubTo(timeAt(e));
            }}
            onPointerMove={(e) => isScrubbing && e.isPrimary && setScrubTo(timeAt(e))}
            onPointerUp={(e) => {
              if (!isScrubbing || !e.isPrimary) return;
              seek(timeAt(e));
              setScrubTo(null);
            }}
            onPointerCancel={() => setScrubTo(null)}
            className="pointer-events-auto relative flex h-8 cursor-pointer touch-none items-center"
          >
            <div className={`pointer-events-none relative w-full rounded-full bg-white/30 ${isScrubbing ? 'h-2' : 'h-1.5'}`}>
              <div className="absolute inset-y-0 left-0 rounded-full bg-white/40" style={{ width: percent(buffered) }} />
              <div className="absolute inset-y-0 left-0 rounded-full bg-now" style={{ width: percent(shownTime) }} />
              <span
                className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-now ${isScrubbing ? 'h-6 w-6' : 'h-4 w-4'}`}
                style={{ left: percent(shownTime) }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TouchControls;
