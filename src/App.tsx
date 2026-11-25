import React, { useEffect, useState } from 'react';
import { AppRoute } from './types';
import { LIVE_LAB_MANIFESTS, resolveLabTargetUrl } from './contracts/labManifest';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { ObservabilityPage } from './pages/ObservabilityPage';

function detectInitialRoute(): AppRoute {
  const hash = window.location.hash.replace('#', '');
  const path = window.location.pathname;
  if (hash.includes('observability') || path.includes('/observability')) {
    return 'observability';
  }
  if (hash.includes('workforce-journey') || path.includes('workforce-journey')) {
    return 'workforce-journey';
  }
  if (hash.includes('agentic-transaction') || path.includes('agentic-transaction')) {
    return 'agentic-transaction';
  }
  if (hash.includes('data-byok') || path.includes('data-byok')) {
    return 'data-byok';
  }
  if (hash.includes('resilience-tabletop') || path.includes('resilience-tabletop')) {
    return 'resilience-tabletop';
  }
  if (hash.includes('secops-resilience') || path.includes('secops-resilience')) {
    return 'secops-resilience';
  }
  if (hash.includes('devsecops-gatekeeper') || path.includes('devsecops-gatekeeper')) {
    return 'devsecops-gatekeeper';
  }
  if (hash.includes('sase-tunnel') || path.includes('sase-tunnel')) {
    return 'sase-tunnel';
  }
  if (hash.includes('secops-soar') || path.includes('secops-soar')) {
    return 'secops-soar';
  }
  if (hash.includes('grc-compliance') || path.includes('grc-compliance')) {
    return 'grc-compliance';
  }
  return 'home';
}

function redirectToStandaloneLab(route: Exclude<AppRoute, 'home' | 'observability'>): void {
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
    if (route !== 'home' && route !== 'observability') {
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
    if (nextRoute !== 'home' && nextRoute !== 'observability') {
      redirectToStandaloneLab(nextRoute);
      return;
    }

    setRoute(nextRoute);
    const targetPath = nextRoute === 'observability' ? '/observability' : '/';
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
      ) : (
        <HomePage
          onLaunchExperience={() => navigate('agentic-transaction')}
          onLaunchWorkforceLab={() => navigate('workforce-journey')}
          onLaunchDataByokLab={() => navigate('data-byok')}
          onLaunchResilienceLab={() => navigate('resilience-tabletop')}
          onLaunchSecopsResilienceLab={() => navigate('secops-resilience')}
          onLaunchDevsecopsGatekeeperLab={() => navigate('devsecops-gatekeeper')}
          onLaunchSaseTunnelLab={() => navigate('sase-tunnel')}
          onLaunchSecopsSoarLab={() => navigate('secops-soar')}
          onLaunchGrcComplianceLab={() => navigate('grc-compliance')}
        />
      )}
    </div>
  );
}
