import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chat } from '../types';
import { groupChatsByDate } from '../utils';
import { lessonById, toArabicDigits } from '../course';
import type { ChatsApi } from '../hooks/useChats';
import { hrefs, navigate } from '../hooks/useRoute';
import { CheckIcon, CopyIcon, EditIcon, ForwardIcon, PlayIcon, PlusIcon, SearchIcon, TrashIcon } from './icons';
import QuestionPanel, { QuestionPanelHandle } from './QuestionPanel';

const COURSE_PROMPTS = [
  'ازاي اختار الشريك المناسب لمشروعي وايه أهم حاجة لازم أشوفها فيه؟',
  'ايه أنواع التمويل المتاحة للمشاريع الصغيرة وامتى أستخدم كل نوع؟',
  'أنا عندي فكرة مشروع، ايه أول خطوة عملية المفروض أعملها؟',
  'ازاي أسوّق لمشروعي وأنا ميزانيتي محدودة جدًا؟',
];

const iconButton =
  'flex h-11 w-11 flex-none items-center justify-center rounded-lg text-muted transition-colors hover:bg-room hover:text-ink';

const ConversationHeader: React.FC<{ chat: Chat; chats: ChatsApi }> = ({ chat, chats }) => {
  const [mode, setMode] = useState<'view' | 'rename' | 'delete'>('view');
  const [title, setTitle] = useState(chat.title);
  const [copied, setCopied] = useState(false);
  const lesson = lessonById(chat.lessonId);

  const saveTitle = () => {
    chats.rename(chat.id, title);
    setMode('view');
  };

  const copyAll = () => {
    const text = chat.messages
      .filter((m) => m.content)
      .map((m) => `${m.role === 'user' ? 'السؤال' : 'الإجابة'}:\n${m.content}`)
      .join('\n\n');
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      },
      () => {},
    );
  };

  return (
    <div className="flex flex-col gap-2 border-b border-line pb-4">
      <div className="flex min-h-[2.75rem] items-center gap-1">
        {mode === 'rename' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveTitle();
            }}
            className="field flex min-w-0 flex-1 items-center rounded-xl bg-canvas ps-4"
          >
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setMode('view')}
              aria-label="اسم السؤال"
              dir="auto"
              className="h-11 min-w-0 flex-1 bg-transparent font-bold"
            />
            <button type="submit" className="h-11 rounded-xl px-4 font-semibold text-brand">
              حفظ
            </button>
          </form>
        ) : (
          <>
            <h1 dir="auto" className="me-auto min-w-0 truncate text-[0.95rem] font-medium leading-loose text-muted">
              {chat.title}
            </h1>
            <button type="button" className={iconButton} aria-label="غيّر الاسم" title="غيّر الاسم" onClick={() => { setTitle(chat.title); setMode('rename'); }}>
              <EditIcon className="h-5 w-5" />
            </button>
            <button type="button" className={iconButton} aria-label="انسخ الكل" title="انسخ الكل" onClick={copyAll}>
              {copied ? <CheckIcon className="h-5 w-5 text-brand" /> : <CopyIcon className="h-5 w-5" />}
            </button>
            <button type="button" className={iconButton} aria-label="احذف" title="احذف" onClick={() => setMode('delete')}>
              <TrashIcon className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {mode === 'delete' && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-room p-2 ps-4">
          <p className="me-auto text-[0.95rem]">تحذف السؤال ده وإجاباته؟ مش هينفع ترجّعهم.</p>
          <button type="button" onClick={() => setMode('view')} className="h-11 rounded-lg px-4 text-[0.95rem] font-semibold hover:bg-surface">
            سيبه
          </button>
          <button
            type="button"
            onClick={() => {
              chats.remove(chat.id);
              navigate(hrefs.questions());
            }}
            className="h-11 rounded-lg bg-ground px-4 text-[0.95rem] font-semibold text-white hover:opacity-90"
          >
            احذف
          </button>
        </div>
      )}

      {lesson && (
        <a
          href={hrefs.lesson(lesson.id)}
          className="flex min-h-[2.75rem] items-center gap-2 self-start text-[0.95rem] font-semibold text-brand hover:underline"
        >
          <PlayIcon className="h-4 w-4" />
          الدرس {toArabicDigits(lesson.index)}: {lesson.title}
        </a>
      )}
    </div>
  );
};

const ListHeader: React.FC<{ count: number; onClear: () => void }> = ({ count, onClear }) => {
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <>
      <div className="flex min-h-[2.75rem] items-center justify-between gap-3 pt-2">
        <h2 className="text-2xl font-extrabold">أسئلتي</h2>
        {count > 0 && !isConfirming && (
          <button
            type="button"
            onClick={() => setIsConfirming(true)}
            className="flex h-11 items-center gap-2 rounded-lg px-3 text-[0.95rem] font-semibold text-danger transition-colors hover:bg-surface"
          >
            <TrashIcon className="h-5 w-5" />
            احذف الكل
          </button>
        )}
      </div>
      {count > 0 && isConfirming && (
        <div role="alertdialog" aria-label="احذف الكل" className="flex animate-pop-in flex-col gap-3 rounded-xl bg-elevated p-4">
          <p className="leading-relaxed">
            تحذف كل أسئلتك ({toArabicDigits(count)}) وإجاباتها؟ مش هينفع ترجّعها.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setIsConfirming(false)}
              className="h-12 flex-1 rounded-lg bg-room px-4 font-semibold transition-colors hover:bg-surface"
            >
              سيبهم
            </button>
            <button
              type="button"
              onClick={() => {
                setIsConfirming(false);
                onClear();
              }}
              className="h-12 flex-1 rounded-lg bg-ground px-4 font-semibold text-white hover:opacity-90"
            >
              احذف الكل
            </button>
          </div>
        </div>
      )}
    </>
  );
};

interface QuestionsPageProps {
  chats: ChatsApi;
  chatId: string | null;
}

/** Every conversation, including ones that are not about a single lesson. */
const QuestionsPage: React.FC<QuestionsPageProps> = ({ chats, chatId }) => {
  const [query, setQuery] = useState('');
  const panel = useRef<QuestionPanelHandle>(null);
  const isNew = chatId === 'new';
  const active = chats.chats.find((c) => c.id === chatId) ?? null;

  // The old app saved an empty chat for every visit.
  const saved = useMemo(() => chats.chats.filter((c) => c.messages.length > 0), [chats.chats]);
  const groups = useMemo(() => {
    const term = query.trim().toLowerCase();
    return Object.entries(groupChatsByDate(term ? saved.filter((c) => c.title.toLowerCase().includes(term)) : saved));
  }, [saved, query]);

  useEffect(() => {
    if (isNew) panel.current?.focus();
  }, [isNew]);

  // On a phone the list and the conversation are separate screens.
  const showThread = isNew || !!active;

  return (
    <main className="flex flex-col gap-6 px-4 pb-12 lg:flex-row lg:items-start lg:px-9">
      <nav aria-label="أسئلتك" className={`min-w-0 flex-col gap-4 lg:flex lg:w-80 lg:flex-none ${showThread ? 'hidden' : 'flex'}`}>
        <ListHeader
          count={saved.length}
          onClear={() => {
            chats.clear();
            setQuery('');
            navigate(hrefs.questions());
          }}
        />
        <a
          href={hrefs.questions('new')}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-ink px-4 font-bold text-canvas transition-opacity hover:opacity-90"
        >
          <PlusIcon className="h-5 w-5" />
          سؤال جديد
        </a>

        {saved.length > 0 && (
          <label className="field flex h-12 items-center gap-2.5 rounded-xl bg-elevated px-4 text-muted">
            <SearchIcon className="h-5 w-5 flex-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="دوّر بين أسئلتك"
              aria-label="دوّر بين أسئلتك"
              className="min-w-0 flex-1 bg-transparent text-ink placeholder:text-muted"
            />
          </label>
        )}

        {chats.status === 'loading' && <p className="py-4 text-muted">بنحمّل أسئلتك…</p>}
        {chats.status === 'ready' && groups.length === 0 && (
          <p className="py-4 leading-relaxed text-muted">
            {query ? 'مفيش سؤال بالاسم ده.' : 'أسئلتك هتتحفظ هنا، سواء سألتها من الدرس أو من الصفحة دي.'}
          </p>
        )}

        {groups.map(([label, list]) => (
          <section key={label} className="flex flex-col gap-1">
            <h3 className="px-3 pb-1 text-[0.85rem] font-semibold text-muted">{label}</h3>
            {list.map((c) => {
              const lesson = lessonById(c.lessonId);
              const current = c.id === active?.id;
              return (
                <a
                  key={c.id}
                  href={hrefs.questions(c.id)}
                  aria-current={current ? 'page' : undefined}
                  className={`flex min-h-[3rem] flex-col justify-center gap-0.5 rounded-xl px-3 py-2 transition-colors ${
                    current ? 'bg-elevated' : 'hover:bg-surface'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span dir="auto" className="min-w-0 flex-1 truncate text-start font-medium leading-loose">
                      {c.title}
                    </span>
                    {chats.typingIds.includes(c.id) && (
                      <span role="img" aria-label="الإجابة في الطريق" className="h-2.5 w-2.5 flex-none animate-breathe rounded-full bg-brand" />
                    )}
                  </span>
                  {lesson && <span className="truncate text-[0.85rem] leading-loose text-muted">{lesson.title}</span>}
                </a>
              );
            })}
          </section>
        ))}
      </nav>

      <div className={`min-w-0 flex-1 flex-col gap-3 lg:flex ${showThread ? 'flex' : 'hidden'}`}>
        <a
          href={hrefs.questions()}
          className="flex min-h-[2.75rem] items-center gap-2 self-start font-semibold text-brand lg:hidden"
        >
          <ForwardIcon className="h-5 w-5 rotate-180" />
          كل الأسئلة
        </a>
        <div className="-mx-4 flex flex-col gap-5 bg-elevated p-4 sm:mx-0 sm:rounded-2xl sm:p-6">
          {active ? (
            <ConversationHeader key={active.id} chat={active} chats={chats} />
          ) : (
            <div>
              <h1 className="text-xl font-bold">اسأل الكورس</h1>
              <p className="mt-1 max-w-[60ch] leading-relaxed text-muted">
                الإجابات من محتوى الدروس، ومعاها المقطع لو موجود.
              </p>
            </div>
          )}
          <QuestionPanel
            ref={panel}
            key={`panel-${active?.id ?? 'new'}`}
            chats={chats}
            chat={active}
            lessonId={active?.lessonId}
            placeholder={active ? 'اسأل سؤال تاني' : 'اكتب سؤالك'}
            prompts={COURSE_PROMPTS}
            onStarted={(id) => navigate(hrefs.questions(id))}
          />
        </div>
      </div>
    </main>
  );
};

export default QuestionsPage;
