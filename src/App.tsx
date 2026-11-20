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
  return 'home';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => detectInitialRoute());
  const [playgroundState, setPlaygroundState] = useState<PlaygroundState>(() =>
    loadPlaygroundState()
  );

  useEffect(() => {
    const handlePopState = () => {
      setRoute(detectInitialRoute());
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    const nextHash =
      nextRoute === 'agentic-transaction'
        ? '#/agentic-transaction'
        : nextRoute === 'workforce-journey'
          ? '#/workforce-journey'
          : '#/';
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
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
        />
      ) : route === 'workforce-journey' ? (
        <WorkforceLabPage onBackHome={() => navigate('home')} />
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
