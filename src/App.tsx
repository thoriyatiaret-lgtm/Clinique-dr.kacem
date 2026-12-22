import React, { useState, useEffect, useCallback } from 'react';
import { MotionConfig } from 'framer-motion';
import { ClinicProvider, useClinic } from './store/ClinicContext';
import { PublicWebsite } from './components/PublicWebsite';
import { DemoLoginModal } from './components/DemoLoginModal';
import { DashboardLayout } from './components/dashboard/DashboardLayout';
import { ToastContainer } from './components/ToastContainer';
import { CinematicIntro } from './components/fx/CinematicIntro';

type AppRoute = 'public' | 'login' | 'dashboard';
const INTRO_KEY = 'velvet_intro_seen_v1';

const AppRouter: React.FC = () => {
  const { isAuthenticated, logoutDemo } = useClinic();
  const [route, setRoute] = useState<AppRoute>(() =>
    isAuthenticated ? 'dashboard' : 'public'
  );
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      return !isAuthenticated && sessionStorage.getItem(INTRO_KEY) !== 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (route === 'dashboard' && !isAuthenticated) {
      setRoute('login');
    }
  }, [route, isAuthenticated]);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
    try {
      sessionStorage.setItem(INTRO_KEY, 'true');
    } catch {
      // ignore
    }
  }, []);

  const handleReplayIntro = useCallback(() => {
    setShowIntro(true);
  }, []);

  const handleOpenDoctorDemo = () => {
    if (isAuthenticated) {
      setRoute('dashboard');
    } else {
      setRoute('login');
    }
    window.scrollTo({ top: 0 });
  };

  const handleLogout = () => {
    logoutDemo();
    setRoute('public');
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      <CinematicIntro visible={showIntro} onComplete={handleIntroComplete} />
      {route === 'public' && (
        <PublicWebsite
          onOpenDoctorDemo={handleOpenDoctorDemo}
          onReplayIntro={handleReplayIntro}
        />
      )}
      {route === 'login' && (
        <DemoLoginModal
          onSuccess={() => {
            setRoute('dashboard');
            window.scrollTo({ top: 0 });
          }}
          onBack={() => {
            setRoute('public');
            window.scrollTo({ top: 0 });
          }}
        />
      )}
      {route === 'dashboard' && isAuthenticated && (
        <DashboardLayout
          onBackToWebsite={() => {
            setRoute('public');
            window.scrollTo({ top: 0 });
          }}
          onLogout={handleLogout}
        />
      )}
      <ToastContainer />
    </>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ClinicProvider>
        <AppRouter />
      </ClinicProvider>
    </MotionConfig>
  );
}
