import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Chat, Message, MessageRole } from '../types';
import type { ChatsApi } from '../hooks/useChats';
import { AskIcon, ForwardIcon, RegenerateIcon, StopIcon } from './icons';
import Answer from './Answer';

const MAX_INPUT_HEIGHT = 180;

export interface QuestionPanelHandle {
  focus: () => void;
}

interface QuestionPanelProps {
  chats: ChatsApi;
  /** The conversation to show. `null` starts one with the next question. */
  chat: Chat | null;
  lessonId?: string;
  placeholder: string;
  /** Offered while the conversation is empty. */
  prompts: string[];
  onClipPlay?: () => void;
  onStarted?: (chatId: string) => void;
  className?: string;
}

/** Pairs each question with its answer, newest first so it lands under the input. */
const toExchanges = (messages: Message[]) => {
  const exchanges: { question: Message | null; answer: Message | null }[] = [];
  messages.forEach((m) => {
    if (m.role === MessageRole.USER) exchanges.push({ question: m, answer: null });
    else if (exchanges.length && !exchanges[exchanges.length - 1].answer) exchanges[exchanges.length - 1].answer = m;
    else exchanges.push({ question: null, answer: m });
  });
  return exchanges.reverse();
};

const QuestionPanel = forwardRef<QuestionPanelHandle, QuestionPanelProps>(
  ({ chats, chat, lessonId, placeholder, prompts, onClipPlay, onStarted, className = '' }, handle) => {
    const [draft, setDraft] = useState('');
    const input = useRef<HTMLTextAreaElement>(null);
    const typing = !!chat && chats.typingIds.includes(chat.id);
    const ready = chats.status === 'ready';
    const exchanges = toExchanges(chat?.messages ?? []);

    useImperativeHandle(handle, () => ({
      focus: () => {
        input.current?.scrollIntoView({ block: 'center' });
        input.current?.focus({ preventScroll: true });
      },
    }));

    useEffect(() => {
      const el = input.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, MAX_INPUT_HEIGHT)}px`;
    }, [draft]);

    const submit = (text: string) => {
      if (!text.trim() || typing || !ready) return;
      const id = chats.ask(text.trim(), { chatId: chat?.id, lessonId });
      if (!id) return;
      setDraft('');
      if (!chat) onStarted?.(id);
    };

    return (
      <section aria-label="الأسئلة" className={`flex flex-col gap-5 ${className}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(draft);
          }}
          className="field flex items-end gap-2.5 rounded-xl bg-canvas p-1.5 ps-4"
        >
          <AskIcon className="mb-3 h-5 w-5 flex-none" />
          <textarea
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit(draft);
              }
            }}
            rows={1}
            // An empty `auto` field counts as left-to-right, which misplaces the placeholder.
            dir={draft ? 'auto' : undefined}
            aria-label={placeholder}
            placeholder={placeholder}
            className="min-w-0 flex-1 resize-none bg-transparent py-2.5 leading-relaxed placeholder:text-muted"
          />
          {typing ? (
            <button
              type="button"
              onClick={() => chats.stop(chat.id)}
              aria-label="وقّف الإجابة"
              title="وقّف الإجابة"
              className="flex h-11 w-11 flex-none items-center justify-center rounded-lg bg-ink text-canvas transition-opacity hover:opacity-90"
            >
              <StopIcon className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim() || !ready}
              aria-label="ابعت السؤال"
              className="flex h-11 w-11 flex-none items-center justify-center rounded-lg bg-ink text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ForwardIcon className="h-5 w-5" />
            </button>
          )}
        </form>

        {chats.status === 'error' && (
          <p role="alert" className="text-[0.95rem] leading-relaxed text-danger">
            مش قادرين نوصل لأسئلتك المحفوظة، فمش هينفع تسأل دلوقتي. اتأكد من الإنترنت وحدّث الصفحة.
          </p>
        )}

        {exchanges.length === 0 && ready && (
          <div className="flex flex-wrap gap-2.5">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => submit(p)}
                className="min-h-[2.75rem] rounded-xl bg-room px-4 py-2 text-start text-[0.95rem] leading-relaxed transition-colors hover:bg-surface"
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {exchanges.map(({ question, answer }, i) => {
          const latest = i === 0;
          const pending = latest && typing;
          const unanswered = !pending && !answer?.content;
          return (
            <article
              key={question?.id ?? answer?.id}
              className={`flex flex-col gap-3 ${latest ? '' : 'border-t border-line pt-5'}`}
            >
              {question && (
                <h2 dir="auto" className="whitespace-pre-wrap break-words text-lg font-bold leading-relaxed">
                  {question.content}
                </h2>
              )}

              {pending && !answer?.content && (
                <p role="status" className="flex items-center gap-3 text-[0.95rem] leading-relaxed text-muted">
                  <span className="h-2.5 w-2.5 flex-none animate-breathe rounded-full bg-brand" />
                  بندوّر في الكورس على إجابتك. {lessonId ? 'كمّل الفيديو، وهتلاقيها هنا.' : 'ممكن تاخد شوية.'}
                </p>
              )}

              {answer?.content && (
                <Answer
                  message={answer}
                  streaming={pending}
                  onRate={(rating) => chats.rate(chat!.id, answer.id, rating)}
                  onRetry={latest ? () => chats.retry(chat!.id) : undefined}
                  onClipPlay={onClipPlay}
                />
              )}

              {unanswered && (
                <div className="flex flex-wrap items-center gap-3">
                  <p className={`text-[0.95rem] ${answer?.failed ? 'text-danger' : 'text-muted'}`}>
                    {answer?.failed ? 'معرفناش نجيب الإجابة.' : 'السؤال ده وقف قبل ما الإجابة توصل.'}
                  </p>
                  {latest && (
                    <button
                      type="button"
                      onClick={() => chats.retry(chat!.id)}
                      className="flex min-h-[2.75rem] items-center gap-2 rounded-xl bg-room px-4 text-[0.95rem] font-semibold transition-colors hover:bg-surface"
                    >
                      <RegenerateIcon className="h-4 w-4" />
                      اسأل تاني
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </section>
    );
  },
);

QuestionPanel.displayName = 'QuestionPanel';

export default QuestionPanel;
