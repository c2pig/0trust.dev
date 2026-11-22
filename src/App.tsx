import React, { useEffect, useState } from 'react';
import { AppRoute, PlaygroundState } from './types';
import {
  loadPlaygroundState,
  resetToCanonicalSeed,
  savePlaygroundState
} from './engine/simulationEngine';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { AgenticTransactionPage } from './pages/AgenticTransactionPage';
import { WorkforceLabPage } from './pages/WorkforceLabPage';
import { DataByokPage } from './pages/DataByokPage';
import { ResilienceTabletopPage } from './pages/ResilienceTabletopPage';

const PORTFOLIO_HOSTS = new Set(['0trust.dev', 'www.0trust.dev']);
const LAB_HOST = 'lab.0trust.dev';

function isPortfolioHost(): boolean {
  return PORTFOLIO_HOSTS.has(window.location.hostname);
}

function isLabHost(): boolean {
  return window.location.hostname === LAB_HOST;
}

function routePath(route: AppRoute): string {
  if (route === 'agentic-transaction') return '/agentic-transaction';
  if (route === 'workforce-journey') return '/workforce-journey';
  if (route === 'data-byok') return '/data-byok';
  if (route === 'resilience-tabletop') return '/resilience-tabletop';
  return '/';
}

function detectInitialRoute(): AppRoute {
  const hash = window.location.hash.replace('#', '');
  const path = window.location.pathname;
  if (
    hash.includes('workforce-journey') ||
    path.includes('workforce-journey')
  ) {
    return 'workforce-journey';
  }
  if (
    hash.includes('agentic-transaction') ||
    path.includes('agentic-transaction')
  ) {
    return 'agentic-transaction';
  }
  if (
    hash.includes('data-byok') ||
    path.includes('data-byok')
  ) {
    return 'data-byok';
  }
  if (
    hash.includes('resilience-tabletop') ||
    path.includes('resilience-tabletop')
  ) {
    return 'resilience-tabletop';
  }
  return 'home';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => detectInitialRoute());
  const [playgroundState, setPlaygroundState] = useState<PlaygroundState>(() =>
    loadPlaygroundState()
  );

  useEffect(() => {
    if (isPortfolioHost() && route !== 'home') {
      const search = window.location.search || (window.location.hash.includes('?') ? `?${window.location.hash.split('?')[1]}` : '');
      window.location.replace(`https://${LAB_HOST}${routePath(route)}${search}`);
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
    if (isPortfolioHost() && nextRoute !== 'home') {
      window.location.href = `https://${LAB_HOST}${routePath(nextRoute)}`;
      return;
    }
    if (isLabHost() && nextRoute === 'home') {
      window.location.href = 'https://0trust.dev/';
      return;
    }

    setRoute(nextRoute);
    const nextPath = routePath(nextRoute);
    if (window.location.pathname !== nextPath || window.location.hash) {
      window.history.pushState(null, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStateChange = (nextState: PlaygroundState) => {
    setPlaygroundState(nextState);
    savePlaygroundState(nextState);
  };

  const handleReset = () => {
    const fresh = resetToCanonicalSeed('MANUAL_RESET');
    setPlaygroundState(fresh);
    savePlaygroundState(fresh);
  };

  return (
    <div>
      {route === 'home' && <Navbar activeRoute={route} onNavigate={navigate} />}

      {route === 'home' ? (
        <HomePage
          onLaunchExperience={() => navigate('agentic-transaction')}
          onLaunchWorkforceLab={() => navigate('workforce-journey')}
          onLaunchDataByokLab={() => navigate('data-byok')}
          onLaunchResilienceLab={() => navigate('resilience-tabletop')}
        />
      ) : route === 'workforce-journey' ? (
        <WorkforceLabPage onBackHome={() => navigate('home')} />
      ) : route === 'data-byok' ? (
        <DataByokPage onBack={() => navigate('home')} />
      ) : route === 'resilience-tabletop' ? (
        <ResilienceTabletopPage onBack={() => navigate('home')} />
      ) : (
        <AgenticTransactionPage
          state={playgroundState}
          onChangeState={handleStateChange}
          onBackHome={() => navigate('home')}
          onResetLab={handleReset}
        />
      )}
    </div>
  );
}
