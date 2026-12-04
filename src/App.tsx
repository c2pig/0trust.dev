import React, { useEffect, useState } from 'react';
import { AppRoute } from './types';
import { LIVE_LAB_MANIFESTS, resolveLabTargetUrl, type LabManifest } from './contracts/labManifest';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { ObservabilityPage } from './pages/ObservabilityPage';
import { DesignSystemPage } from './pages/DesignSystemPage';

function detectInitialRoute(): AppRoute {
  const hash = window.location.hash.replace('#', '');
  const path = window.location.pathname;
  if (hash.includes('observability') || path.includes('/observability')) {
    return 'observability';
  }
  if (hash.includes('design-system') || path.includes('/design-system')) {
    return 'design-system';
  }
  for (const labId of Object.keys(LIVE_LAB_MANIFESTS) as LabManifest['id'][]) {
    if (hash.includes(labId) || path.includes(labId)) {
      return labId;
    }
  }
  return 'home';
}

function redirectToStandaloneLab(route: Exclude<AppRoute, 'home' | 'observability' | 'design-system'>): void {
  const manifest = LIVE_LAB_MANIFESTS[route];
  if (!manifest) return;
  const target = resolveLabTargetUrl(manifest);
  const search =
    window.location.search ||
    (window.location.hash.includes('?') ? `?${window.location.hash.split('?')[1]}` : '');
  window.location.href = `${target}${search}`;
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => detectInitialRoute());

  useEffect(() => {
    if (route !== 'home' && route !== 'observability' && route !== 'design-system') {
      redirectToStandaloneLab(route);
      return;
    }

    const handlePopState = () => {
      setRoute(detectInitialRoute());
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, [route]);

  const navigate = (nextRoute: AppRoute) => {
    if (nextRoute !== 'home' && nextRoute !== 'observability' && nextRoute !== 'design-system') {
      redirectToStandaloneLab(nextRoute);
      return;
    }

    setRoute(nextRoute);
    const targetPath =
      nextRoute === 'observability'
        ? '/observability'
        : nextRoute === 'design-system'
          ? '/design-system'
          : '/';
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div>
      <Navbar activeRoute={route} onNavigate={navigate} />
      {route === 'observability' ? (
        <ObservabilityPage onBackHome={() => navigate('home')} />
      ) : route === 'design-system' ? (
        <DesignSystemPage onBackHome={() => navigate('home')} />
      ) : (
        <HomePage onLaunchLab={(labId) => navigate(labId)} />
      )}
    </div>
  );
}
