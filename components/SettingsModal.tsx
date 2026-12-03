import React, { useEffect, useRef, useState } from 'react';
import { AppSettings, Chat, RadiusPreference } from '../types';
import {
  ACCENT_SWATCHES,
  APPEARANCE_PRESETS,
  CANVAS_SWATCHES,
  DEFAULT_ACCENT_COLOR,
  DEFAULT_APPEARANCE,
  isLightColor,
  matchingAppearancePreset,
  normalizeHex,
} from '../appearance';
import { CheckIcon, CloseIcon, DownloadIcon, ResetIcon, TrashIcon } from './icons';
import { THEME_OPTIONS } from './Header';

const RADIUS_OPTIONS: { value: RadiusPreference; label: string }[] = [
  { value: 'sm', label: 'حادة' },
  { value: 'md', label: 'وسط' },
  { value: 'lg', label: 'ناعمة' },
  { value: 'xl', label: 'دائرية' },
];

const FONT_SIZE_OPTIONS: { value: AppSettings['fontSize']; label: string }[] = [
  { value: 'sm', label: 'صغير' },
  { value: 'base', label: 'وسط' },
  { value: 'lg', label: 'كبير' },
];

const LANGUAGE_OPTIONS: { value: AppSettings['language']; label: string }[] = [
  { value: 'ar', label: 'من اليمين' },
  { value: 'en', label: 'من الشمال' },
];

const smallButton =
  'flex h-11 flex-none items-center gap-2 rounded-lg bg-room px-4 text-[0.95rem] font-semibold transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50';

const Choice = <T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) => (
  <div role="group" aria-label={label} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
    <span className="font-medium">{label}</span>
    <div className="flex gap-1 rounded-xl bg-canvas p-1 max-sm:w-full">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-10 rounded-lg px-4 text-[0.95rem] font-medium transition-colors max-sm:flex-1 max-sm:px-1 ${
            value === o.value ? 'bg-elevated text-ink' : 'text-muted hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  </div>
);

const ColorRow: React.FC<{
  label: string;
  /** Empty string = follow the theme. */
  value: string;
  swatches: readonly { hex: string; label: string }[];
  autoLabel?: string;
  onChange: (hex: string) => void;
}> = ({ label, value, swatches, autoLabel, onChange }) => {
  const current = value ? normalizeHex(value) : '';
  const isCustom = !!current && !swatches.some((s) => s.hex.toLowerCase() === current);
  const ring = (selected: boolean) =>
    selected ? 'outline outline-[3px] outline-offset-2 outline-ink' : 'ring-1 ring-inset ring-line';

  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2.5">
      <span className="font-medium">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        {autoLabel && (
          <button type="button" aria-pressed={!current} onClick={() => onChange('')} className={`${smallButton} ${ring(!current)}`}>
            {autoLabel}
          </button>
        )}
        {swatches.map((s) => {
          const selected = s.hex.toLowerCase() === current;
          return (
            <button
              key={s.hex}
              type="button"
              title={s.label}
              aria-label={s.label}
              aria-pressed={selected}
              onClick={() => onChange(s.hex)}
              className={`flex h-11 w-11 items-center justify-center rounded-lg ${ring(selected)}`}
              style={{ backgroundColor: s.hex, color: isLightColor(s.hex) ? '#0B2A33' : '#fff' }}
            >
              {selected && <CheckIcon className="h-5 w-5" />}
            </button>
          );
        })}
        <label className={`${smallButton} field relative cursor-pointer ${ring(isCustom)}`}>
          {isCustom && <span className="h-5 w-5 rounded-md ring-1 ring-line" style={{ backgroundColor: current }} />}
          لون تاني
          <input
            type="color"
            value={current || DEFAULT_ACCENT_COLOR}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
      </div>
    </div>
  );
};

const exportName = (extension: string) =>
  `chat-history-${new Date().toISOString().replace(/:/g, '-').slice(0, -5)}.${extension}`;

const exportTxt = (chats: Chat[]) => {
  const text = chats
    .map((chat) => {
      const messages = chat.messages
        .filter((m) => m.content)
        .map((m) => `${m.role === 'user' ? 'السؤال' : 'الإجابة'} (${new Date(m.timestamp).toLocaleString('ar-EG')}):\n${m.content}`)
        .join('\n\n');
      return `${chat.title}\n${new Date(chat.createdAt).toLocaleString('ar-EG')}\n\n${messages}\n\n========================================\n\n`;
    })
    .join('');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = exportName('txt');
  link.click();
  URL.revokeObjectURL(url);
};

/** Prints through the browser, whose PDF output shapes Arabic correctly. */
const exportPdf = (chats: Chat[]) => {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.documentElement.dir = 'rtl';
  doc.documentElement.lang = 'ar';
  doc.title = 'أسئلتي في التعليم هو الحل';

  const add = (tag: string, text: string) => {
    const el = doc.createElement(tag);
    el.textContent = text;
    el.dir = 'auto';
    doc.body.appendChild(el);
  };
  add(
    'style',
    'body{font:12pt/1.9 Tahoma,sans-serif;color:#0B2A33}h1{font-size:17pt;margin:28pt 0 0}h2{font-size:13pt;margin:16pt 0 0}h1,h2{break-after:avoid}p{white-space:pre-wrap;margin:4pt 0}small{color:#4A666F}',
  );
  chats.forEach((chat) => {
    add('h1', chat.title);
    add('small', new Date(chat.createdAt).toLocaleString('ar-EG'));
    chat.messages.filter((m) => m.content).forEach((m) => add(m.role === 'user' ? 'h2' : 'p', m.content));
  });

  frame.contentWindow!.addEventListener('afterprint', () => window.setTimeout(() => frame.remove()));
  frame.contentWindow!.print();
};

interface SettingsModalProps {
  settings: AppSettings;
  chats: Chat[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onClearConversations: () => void;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  chats,
  onUpdateSettings,
  onClearConversations,
  onClose,
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const saved = chats.filter((c) => c.messages.length > 0);
  const activePreset = matchingAppearancePreset(settings);

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      el?.close();
      document.documentElement.style.overflow = '';
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label="الإعدادات"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-2xl animate-fade-in overflow-hidden rounded-2xl bg-elevated p-0 text-ink shadow-pop backdrop:bg-[#061A21]/60"
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
        <div className="flex items-center justify-between px-5 pb-2 pt-4 sm:px-7">
          <h2 className="text-xl font-extrabold">الإعدادات</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="اقفل الإعدادات"
            className="-me-2 flex h-11 w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-room hover:text-ink"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col gap-6 overflow-y-auto px-5 pb-7 pt-2 sm:px-7">
          <Choice label="المظهر" value={settings.theme} options={THEME_OPTIONS} onChange={(theme) => onUpdateSettings({ theme })} />
          <Choice label="حجم الخط" value={settings.fontSize} options={FONT_SIZE_OPTIONS} onChange={(fontSize) => onUpdateSettings({ fontSize })} />
          <Choice label="حواف المربعات" value={settings.radius} options={RADIUS_OPTIONS} onChange={(radius) => onUpdateSettings({ radius })} />
          <Choice label="اتجاه الصفحة" value={settings.language} options={LANGUAGE_OPTIONS} onChange={(language) => onUpdateSettings({ language })} />

          <div role="group" aria-label="ألوان جاهزة" className="flex flex-col gap-2.5 border-t border-line pt-6">
            <span className="font-medium">ألوان جاهزة</span>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {APPEARANCE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={activePreset === p.id}
                  onClick={() => onUpdateSettings({ accentColor: p.accent, canvasColor: p.canvas })}
                  className={`flex h-14 items-center gap-3 rounded-xl bg-room px-3 text-start font-medium transition-colors hover:bg-surface ${
                    activePreset === p.id ? 'outline outline-[3px] outline-offset-2 outline-ink' : ''
                  }`}
                >
                  <span
                    className="flex h-9 w-9 flex-none items-end rounded-md p-1.5 ring-1 ring-line"
                    style={{ backgroundColor: p.canvas || '#E3F0F5' }}
                  >
                    <span className="h-3 w-full rounded-[2px]" style={{ backgroundColor: p.accent }} />
                  </span>
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <ColorRow
            label="لون الدروس اللي اتفرجت عليها"
            value={settings.accentColor}
            swatches={ACCENT_SWATCHES}
            onChange={(accentColor) => onUpdateSettings({ accentColor })}
          />
          <ColorRow
            label="لون الخلفية"
            value={settings.canvasColor}
            swatches={CANVAS_SWATCHES}
            autoLabel="حسب المظهر"
            onChange={(canvasColor) => onUpdateSettings({ canvasColor })}
          />
          <button type="button" onClick={() => onUpdateSettings(DEFAULT_APPEARANCE)} className={`${smallButton} self-start`}>
            <ResetIcon className="h-4 w-4" />
            رجّع الألوان الأصلية
          </button>

          <div className="flex flex-col gap-4 border-t border-line pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-medium">نزّل أسئلتك وإجاباتها</span>
              <div className="flex gap-2">
                <button type="button" disabled={saved.length === 0} onClick={() => exportTxt(saved)} className={smallButton}>
                  <DownloadIcon className="h-4 w-4" />
                  TXT
                </button>
                <button type="button" disabled={saved.length === 0} onClick={() => exportPdf(saved)} className={smallButton}>
                  <DownloadIcon className="h-4 w-4" />
                  PDF
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-medium">
                {isConfirming ? 'تحذف كل الأسئلة؟ مش هينفع ترجّعها.' : 'احذف كل أسئلتك'}
              </span>
              {isConfirming ? (
                <div className="flex gap-2">
                  <button type="button" autoFocus onClick={() => setIsConfirming(false)} className={smallButton}>
                    سيبهم
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearConversations();
                      setIsConfirming(false);
                    }}
                    className="h-11 rounded-lg bg-ground px-4 text-[0.95rem] font-semibold text-white hover:opacity-90"
                  >
                    احذف الكل
                  </button>
                </div>
              ) : (
                <button type="button" disabled={saved.length === 0} onClick={() => setIsConfirming(true)} className={`${smallButton} text-danger`}>
                  <TrashIcon className="h-4 w-4" />
                  احذف الكل
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
};

export default SettingsModal;
