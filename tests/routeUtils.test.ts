import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { detectRouteFromLocation } from '../src/routeUtils.ts';

describe('routeUtils', () => {
  it('routes lab.0trust.dev/ to the workbench hub', () => {
    assert.equal(
      detectRouteFromLocation({
        hostname: 'lab.0trust.dev',
        pathname: '/',
        search: '',
        hash: ''
      }),
      'workbench-hub'
    );
  });

  it('routes /labs, ?route=labs, and #labs to labs', () => {
    for (const loc of [
      { hostname: '0trust.dev', pathname: '/labs', search: '', hash: '' },
      { hostname: '0trust.dev', pathname: '/', search: '?route=labs', hash: '' },
      { hostname: '0trust.dev', pathname: '/', search: '', hash: '#labs' }
    ]) {
      assert.equal(detectRouteFromLocation(loc), 'labs');
    }
  });

  it('preserves graceful fallback for legacy /campus, ?route=campus, and #campus', () => {
    for (const loc of [
      { hostname: '0trust.dev', pathname: '/campus', search: '', hash: '' },
      { hostname: '0trust.dev', pathname: '/', search: '?route=campus', hash: '' },
      { hostname: '0trust.dev', pathname: '/', search: '', hash: '#campus' }
    ]) {
      assert.equal(detectRouteFromLocation(loc), 'labs');
    }
  });

  it('resolves design-system and home, and sends retired lab paths home', () => {
    for (const [pathname, route] of [
      ['/design-system', 'design-system'],
      ['/', 'home'],
      ['/workforce-journey', 'home']
    ]) {
      assert.equal(detectRouteFromLocation({ hostname: '0trust.dev', pathname, search: '', hash: '' }), route);
    }
  });
});
