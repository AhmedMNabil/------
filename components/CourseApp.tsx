import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppSettings, User } from '../types';
import { Lesson, lessonById } from '../course';
import { useChats } from '../hooks/useChats';
import { useCourseProgress } from '../hooks/useCourseProgress';
import { hrefs, navigate, useRoute } from '../hooks/useRoute';
import Header from './Header';
import MapPage from './MapPage';
import QuestionsPage from './QuestionsPage';
import SettingsModal from './SettingsModal';
import TabBar from './TabBar';
import WatchPage from './WatchPage';

const APP_NAME = 'التعليم هو الحل';

interface CourseAppProps {
  user: User;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onLogout: () => void;
}

const CourseApp: React.FC<CourseAppProps> = ({ user, settings, onUpdateSettings, onLogout }) => {
  const route = useRoute();
  const progress = useCourseProgress();
  const chats = useChats(user);
  const [selected, setSelected] = useState<Lesson>(progress.currentLesson);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Why a lesson was opened. Back, forward and shared links have no intent, so
  // they never start playing by themselves.
  const intent = useRef<{ lessonId: string; kind: 'play' | 'ask' } | null>(null);

  const openLesson = useCallback((lesson: Lesson, kind: 'play' | 'ask') => {
    intent.current = { lessonId: lesson.id, kind };
    navigate(hrefs.lesson(lesson.id));
  }, []);

  const lesson = route.page === 'lesson' ? lessonById(route.lessonId) : undefined;
  const chatId = route.page === 'questions' ? route.chatId : null;

  useEffect(() => {
    if (lesson) setSelected(lesson);
    else intent.current = null;
    document.title = lesson ? `${lesson.title} | ${APP_NAME}` : APP_NAME;
  }, [lesson]);

  useLayoutEffect(() => {
    if (route.page !== 'lesson') window.scrollTo(0, 0);
  }, [route.page, chatId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
        e.preventDefault();
        navigate(hrefs.questions('new'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="app-shell mx-auto min-h-[100dvh] max-w-[1680px]">
      <Header
        user={user}
        settings={settings}
        isAnswering={chats.typingIds.length > 0}
        isOnQuestions={route.page === 'questions'}
        onUpdateSettings={onUpdateSettings}
        onOpenLesson={(l) => openLesson(l, 'play')}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onLogout={onLogout}
      />

      {lesson ? (
        // Not keyed by lesson: the player keeps its <video> so fullscreen survives autoplay.
        <WatchPage
          lesson={lesson}
          intent={intent.current?.lessonId === lesson.id ? intent.current.kind : null}
          progress={progress}
          chats={chats}
          onOpen={openLesson}
        />
      ) : route.page === 'questions' ? (
        <QuestionsPage chats={chats} chatId={chatId} />
      ) : (
        <MapPage progress={progress} lesson={selected} onSelect={setSelected} onOpen={openLesson} />
      )}

      <TabBar
        page={route.page}
        isAnswering={chats.typingIds.length > 0}
        onContinue={() => openLesson(progress.currentLesson(), 'play')}
      />

      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          chats={chats.chats}
          onUpdateSettings={onUpdateSettings}
          onClearConversations={chats.clear}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </div>
  );
};

export default CourseApp;
