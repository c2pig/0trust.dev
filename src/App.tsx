import React, { useEffect, useState } from 'react';
import { AppRoute } from './types';
import { LAB_HOSTS } from './contracts/hosts';
import { detectRouteFromLocation } from './routeUtils';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { DesignSystemPage } from './pages/DesignSystemPage';
import { WorkbenchHubPage } from './pages/WorkbenchHubPage';
import { ContactModal } from './components/home/HomeModals';
import './styles/workbench.css';
import './styles/home.css';

const LAB_ORIGIN = `https://${LAB_HOSTS.lab}`;

function detectInitialRoute(): AppRoute {
  return detectRouteFromLocation({
    hostname: window.location.hostname,
    pathname: window.location.pathname,
    search: window.location.search,
    hash: window.location.hash
  });
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => detectInitialRoute());
  const [isContactOpen, setIsContactOpen] = useState(false);

  useEffect(() => {
    if (route === 'labs') {
      window.location.href = `${LAB_ORIGIN}/`;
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
    if (nextRoute === 'labs') {
      window.location.href = `${LAB_ORIGIN}/`;
      return;
    }

    const targetPath = nextRoute === 'design-system' ? '/design-system' : '/';

    setRoute(nextRoute);
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (route === 'workbench-hub') {
    return <WorkbenchHubPage />;
  }

  return (
    <div>
      {route !== 'home' && (
        <Navbar
          activeRoute={route}
          onNavigate={navigate}
          onOpenContact={() => setIsContactOpen(true)}
        />
      )}
      {route === 'design-system' ? (
        <DesignSystemPage onBackHome={() => navigate('home')} />
      ) : (
        <HomePage onOpenContact={() => setIsContactOpen(true)} />
      )}
      <ContactModal isOpen={isContactOpen} onClose={() => setIsContactOpen(false)} />
    </div>
  );
}
