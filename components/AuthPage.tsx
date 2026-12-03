import React, { useState } from 'react';
import { allLessons, formatLength, lessonById, toArabicDigits, totalDuration, totalLessons } from '../course';
import { login, signup } from '../services/api';
import { User } from '../types';
import { MiniMap } from './CompanyMap';
import { EyeIcon, EyeOffIcon } from './icons';
import { LogoMark } from './Logo';

interface AuthPageProps {
  onLogin: (user: User) => void;
}

/** Part of the building is filled in, the way it looks a few lessons into the course. */
const SAMPLE_WATCHED = new Set(allLessons.slice(0, 4).map((l) => l.id));
const sampleRoom = (id: string) =>
  SAMPLE_WATCHED.has(id) ? 'bg-brand' : lessonById(id)?.index === 5 ? 'bg-now' : 'bg-elevated';

const inputClass = 'h-12 min-w-0 flex-1 bg-transparent px-4 placeholder:text-muted disabled:opacity-60';

const Field: React.FC<React.PropsWithChildren<{ label: string }>> = ({ label, children }) => (
  <label className="flex flex-col gap-1.5">
    <span className="text-[0.95rem] font-semibold">{label}</span>
    <span className="field flex items-center rounded-xl bg-canvas">{children}</span>
  </label>
);

const AuthPage: React.FC<AuthPageProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLogin && !name.trim()) return setError('اكتب اسمك.');
    if (!email || !password) return setError('اكتب البريد الإلكتروني وكلمة المرور.');
    if (!isLogin && password !== confirmPassword) return setError('كلمة المرور مش زي التأكيد.');

    setError('');
    setIsLoading(true);
    try {
      onLogin(isLogin ? await login(email, password) : await signup(name.trim(), email, password));
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'حصلت مشكلة. جرّب تاني.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col lg:flex-row">
      <section className="flex flex-col gap-6 px-5 pb-2 pt-5 sm:px-10 lg:flex-1 lg:justify-between lg:py-10">
        <div className="flex items-center gap-3">
          <LogoMark size={40} alt="" />
          <p className="text-xl font-bold">التعليم هو الحل</p>
        </div>

        <div className="mx-auto hidden w-full max-w-xl lg:block">
          <MiniMap label="مبنى شركة، كل أوضة فيه درس" roomClass={sampleRoom} roomHeight={2.7} animated />
        </div>

        <div>
          <p className="text-balance text-[1.7rem] font-extrabold leading-normal sm:text-4xl sm:leading-normal lg:text-5xl lg:leading-normal">
            ابني شركتك درس درس
          </p>
          <p className="mt-1 text-muted lg:text-lg">
            {toArabicDigits(totalLessons)} درس فيديو، {formatLength(totalDuration)}
          </p>
        </div>
      </section>

      <main className="flex flex-1 items-start px-0 pt-4 sm:justify-center sm:px-10 lg:items-center lg:py-10">
        <div className="w-full bg-elevated px-5 pb-10 pt-6 sm:max-w-md sm:rounded-2xl sm:p-8">
          <h1 className="text-2xl font-extrabold leading-relaxed">{isLogin ? 'ادخل حسابك' : 'اعمل حساب جديد'}</h1>

          <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4">
            {!isLogin && (
              <Field label="الاسم">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  dir="auto"
                  className={inputClass}
                  disabled={isLoading}
                />
              </Field>
            )}
            <Field label="البريد الإلكتروني">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                autoComplete="email"
                dir="ltr"
                className={`${inputClass} font-latin`}
                disabled={isLoading}
              />
            </Field>
            <Field label="كلمة المرور">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                dir="ltr"
                className={`${inputClass} font-latin`}
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                className="flex h-12 w-12 flex-none items-center justify-center rounded-xl text-muted transition-colors hover:text-ink"
              >
                {showPassword ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
              </button>
            </Field>
            {!isLogin && (
              <Field label="أكّد كلمة المرور">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  dir="ltr"
                  className={`${inputClass} font-latin`}
                  disabled={isLoading}
                />
              </Field>
            )}

            {error && (
              <p role="alert" className="leading-relaxed text-danger">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="mt-1 h-14 rounded-xl bg-ink text-[1.05rem] font-bold text-canvas transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
            >
              {isLogin ? (isLoading ? 'بندخّلك…' : 'ادخل') : isLoading ? 'بنعمل الحساب…' : 'اعمل الحساب'}
            </button>
          </form>

          <p className="mt-4 flex flex-wrap items-center gap-x-2 text-muted">
            {isLogin ? 'معندكش حساب؟' : 'عندك حساب؟'}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="min-h-[2.75rem] font-bold text-brand hover:underline"
              disabled={isLoading}
            >
              {isLogin ? 'اعمل حساب جديد' : 'ادخل حسابك'}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};

export default AuthPage;
