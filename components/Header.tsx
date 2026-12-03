import React, { useEffect, useRef, useState } from 'react';
import { AppSettings, ThemePreference, User } from '../types';
import { Lesson, searchLessons, toArabicDigits } from '../course';
import { hrefs } from '../hooks/useRoute';
import { AskIcon, LogoutIcon, MonitorIcon, MoonIcon, SearchIcon, SettingsIcon, SunIcon, UserAvatarIcon } from './icons';
import { LogoMark } from './Logo';

export const THEME_OPTIONS: { value: ThemePreference; label: string; Icon: React.FC<React.SVGProps<SVGSVGElement>> }[] = [
  { value: 'light', label: 'فاتح', Icon: SunIcon },
  { value: 'dark', label: 'داكن', Icon: MoonIcon },
  { value: 'system', label: 'زي الجهاز', Icon: MonitorIcon },
];

const MAX_RESULTS = 6;

const LessonSearch: React.FC<{ onOpen: (lesson: Lesson) => void }> = ({ onOpen }) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const results = searchLessons(query).slice(0, MAX_RESULTS);
  const showList = isOpen && query.trim().length > 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.code !== 'Slash' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (target.closest('input, textarea, select, dialog')) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const open = (lesson: Lesson) => {
    setQuery('');
    setIsOpen(false);
    input.current?.blur();
    onOpen(lesson);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setQuery('');
      setIsOpen(false);
      return;
    }
    if (!showList || results.length === 0) return;
    if (e.key === 'ArrowDown') setActive((i) => (i + 1) % results.length);
    else if (e.key === 'ArrowUp') setActive((i) => (i - 1 + results.length) % results.length);
    else if (e.key === 'Enter' && !e.nativeEvent.isComposing) open(results[active]);
    else return;
    e.preventDefault();
  };

  return (
    <div
      className="relative min-w-0 flex-1 sm:max-w-[26rem]"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setIsOpen(false)}
    >
      <label className="field flex h-12 items-center gap-2.5 rounded-xl bg-elevated px-3.5 text-muted">
        <SearchIcon className="h-5 w-5 flex-none" />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label="دوّر على درس"
          aria-expanded={showList}
          aria-controls="lesson-results"
          aria-autocomplete="list"
          aria-activedescendant={showList && results[active] ? `result-${results[active].id}` : undefined}
          autoComplete="off"
          enterKeyHint="go"
          placeholder="دوّر على درس"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 text-ellipsis bg-transparent text-ink placeholder:text-muted"
        />
      </label>

      {showList && (
        <div className="absolute end-0 start-0 top-full z-40 mt-2 animate-pop-in overflow-hidden rounded-xl bg-elevated p-1.5 shadow-pop ring-1 ring-line max-sm:-end-28 max-sm:-start-14">
          <ul id="lesson-results" role="listbox" aria-label="الدروس">
            {results.map((l, i) => (
              <li
                key={l.id}
                id={`result-${l.id}`}
                role="option"
                aria-selected={i === active}
                // Keeps focus in the field so the list is still open when the click lands.
                onMouseDown={(e) => e.preventDefault()}
                onMouseMove={() => setActive(i)}
                onClick={() => open(l)}
                className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 ${i === active ? 'bg-room' : ''}`}
              >
                <img src={l.thumb} alt="" className="aspect-video w-20 flex-none rounded-md object-cover ring-1 ring-line" />
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold leading-relaxed">{l.title}</span>
                  <span className="text-[0.82rem] text-muted">الدرس {toArabicDigits(l.index)}</span>
                </span>
              </li>
            ))}
          </ul>
          {results.length === 0 && (
            <p role="status" className="px-3 py-3 leading-relaxed text-muted">
              مفيش درس فيه «{query.trim()}». جرّب كلمة تانية.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

interface HeaderProps {
  user: User;
  settings: AppSettings;
  /** An answer is on its way in any conversation. */
  isAnswering: boolean;
  isOnQuestions: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenLesson: (lesson: Lesson) => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({
  user,
  settings,
  isAnswering,
  isOnQuestions,
  onUpdateSettings,
  onOpenLesson,
  onOpenSettings,
  onLogout,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onPointer = (e: PointerEvent) => !menu.current?.contains(e.target as Node) && setIsMenuOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setIsMenuOpen(false);
      menu.current?.querySelector('button')?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [isMenuOpen]);

  const menuItem =
    'flex h-11 w-full items-center gap-3 rounded-lg px-3 text-start font-medium transition-colors hover:bg-room';

  return (
    <header className="flex items-center gap-2.5 px-4 py-3 sm:gap-4 lg:px-9">
      <a href={hrefs.map} aria-label="التعليم هو الحل، خريطة الدروس" className="flex flex-none items-center gap-3 rounded-xl">
        <LogoMark size={40} alt="" />
        <span className="hidden text-xl font-bold md:block">التعليم هو الحل</span>
      </a>

      <div className="flex min-w-0 flex-1 items-center justify-end gap-2.5 sm:gap-3">
        <LessonSearch onOpen={onOpenLesson} />

        <a
          href={hrefs.questions()}
          aria-current={isOnQuestions ? 'page' : undefined}
          aria-label={isAnswering ? 'أسئلتي، فيه إجابة في الطريق' : 'أسئلتي'}
          className={`relative flex h-12 min-w-[3rem] flex-none items-center justify-center gap-2.5 rounded-xl font-semibold transition-colors sm:px-4 ${
            isOnQuestions ? 'bg-ink text-canvas' : 'bg-elevated hover:bg-surface'
          }`}
        >
          <AskIcon className="h-5 w-5" />
          <span className="hidden sm:block">أسئلتي</span>
          {isAnswering && (
            <span className="absolute -end-1 -top-1 h-3.5 w-3.5 rounded-full bg-canvas p-0.5">
              <span className="block h-full w-full animate-breathe rounded-full bg-brand" />
            </span>
          )}
        </a>

        <div ref={menu} className="relative flex-none">
          <button
            type="button"
            onClick={() => setIsMenuOpen((v) => !v)}
            aria-expanded={isMenuOpen}
            aria-controls="account-menu"
            aria-label="حسابك"
            className="block rounded-full"
          >
            <UserAvatarIcon name={user.name} className="h-11 w-11" />
          </button>

          {isMenuOpen && (
            <div
              id="account-menu"
              className="absolute end-0 top-full z-40 mt-2 w-72 animate-pop-in rounded-xl bg-elevated p-2 shadow-pop ring-1 ring-line"
            >
              <div className="px-3 pb-3 pt-2">
                <p dir="auto" className="truncate text-start font-bold leading-loose">
                  {user.name}
                </p>
                <p dir="ltr" className="truncate text-end font-latin text-sm text-muted">
                  {user.email}
                </p>
              </div>
              <div role="group" aria-label="المظهر" className="mb-2 flex gap-1 rounded-lg bg-canvas p-1">
                {THEME_OPTIONS.map(({ value, label, Icon }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={settings.theme === value}
                    onClick={() => onUpdateSettings({ theme: value })}
                    className={`flex h-14 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[0.8rem] font-medium transition-colors ${
                      settings.theme === value ? 'bg-elevated text-ink' : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={menuItem}
                onClick={() => {
                  setIsMenuOpen(false);
                  onOpenSettings();
                }}
              >
                <SettingsIcon className="h-5 w-5 text-muted" />
                الإعدادات
              </button>
              <button type="button" className={menuItem} onClick={onLogout}>
                <LogoutIcon className="h-5 w-5 text-muted" />
                تسجيل الخروج
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
