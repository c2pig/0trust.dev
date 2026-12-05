import React, { useState } from 'react';
import type { LabManifest } from '../contracts/labManifest';
import { HeroSection } from '../components/home/HeroSection';
import { LabCatalogSection } from '../components/home/LabCatalogSection';
import { HomeFooter } from '../components/home/HomeFooter';
import { CaseStudyModal, type CaseStudyId } from '../components/home/HomeModals';

const CASE_STUDY_LAB_MAP: Record<CaseStudyId, LabManifest['id']> = {
  workforce: 'workforce-journey',
  'supply-chain': 'secops-resilience'
};

export interface HomePageProps {
  onLaunchLab: (labId: LabManifest['id']) => void;
  onOpenContact: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onLaunchLab, onOpenContact }) => {
  const [activeCaseStudy, setActiveCaseStudy] = useState<CaseStudyId | null>(null);

  return (
    <div className="home-shell">
      <main className="home-container">
        <HeroSection />

        <LabCatalogSection
          onLaunchLab={onLaunchLab}
          onSelectCaseStudy={setActiveCaseStudy}
        />

        <HomeFooter onOpenContact={onOpenContact} />

        <CaseStudyModal
          activeCaseStudy={activeCaseStudy}
          onClose={() => setActiveCaseStudy(null)}
          onLaunchExperience={() =>
            onLaunchLab(
              activeCaseStudy
                ? (CASE_STUDY_LAB_MAP[activeCaseStudy] ?? 'agentic-transaction')
                : 'agentic-transaction'
            )
          }
        />
      </main>
    </div>
  );
};
