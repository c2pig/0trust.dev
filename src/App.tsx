import React, { useEffect, useState } from 'react';
import { AppRoute } from './types';
import { LIVE_LAB_MANIFESTS, resolveLabTargetUrl, type LabManifest } from './contracts/labManifest';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { CampusPage } from './pages/CampusPage';
import { ObservabilityPage } from './pages/ObservabilityPage';
import { DesignSystemPage } from './pages/DesignSystemPage';
import { ContactModal } from './components/home/HomeModals';
import './styles/home.css';

const INTERNAL_ROUTES = new Set<AppRoute>(['home', 'campus', 'observability', 'design-system']);

const HUB_ORIGIN = 'https://0trust.dev';
const LAB_ORIGIN = 'https://lab.0trust.dev';

function isLabHost(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname === 'lab.0trust.dev';
}

function detectInitialRoute(): AppRoute {
  const hash = window.location.hash.replace('#', '');
  const path = window.location.pathname;
  if (isLabHost() && (path === '/' || path === '')) {
    return 'campus';
  }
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

function redirectToStandaloneLab(
  route: Exclude<AppRoute, 'home' | 'campus' | 'observability' | 'design-system'>
): void {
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
  const [isContactOpen, setIsContactOpen] = useState(false);

  useEffect(() => {
    if (!INTERNAL_ROUTES.has(route)) {
      redirectToStandaloneLab(
        route as Exclude<AppRoute, 'home' | 'campus' | 'observability' | 'design-system'>
      );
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
    if (!INTERNAL_ROUTES.has(nextRoute)) {
      redirectToStandaloneLab(
        nextRoute as Exclude<AppRoute, 'home' | 'campus' | 'observability' | 'design-system'>
      );
      return;
    }

    if (nextRoute === 'campus') {
      if (!isLabHost()) {
        window.location.href = `${LAB_ORIGIN}/`;
        return;
      }
      setRoute('campus');
      if (window.location.pathname !== '/' || window.location.hash) {
        window.history.pushState(null, '', '/');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const targetPath =
      nextRoute === 'observability'
        ? '/observability'
        : nextRoute === 'design-system'
          ? '/design-system'
          : '/';

    if (isLabHost()) {
      window.location.href = `${HUB_ORIGIN}${targetPath}`;
      return;
    }

    setRoute(nextRoute);
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div>
      <Navbar
        activeRoute={route}
        onNavigate={navigate}
        onOpenContact={() => setIsContactOpen(true)}
      />
      {route === 'campus' ? (
        <CampusPage onLaunchLab={(labId) => navigate(labId)} />
      ) : route === 'observability' ? (
        <ObservabilityPage onBackHome={() => navigate('home')} />
      ) : route === 'design-system' ? (
        <DesignSystemPage onBackHome={() => navigate('home')} />
      ) : (
        <HomePage
          onLaunchLab={(labId) => navigate(labId)}
          onOpenContact={() => setIsContactOpen(true)}
        />
      )}
      <ContactModal isOpen={isContactOpen} onClose={() => setIsContactOpen(false)} />
    </div>
  );
}
