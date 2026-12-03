import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { AppSettings, User } from './types';
import { useLocalStorage } from './utils';
import { applyAppearance, DEFAULT_APPEARANCE } from './appearance';
import { auth } from './services/firebase';
import { logout } from './services/api';
import { navigate, hrefs } from './hooks/useRoute';
import AuthPage from './components/AuthPage';
import CourseApp from './components/CourseApp';
import { SplashScreen } from './components/Logo';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [settings, setSettings] = useLocalStorage<AppSettings>('settings', {
    language: 'ar',
    fontSize: 'base',
    theme: 'system',
    ...DEFAULT_APPEARANCE,
  });

  useEffect(
    () =>
      onAuthStateChanged(auth, (firebaseUser) => {
        setUser(
          firebaseUser && {
            id: firebaseUser.uid,
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
            email: firebaseUser.email || '',
          },
        );
        setIsLoadingUser(false);
      }),
    [],
  );

  useEffect(() => {
    const root = document.documentElement;
    root.lang = settings.language;
    root.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
    root.classList.remove('font-size-sm', 'font-size-base', 'font-size-lg');
    root.classList.add(`font-size-${settings.fontSize}`);
  }, [settings.language, settings.fontSize]);

  // An explicit theme wins; 'system' follows the OS and keeps following it if
  // the user flips their OS theme while the tab is open.
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && media.matches);
      root.classList.toggle('dark', dark);
      applyAppearance({
        accentColor: settings.accentColor || DEFAULT_APPEARANCE.accentColor,
        canvasColor: settings.canvasColor || '',
        radius: settings.radius || DEFAULT_APPEARANCE.radius,
        dark,
      });
      const canvas = getComputedStyle(root).getPropertyValue('--c-canvas').trim();
      document
        .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
        .forEach((el) => (el.content = `rgb(${canvas})`));
    };

    apply();
    if (settings.theme !== 'system') return;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [settings.theme, settings.accentColor, settings.canvasColor, settings.radius]);

  if (isLoadingUser) return <SplashScreen />;
  if (!user) return <AuthPage onLogin={setUser} />;

  return (
    <CourseApp
      user={user}
      settings={settings}
      onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
      onLogout={async () => {
        await logout();
        navigate(hrefs.map);
      }}
    />
  );
};

export default App;
