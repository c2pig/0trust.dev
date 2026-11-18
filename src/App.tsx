import React, { useEffect, useState } from 'react';
import { AppRoute, PlaygroundState } from './types';
import {
  loadPlaygroundState,
  resetToCanonicalSeed,
  savePlaygroundState
} from './engine/simulationEngine';
import { Navbar } from './components/Navbar';
import { InfraContractModal } from './components/InfraContractModal';
import { HomePage } from './pages/HomePage';
import { AgenticTransactionPage } from './pages/AgenticTransactionPage';

function detectInitialRoute(): AppRoute {
  const hash = window.location.hash.replace('#', '');
  const path = window.location.pathname;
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
  const [isInfraModalOpen, setIsInfraModalOpen] = useState(false);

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
    const nextHash = nextRoute === 'agentic-transaction' ? '#/agentic-transaction' : '#/';
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStateChange = (nextState: PlaygroundState) => {
    setPlaygroundState(nextState);
    savePlaygroundState(nextState);
  };

  const handleWeeklyOrManualReset = (reason: 'MANUAL_RESET' | 'WEEKLY_CRON_RESET' = 'MANUAL_RESET') => {
    const fresh = resetToCanonicalSeed(reason);
    setPlaygroundState(fresh);
    savePlaygroundState(fresh);
  };

  return (
    <div>
      <Navbar
        activeRoute={route}
        onNavigate={navigate}
        onOpenInfraModal={() => setIsInfraModalOpen(true)}
        lastResetUtc={playgroundState.last_weekly_reset_utc}
        nextResetUtc={playgroundState.next_weekly_reset_utc}
        onResetNow={() => handleWeeklyOrManualReset('MANUAL_RESET')}
      />

      {route === 'home' ? (
        <HomePage
          onLaunchExperience={() => navigate('agentic-transaction')}
          onOpenInfraModal={() => setIsInfraModalOpen(true)}
        />
      ) : (
        <AgenticTransactionPage
          state={playgroundState}
          onChangeState={handleStateChange}
          onBackHome={() => navigate('home')}
          onOpenInfraModal={() => setIsInfraModalOpen(true)}
        />
      )}

      <InfraContractModal
        isOpen={isInfraModalOpen}
        onClose={() => setIsInfraModalOpen(false)}
        lastResetUtc={playgroundState.last_weekly_reset_utc}
        nextResetUtc={playgroundState.next_weekly_reset_utc}
        onTriggerWeeklyReset={() => handleWeeklyOrManualReset('WEEKLY_CRON_RESET')}
      />
    </div>
  );
}
