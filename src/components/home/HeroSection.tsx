import React from 'react';
import { LIVE_LAB_MANIFESTS, isLabPublic } from '../../contracts/labManifest';

export const HeroSection: React.FC = () => {
  const publicLabCount = Object.values(LIVE_LAB_MANIFESTS).filter(isLabPublic).length;

  return (
    <section className="home-intro" aria-labelledby="hero-heading">
      <h1 id="hero-heading" className="home-intro-title">
        Zero Trust Interactive Labs
      </h1>
      <p className="home-intro-lead">
        A personal collection of {publicLabCount} hands-on security labs exploring identity, agentic AI, software
        supply chains, SASE, detection, and data protection. Each sandbox runs live multi-role
        scenarios you can inspect step by step.
      </p>
      <div className="home-intro-meta">
        <span>{publicLabCount} interactive labs</span>
        <span className="home-intro-sep" aria-hidden="true">·</span>
        <span>4 learning tracks</span>
        <span className="home-intro-sep" aria-hidden="true">·</span>
        <span>Open source on GitHub</span>
      </div>
    </section>
  );
};
