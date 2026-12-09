import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { detectRouteFromLocation, INTERNAL_ROUTES } from '../src/routeUtils.ts';

describe('routeUtils (Wave 3 canonical routes)', () => {
  it('registers home, labs, design-system, new-home, and new-lab-hub as internal routes', () => {
    assert.equal(INTERNAL_ROUTES.has('home'), true);
    assert.equal(INTERNAL_ROUTES.has('labs'), true);
    assert.equal(INTERNAL_ROUTES.has('design-system'), true);
    assert.equal(INTERNAL_ROUTES.has('new-home'), true);
    assert.equal(INTERNAL_ROUTES.has('new-lab-hub'), true);
  });

  it('routes new.0trust.dev/ to new-home and new-lab.0trust.dev/ to new-lab-hub', () => {
    assert.equal(
      detectRouteFromLocation({
        hostname: 'new.0trust.dev',
        pathname: '/',
        search: '',
        hash: ''
      }),
      'new-home'
    );
    assert.equal(
      detectRouteFromLocation({
        hostname: 'new-lab.0trust.dev',
        pathname: '/',
        search: '',
        hash: ''
      }),
      'new-lab-hub'
    );
  });

  it('routes old-lab.0trust.dev/ to labs', () => {
    assert.equal(
      detectRouteFromLocation({ hostname: 'old-lab.0trust.dev', pathname: '/', search: '', hash: '' }),
      'labs'
    );
  });

  it('routes lab.0trust.dev/ to the workbench hub', () => {
    assert.equal(
      detectRouteFromLocation({
        hostname: 'lab.0trust.dev',
        pathname: '/',
        search: '',
        hash: ''
      }),
      'new-lab-hub'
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

  it('resolves standalone lab slugs, design-system, and home', () => {
    assert.equal(
      detectRouteFromLocation({
        hostname: '0trust.dev',
        pathname: '/workforce-journey',
        search: '',
        hash: ''
      }),
      'workforce-journey'
    );
    assert.equal(
      detectRouteFromLocation({
        hostname: '0trust.dev',
        pathname: '/design-system',
        search: '',
        hash: ''
      }),
      'design-system'
    );
    assert.equal(
      detectRouteFromLocation({
        hostname: '0trust.dev',
        pathname: '/',
        search: '',
        hash: ''
      }),
      'home'
    );
  });
});
