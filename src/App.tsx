import { Suspense, lazy, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import { useThemeEffect } from './hooks/useTheme';
import { initSync } from './state/sync';
import ErrorBoundary from './components/ErrorBoundary';

const TrackSheet = lazy(() => import('./pages/TrackSheet'));
const Learn = lazy(() => import('./pages/Learn'));
const Planner = lazy(() => import('./pages/Planner'));
const ReviewStudio = lazy(() => import('./pages/ReviewStudio'));
const CompanySheet = lazy(() => import('./pages/CompanySheet'));
const Stats = lazy(() => import('./pages/Stats'));
const Settings = lazy(() => import('./pages/Settings'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const AuthPage = lazy(() => import('./pages/AuthPage'));

function RouteFallback() {
  return (
    <div
      style={{
        minHeight: '45vh',
        display: 'grid',
        placeItems: 'center',
        color: 'var(--text-tertiary)',
        fontSize: '0.84rem',
      }}
    >
      Loading…
    </div>
  );
}

export default function App() {
  useThemeEffect();
  useEffect(() => initSync(), []);

  return (
    <ErrorBoundary fallbackTitle="Pace encountered an unexpected error">
      <HashRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/planner" element={<Planner />} />
              <Route path="/review" element={<ReviewStudio />} />
              <Route path="/track/:trackId" element={<TrackSheet />} />
              <Route path="/learn/:trackId/:problemId?" element={<Learn />} />
              <Route path="/companies" element={<CompanySheet />} />
              <Route path="/company/:companyId" element={<CompanySheet />} />
              <Route path="/stats" element={<Stats />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/admin" element={<AdminPanel />} />
              <Route path="/login" element={<AuthPage initialMode="login" />} />
              <Route path="/signup" element={<AuthPage initialMode="signup" />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </HashRouter>
    </ErrorBoundary>
  );
}
