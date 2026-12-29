import React from 'react';
import { hrefs, Route } from '../hooks/useRoute';
import { AskIcon, MapIcon, PlayIcon } from './icons';

interface TabBarProps {
  page: Route['page'];
  /** An answer is on its way in any conversation. */
  isAnswering: boolean;
  /** Opens the lesson the learner is up to. */
  onContinue: () => void;
}

/** The main places of the app, within reach of a thumb. Phones only. */
const TabBar: React.FC<TabBarProps> = ({ page, isAnswering, onContinue }) => {
  const tab = (isCurrent: boolean) =>
    `flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[0.78rem] font-semibold ${
      isCurrent ? 'text-ink' : 'text-muted'
    }`;
  const pill = (isCurrent: boolean) =>
    `relative flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200 ${
      isCurrent ? 'bg-now text-now-ink' : ''
    }`;

  return (
    <nav aria-label="التنقل" className="tab-bar fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-elevated md:hidden">
      <a href={hrefs.map} aria-current={page === 'map' ? 'page' : undefined} className={tab(page === 'map')}>
        <span className={pill(page === 'map')}>
          <MapIcon className="h-[1.35rem] w-[1.35rem]" />
        </span>
        الدروس
      </a>
      <button
        type="button"
        aria-current={page === 'lesson' ? 'page' : undefined}
        onClick={page === 'lesson' ? () => window.scrollTo({ top: 0, behavior: 'smooth' }) : onContinue}
        className={tab(page === 'lesson')}
      >
        <span className={pill(page === 'lesson')}>
          <PlayIcon className="h-[1.35rem] w-[1.35rem]" />
        </span>
        كمّل
      </button>
      <a
        href={hrefs.questions()}
        aria-current={page === 'questions' ? 'page' : undefined}
        aria-label={isAnswering ? 'أسئلتي، فيه إجابة في الطريق' : 'أسئلتي'}
        className={tab(page === 'questions')}
      >
        <span className={pill(page === 'questions')}>
          <AskIcon className="h-[1.35rem] w-[1.35rem]" />
          {isAnswering && (
            <span className="absolute end-2 top-0 h-3.5 w-3.5 rounded-full bg-elevated p-0.5">
              <span className="block h-full w-full animate-breathe rounded-full bg-brand" />
            </span>
          )}
        </span>
        أسئلتي
      </a>
    </nav>
  );
};

export default TabBar;
