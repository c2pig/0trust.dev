import React from 'react';

export const HeroSection: React.FC = () => {
  return (
    <section className="home-intro" aria-labelledby="hero-heading">
      <h1 id="hero-heading" className="home-intro-title">
        Zero Trust Interactive Labs
      </h1>
      <p className="home-intro-lead">
        A personal collection of 9 hands-on security labs exploring identity, agentic AI, software
        supply chains, SASE, detection, and data protection. Each sandbox runs live multi-role
        scenarios you can inspect step by step.
      </p>
      <div className="home-intro-meta">
        <span>9 interactive labs</span>
        <span className="home-intro-sep" aria-hidden="true">·</span>
        <span>4 learning tracks</span>
        <span className="home-intro-sep" aria-hidden="true">·</span>
        <span>Open source on GitHub</span>
      </div>
    </section>
  );
};
