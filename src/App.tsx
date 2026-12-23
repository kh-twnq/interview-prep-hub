import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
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

const LearnView = lazy(() =>
  import('./views/LearnView').then((m) => ({ default: m.LearnView })),
);
const FlashcardsView = lazy(() =>
  import('./views/FlashcardsView').then((m) => ({ default: m.FlashcardsView })),
);
const QuizView = lazy(() =>
  import('./views/QuizView').then((m) => ({ default: m.QuizView })),
);
const CompanyInterviewView = lazy(() =>
  import('./views/CompanyInterviewView').then((m) => ({ default: m.CompanyInterviewView })),
);
const CvVaultView = lazy(() =>
  import('./views/CvVaultView').then((m) => ({ default: m.CvVaultView })),
);

const VALID_TABS: AppTab[] = ['dashboard', 'learn', 'quiz', 'flashcards', 'companies', 'cv'];

function parseHashRoute(): { tab: AppTab; trackId?: string; companyId?: string } {
  if (typeof window === 'undefined') return { tab: 'dashboard' };
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw) return { tab: 'dashboard' };
  const [tabPart, queryPart] = raw.split('?');
  const tab = VALID_TABS.includes(tabPart as AppTab) ? (tabPart as AppTab) : 'dashboard';
  const params = new URLSearchParams(queryPart || '');
  return {
    tab,
    trackId: params.get('track') || undefined,
    companyId: params.get('company') || undefined,
  };
}

function buildHashRoute(tab: AppTab, opts?: { trackId?: string; companyId?: string }): string {
  const params = new URLSearchParams();
  if (opts?.trackId) params.set('track', opts.trackId);
  if (opts?.companyId) params.set('company', opts.companyId);
  const qs = params.toString();
  return `#${tab}${qs ? `?${qs}` : ''}`;
}

export const App: React.FC = () => {
  const store = useProgressStore();
  const initialRoute = parseHashRoute();
  const [activeTab, setActiveTab] = useState<AppTab>(initialRoute.tab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [learnTrackId, setLearnTrackId] = useState<string | undefined>(
    initialRoute.tab === 'learn' ? initialRoute.trackId : undefined,
  );
  const [flashTrackId, setFlashTrackId] = useState<string | undefined>(
    initialRoute.tab === 'flashcards' ? initialRoute.trackId : undefined,
  );
  const [quizTrackId, setQuizTrackId] = useState<string | undefined>(
    initialRoute.tab === 'quiz' ? initialRoute.trackId : undefined,
  );
  const [startMixedQuiz, setStartMixedQuiz] = useState(false);
  const [companyId, setCompanyId] = useState<string | undefined>(
    initialRoute.tab === 'companies' ? initialRoute.companyId : undefined,
  );

  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const drawerCloseRef = useRef<HTMLButtonElement | null>(null);

  const closeDrawer = useCallback((restoreFocus = false) => {
    setMobileMenuOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => menuTriggerRef.current?.focus());
    }
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    drawerCloseRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDrawer(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen, closeDrawer]);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      setActiveTab(next.tab);
      if (next.tab === 'learn') setLearnTrackId(next.trackId);
      if (next.tab === 'flashcards') setFlashTrackId(next.trackId);
      if (next.tab === 'quiz') setQuizTrackId(next.trackId);
      if (next.tab === 'companies') setCompanyId(next.companyId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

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
    if (typeof window !== 'undefined') {
      const nextHash = buildHashRoute(tab, opts);
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const passedLessonsCount = Object.keys(store.state.passedLessons).length;
  const masteredPct = Math.round((passedLessonsCount / Math.max(1, ALL_CONCEPTS.length)) * 100);
  const unlockedQuizzes = ALL_TRACKS.filter(
    (t) =>
      isTrackUnlocked(ALL_TRACKS, t.id, store.state) &&
      getTrackProgress(t, store.state).quizUnlocked,
  ).length;

  const navItems: { id: AppTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: 'Tổng quan & Lộ trình', icon: <LayoutDashboard size={17} aria-hidden="true" /> },
    {
      id: 'learn',
      label: 'Học từng bài',
      icon: <BookOpen size={17} aria-hidden="true" />,
      badge: `${passedLessonsCount}/${ALL_CONCEPTS.length}`,
    },
    {
      id: 'quiz',
      label: 'Test chặng',
      icon: <ClipboardCheck size={17} aria-hidden="true" />,
      badge: `${unlockedQuizzes}/${ALL_TRACKS.length}`,
    },
    {
      id: 'flashcards',
      label: 'Flashcard 3D',
      icon: <Layers size={17} aria-hidden="true" />,
      badge: `${ALL_FLASHCARDS.length}`,
    },
    {
      id: 'companies',
      label: 'Phỏng vấn công ty',
      icon: <Briefcase size={17} aria-hidden="true" />,
      badge: `${COMPANY_PACKS.length}`,
    },
    {
      id: 'cv',
      label: 'Bảo vệ CV & STAR',
      icon: <FileUser size={17} aria-hidden="true" />,
      badge: `${CV_STORIES.length}`,
    },
  ];

  const themeLabel = store.state.theme === 'light' ? 'Chuyển sang chế độ tối' : 'Chuyển sang chế độ sáng';

  return (
    <div className="app-shell">
      <header className="mobile-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            ref={menuTriggerRef}
            type="button"
            className="btn btn-sm"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            aria-expanded={mobileMenuOpen}
            aria-controls="app-sidebar"
          >
            {mobileMenuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
          <span style={{ fontWeight: 700, fontSize: 15 }}>DevPrep Studio</span>
        </div>
        <button type="button" className="btn btn-sm" onClick={store.toggleTheme} aria-label={themeLabel}>
          {store.state.theme === 'light' ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
        </button>
      </header>

      {mobileMenuOpen && (
        <div
          className="drawer-backdrop"
          aria-hidden="true"
          onClick={() => closeDrawer(true)}
        />
      )}

      <aside id="app-sidebar" className={`sidebar ${mobileMenuOpen ? 'open' : ''}`} aria-label="Điều hướng chính">
        <div className="brand">
          <div className="brand-main">
            <div className="brand-icon" aria-hidden="true">DP</div>
            <div>
              <div className="brand-title">DevPrep Studio</div>
              <div className="brand-sub">Tuần tự · Active Recall</div>
            </div>
          </div>
          <button
            ref={drawerCloseRef}
            type="button"
            className="btn btn-sm drawer-close-btn"
            onClick={() => closeDrawer(true)}
            aria-label="Đóng menu điều hướng"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <nav className="nav-list" aria-label="Danh mục chính">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              aria-current={activeTab === item.id ? 'page' : undefined}
              onClick={() => navigate(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-profile">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ minWidth: 0 }}>
              <div className="sidebar-profile-name">Ngô Hoàng Khắc Tường</div>
              <div className="sidebar-profile-meta">2 YOE · Java / Spring / React</div>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              style={{ padding: 7 }}
              onClick={store.toggleTheme}
              aria-label={themeLabel}
              title={themeLabel}
            >
              {store.state.theme === 'light' ? <Moon size={15} aria-hidden="true" /> : <Sun size={15} aria-hidden="true" />}
            </button>
          </div>
          <div
            className="tabular"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11.5,
              marginTop: 10,
              color: 'var(--text-muted)',
              fontWeight: 600,
            }}
          >
            <span>Bài đã hoàn thành</span>
            <span>
              {passedLessonsCount}/{ALL_CONCEPTS.length} ({masteredPct}%)
            </span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Tiến độ hoàn thành bài học"
            aria-valuenow={masteredPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progress-fill" style={{ transform: `scaleX(${masteredPct / 100})` }} />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <Suspense
          fallback={
            <div className="card" style={{ padding: 32, color: 'var(--text-muted)' }}>
              Đang tải nội dung...
            </div>
          }
        >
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
        </Suspense>
      </main>
    </div>
  );
};

export default App;
