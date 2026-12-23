import React, { useState } from 'react';
import {
  BookOpen,
  Briefcase,
  ClipboardCheck,
  FileUser,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { ALL_CONCEPTS, ALL_FLASHCARDS, ALL_TRACKS, COMPANY_PACKS, CV_STORIES } from './data';
import { useProgressStore } from './data/store';
import { getTrackProgress, isTrackUnlocked } from './utils/keyGrader';
import { DashboardView, type AppTab } from './views/DashboardView';
import { LearnView } from './views/LearnView';
import { FlashcardsView } from './views/FlashcardsView';
import { QuizView } from './views/QuizView';
import { CompanyInterviewView } from './views/CompanyInterviewView';
import { CvVaultView } from './views/CvVaultView';

export const App: React.FC = () => {
  const store = useProgressStore();
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [learnTrackId, setLearnTrackId] = useState<string | undefined>(undefined);
  const [flashTrackId, setFlashTrackId] = useState<string | undefined>(undefined);
  const [quizTrackId, setQuizTrackId] = useState<string | undefined>(undefined);
  const [startMixedQuiz, setStartMixedQuiz] = useState(false);
  const [companyId, setCompanyId] = useState<string | undefined>(undefined);

  const navigate = (
    tab: AppTab,
    opts?: { trackId?: string; companyId?: string; startMixed?: boolean },
  ) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    if (tab === 'learn') setLearnTrackId(opts?.trackId);
    if (tab === 'flashcards') setFlashTrackId(opts?.trackId);
    if (tab === 'quiz') {
      setQuizTrackId(opts?.trackId);
      setStartMixedQuiz(Boolean(opts?.startMixed));
    }
    if (tab === 'companies') setCompanyId(opts?.companyId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const passedLessonsCount = Object.keys(store.state.passedLessons).length;
  const masteredPct = Math.round((passedLessonsCount / Math.max(1, ALL_CONCEPTS.length)) * 100);
  const unlockedQuizzes = ALL_TRACKS.filter(
    (t) =>
      isTrackUnlocked(ALL_TRACKS, t.id, store.state) &&
      getTrackProgress(t, store.state).quizUnlocked,
  ).length;

  const navItems: { id: AppTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: 'Tổng quan & Lộ trình', icon: <LayoutDashboard size={18} /> },
    {
      id: 'learn',
      label: 'Học tuần tự từng bài',
      icon: <BookOpen size={18} />,
      badge: `${passedLessonsCount}/${ALL_CONCEPTS.length}`,
    },
    {
      id: 'quiz',
      label: 'Test chặng (Unlock)',
      icon: <ClipboardCheck size={18} />,
      badge: `${unlockedQuizzes}/${ALL_TRACKS.length}`,
    },
    {
      id: 'flashcards',
      label: 'Flashcard 3D',
      icon: <Layers size={18} />,
      badge: `${ALL_FLASHCARDS.length}`,
    },
    {
      id: 'companies',
      label: 'Phỏng vấn theo công ty',
      icon: <Briefcase size={18} />,
      badge: `${COMPANY_PACKS.length}`,
    },
    {
      id: 'cv',
      label: 'Bảo vệ CV & STAR',
      icon: <FileUser size={18} />,
      badge: `${CV_STORIES.length}`,
    },
  ];

  return (
    <div className="app-shell">
      {/* Mobile Header */}
      <header className="mobile-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className="btn btn-sm"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Mở menu"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <span style={{ fontWeight: 800, fontSize: 15 }}>DevPrep Studio</span>
        </div>
        <button className="btn btn-sm" onClick={store.toggleTheme} aria-label="Đổi giao diện">
          {store.state.theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        </button>
      </header>

      {/* Sidebar */}
      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-icon">DP</div>
          <div>
            <div className="brand-title">DevPrep Studio</div>
            <div className="brand-sub">Tuần tự · Active Recall</div>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => navigate(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-profile">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className="sidebar-profile-name">Ngô Hoàng Khắc Tường</div>
              <div className="sidebar-profile-meta">2 YOE · Java / Spring / React</div>
            </div>
            <button
              className="btn btn-sm"
              style={{ padding: 7 }}
              onClick={store.toggleTheme}
              title={store.state.theme === 'light' ? 'Chế độ tối' : 'Chế độ sáng'}
            >
              {store.state.theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11.5,
              marginTop: 10,
              color: 'var(--text-muted)',
              fontWeight: 700,
            }}
          >
            <span>Bài đã hoàn thành</span>
            <span>
              {passedLessonsCount}/{ALL_CONCEPTS.length} ({masteredPct}%)
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${masteredPct}%` }} />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-area">
        {activeTab === 'dashboard' && <DashboardView store={store} onNavigate={navigate} />}
        {activeTab === 'learn' && (
          <LearnView
            store={store}
            initialTrackId={learnTrackId}
            onStartTrackQuiz={(trackId) => navigate('quiz', { trackId })}
            onStartTrackFlashcards={(trackId) => navigate('flashcards', { trackId })}
          />
        )}
        {activeTab === 'flashcards' && (
          <FlashcardsView store={store} initialTrackId={flashTrackId} />
        )}
        {activeTab === 'quiz' && (
          <QuizView
            store={store}
            initialTrackId={quizTrackId}
            autoStartMixed={startMixedQuiz}
            onMixedConsumed={() => setStartMixedQuiz(false)}
            onContinueLearning={(trackId) => navigate('learn', { trackId })}
          />
        )}
        {activeTab === 'companies' && (
          <CompanyInterviewView
            store={store}
            initialCompanyId={companyId}
            onOpenTrack={(trackId) => navigate('learn', { trackId })}
          />
        )}
        {activeTab === 'cv' && <CvVaultView store={store} />}
      </main>
    </div>
  );
};

export default App;
