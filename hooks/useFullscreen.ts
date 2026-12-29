import { RefObject, useCallback, useEffect, useState } from 'react';

/** Safari's own names. iPhones only ever had the ones on <video>. */
type WebkitBox = HTMLElement & { webkitRequestFullscreen?: () => void };
type WebkitDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type WebkitVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
  webkitDisplayingFullscreen?: boolean;
};
type LockableOrientation = ScreenOrientation & { lock?: (to: 'landscape') => Promise<void> };

const doc = document as WebkitDocument;
const fullscreenElement = () => doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;

/**
 * Fullscreen that works on phones. In order of preference:
 *  1. the box, so our own controls come along (Android, iPad, desktop)
 *  2. the video in the system player (iPhone)
 *  3. `isExpanded`: the box covers the page with CSS, for browsers inside other
 *     apps that refuse both
 */
export function useFullscreen(box: RefObject<HTMLElement | null>, video: RefObject<HTMLVideoElement | null>) {
  const [isNative, setIsNative] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const onChange = () => setIsNative(!!box.current && fullscreenElement() === box.current);
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, [box]);

  useEffect(() => {
    if (!isExpanded) return;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [isExpanded]);

  const enter = useCallback(async () => {
    const el = box.current as WebkitBox | null;
    const media = video.current as WebkitVideo | null;
    if (!el || !media) return;

    const request = el.requestFullscreen ?? el.webkitRequestFullscreen;
    if (request && document.fullscreenEnabled !== false) {
      try {
        await request.call(el);
        // Only Android allows this. Elsewhere the learner turns the phone.
        (screen.orientation as LockableOrientation | undefined)?.lock?.('landscape').catch(() => {});
        return;
      } catch {
        // Offered, then refused. The tap is spent, so only CSS is left.
      }
    } else if (media.webkitEnterFullscreen) {
      try {
        media.webkitEnterFullscreen();
        return;
      } catch {
        // Throws until the video has loaded its metadata.
      }
    }
    setIsExpanded(true);
  }, [box, video]);

  const exit = useCallback(() => {
    const media = video.current as WebkitVideo | null;
    setIsExpanded(false);
    if (media?.webkitDisplayingFullscreen) media.webkitExitFullscreen?.();
    if (!fullscreenElement()) return;
    if (doc.exitFullscreen) doc.exitFullscreen().catch(() => {});
    else doc.webkitExitFullscreen?.();
  }, [video]);

  const isFullscreen = isNative || isExpanded;
  return { isFullscreen, isExpanded, exit, toggle: isFullscreen ? exit : enter };
}
