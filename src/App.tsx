import React, { useEffect, useState } from 'react';
import { AppRoute } from './types';
import { LIVE_LAB_MANIFESTS, resolveLabTargetUrl, type LabManifest } from './contracts/labManifest';
import { detectRouteFromLocation, INTERNAL_ROUTES, isLabHostName } from './routeUtils';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { LabDirectoryPage } from './pages/LabDirectoryPage';
import { DesignSystemPage } from './pages/DesignSystemPage';
import { NewHomePage } from './pages/NewHomePage';
import { NewLabHubPage } from './pages/NewLabHubPage';
import { ContactModal } from './components/home/HomeModals';
import './styles/workbench.css';
import './styles/home.css';

const HUB_ORIGIN = 'https://0trust.dev';
const LAB_ORIGIN = 'https://lab.0trust.dev';

function isLabHost(): boolean {
  if (typeof window === 'undefined') return false;
  return isLabHostName(window.location.hostname);
}

function isLocalHost(): boolean {
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

function detectInitialRoute(): AppRoute {
  return detectRouteFromLocation({
    hostname: window.location.hostname,
    pathname: window.location.pathname,
    search: window.location.search,
    hash: window.location.hash
  });
}

function redirectToStandaloneLab(
  route: Exclude<AppRoute, 'home' | 'labs' | 'design-system' | 'new-home' | 'new-lab-hub'>
): void {
  const manifest = LIVE_LAB_MANIFESTS[route];
  if (!manifest) return;
  if (!isLabHost() && !isLocalHost()) {
    // Legacy labs live on a hidden host and are never linked from other pages.
    window.location.href = `${LAB_ORIGIN}/`;
    return;
  }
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
        route as Exclude<AppRoute, 'home' | 'labs' | 'design-system' | 'new-home' | 'new-lab-hub'>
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
        nextRoute as Exclude<AppRoute, 'home' | 'labs' | 'design-system' | 'new-home' | 'new-lab-hub'>
      );
      return;
    }

    if (nextRoute === 'labs') {
      if (!isLabHost()) {
        window.location.href = `${LAB_ORIGIN}/`;
        return;
      }
      setRoute('labs');
      if (window.location.pathname !== '/' || window.location.hash) {
        window.history.pushState(null, '', '/');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const targetPath = nextRoute === 'design-system' ? '/design-system' : '/';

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

  if (route === 'new-home') {
    return <NewHomePage />;
  }

  if (route === 'new-lab-hub') {
    return <NewLabHubPage />;
  }

  return (
    <div>
      <Navbar
        activeRoute={route}
        onNavigate={navigate}
        onOpenContact={() => setIsContactOpen(true)}
      />
      {route === 'labs' ? (
        <LabDirectoryPage onLaunchLab={(labId) => navigate(labId)} />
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
