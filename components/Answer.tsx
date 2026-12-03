import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Message } from '../types';
import { getVideoUrl } from '../services/api';
import { CheckIcon, CopyIcon, RegenerateIcon, ThumbsDownIcon, ThumbsUpIcon } from './icons';

declare global {
  interface Window {
    Prism: { highlightElement(element: Element): void };
  }
}

const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

/** Flattens ReactMarkdown's code children down to a copyable string. */
const toText = (node: React.ReactNode): string => {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(toText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return toText(node.props.children);
  return '';
};

const useCopy = (getText: () => string) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const copy = useCallback(() => {
    navigator.clipboard?.writeText(getText()).then(
      () => {
        setCopied(true);
        if (timer.current) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), 1800);
      },
      () => {},
    );
  }, [getText]);

  return [copied, copy] as const;
};

const CodeBlock: React.FC<React.PropsWithChildren<{}>> = ({ children }) => {
  const codeEl = React.Children.toArray(children).find(
    (c): c is React.ReactElement<{ className?: string; children?: React.ReactNode }> =>
      React.isValidElement(c) && c.type === 'code',
  );

  const language = codeEl?.props.className?.replace(/^language-/, '') || '';
  const source = useMemo(() => toText(codeEl?.props.children ?? children), [codeEl, children]);
  const ref = useRef<HTMLElement>(null);
  const [copied, copy] = useCopy(() => source);

  useEffect(() => {
    if (ref.current && window.Prism) window.Prism.highlightElement(ref.current);
  }, [source, language]);

  return (
    <div className="my-4 overflow-hidden rounded-xl bg-[#1e1f22]" dir="ltr">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1 text-white/75">
        <span className="font-latin text-xs">{language || 'code'}</span>
        <button
          type="button"
          onClick={copy}
          aria-label="نسخ الكود"
          className="flex h-9 w-9 items-center justify-center rounded-md transition-colors hover:bg-white/10 hover:text-white"
        >
          {copied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
        </button>
      </div>
      <pre className="!m-0 overflow-x-auto !bg-transparent !p-4 text-[13px] leading-relaxed">
        <code ref={ref} className={language ? `language-${language}` : undefined}>
          {source}
        </code>
      </pre>
    </div>
  );
};

const Clip: React.FC<{ path: string; onPlay?: () => void }> = ({ path, onPlay }) => {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="max-w-xl">
      <figcaption className="mb-2 text-[0.95rem] font-semibold">شوفها في الفيديو</figcaption>
      {failed ? (
        <p className="rounded-xl bg-room px-4 py-5 text-[0.95rem] text-muted">المقطع ده مش متاح دلوقتي.</p>
      ) : (
        <video
          key={path}
          data-clip
          controls
          playsInline
          preload="metadata"
          src={getVideoUrl(path)}
          onPlay={onPlay}
          onError={() => setFailed(true)}
          className="block aspect-video w-full rounded-xl bg-black"
        />
      )}
    </figure>
  );
};

interface AnswerProps {
  message: Message;
  /** The text is still being revealed. */
  streaming: boolean;
  onRate: (rating: 'like' | 'dislike') => void;
  onRetry?: () => void;
  onClipPlay?: () => void;
}

const Answer: React.FC<AnswerProps> = ({ message, streaming, onRate, onRetry, onClipPlay }) => {
  const rtl = useMemo(() => ARABIC.test(message.content), [message.content]);
  const [copied, copy] = useCopy(() => message.content);

  const action = (label: string, onClick: () => void, icon: React.ReactNode, pressed?: boolean) => (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      className={`flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-room hover:text-ink ${
        pressed ? 'text-brand' : 'text-muted'
      }`}
    >
      {icon}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div
        dir={rtl ? 'rtl' : 'ltr'}
        className={`prose max-w-[72ch] break-words prose-headings:font-bold prose-p:leading-[1.9] prose-li:leading-[1.8] ${
          rtl ? 'text-right' : 'text-left'
        }`}
      >
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ pre: CodeBlock }}>
          {message.content}
        </ReactMarkdown>
      </div>

      {!streaming && (
        <>
          {message.video_path && <Clip path={message.video_path} onPlay={onClipPlay} />}
          <div className="-ms-3 flex items-center">
            {action('نسخ الإجابة', copy, copied ? <CheckIcon className="h-5 w-5" /> : <CopyIcon className="h-5 w-5" />)}
            {action('إجابة مفيدة', () => onRate('like'), <ThumbsUpIcon className="h-5 w-5" solid={!!message.liked} />, !!message.liked)}
            {action('إجابة مش مفيدة', () => onRate('dislike'), <ThumbsDownIcon className="h-5 w-5" solid={!!message.disliked} />, !!message.disliked)}
            {onRetry && action('هات إجابة تانية', onRetry, <RegenerateIcon className="h-5 w-5" />)}
          </div>
        </>
      )}
    </div>
  );
};

export default Answer;
