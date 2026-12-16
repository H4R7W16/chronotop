import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import { LoadingState } from './components/layout/LoadingState.js';
import { Header } from './components/layout/Header.js';
import { ModulePicker } from './components/module/ModulePicker.js';
import { LoginPage } from './pages/LoginPage.js';
import { RegisterPage } from './pages/RegisterPage.js';
import { useChronotopStore } from './store/useChronotopStore.js';
import { useAuthStore } from './store/useAuthStore.js';
import { ErrorBoundary } from './components/system/ErrorBoundary.js';
import { ToastHost } from './components/system/ToastHost.js';
import { isStaticDemo } from './config.js';

// The module library does not need the map engine or the editor.
const LearningLayout = lazy(() => import('./components/layout/LearningLayout.js').then(m => ({ default: m.LearningLayout })));
const AuthoringLayout = lazy(() => import('./components/layout/AuthoringLayout.js').then(m => ({ default: m.AuthoringLayout })));
const ExportView = lazy(() => import('./components/export/ExportView.js').then(m => ({ default: m.ExportView })));
const BegrifflicheView = lazy(() => import('./components/concept/BegrifflicheView.js').then(m => ({ default: m.BegrifflicheView })));
const PrintView = lazy(() => import('./pages/PrintView.js').then(m => ({ default: m.PrintView })));

function AppShell({ children }: { children: React.ReactNode }) {
  const fullscreen = useChronotopStore(s => s.fullscreen);
  const setFullscreen = useChronotopStore(s => s.setFullscreen);

  // ESC beendet den Vollbild-Modus
  useEffect(() => {
    if (!fullscreen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [fullscreen, setFullscreen]);

  return (
    <div className="flex flex-col h-screen h-dvh bg-white">
      {!fullscreen && <Header />}
      <main className="flex-1 min-h-0 overflow-hidden">
        <Suspense fallback={<LoadingState/>}>{children}</Suspense>
      </main>
    </div>
  );
}

export default function App() {
  const initAuth = useAuthStore(s => s.init);
  const Router = isStaticDemo ? HashRouter : BrowserRouter;

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return (
    <ErrorBoundary>
      <Router>
        <Routes>
          <Route path="/login" element={isStaticDemo ? <Navigate to="/" replace /> : <LoginPage />} />
          <Route path="/register" element={isStaticDemo ? <Navigate to="/" replace /> : <RegisterPage />} />
          <Route path="/print/:moduleId" element={<Suspense fallback={<LoadingState/>}><PrintView /></Suspense>} />
          <Route
            path="*"
            element={
              <AppShell>
                <Routes>
                  <Route path="/" element={<ModulePicker />} />
                  <Route path="/learn/:moduleId" element={<LearningLayout />} />
                  <Route path="/concepts/:moduleId" element={<BegrifflicheView />} />
                  <Route path="/author/:moduleId" element={<AuthoringLayout />} />
                  <Route path="/export/:moduleId" element={<ExportView />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AppShell>
            }
          />
        </Routes>
      </Router>
      <ToastHost />
    </ErrorBoundary>
  );
}
