import React, { useState } from 'react';
import type { LabManifest } from '../contracts/labManifest';
import { HeroSection } from '../components/home/HeroSection';
import { LabCatalogSection } from '../components/home/LabCatalogSection';
import { BusinessOutcomesSection } from '../components/home/BusinessOutcomesSection';
import { CaseStudyModal, ContactModal, type CaseStudyId } from '../components/home/HomeModals';

const CASE_STUDY_LAB_MAP: Record<CaseStudyId, LabManifest['id']> = {
  workforce: 'workforce-journey',
  'supply-chain': 'secops-resilience'
};

export interface HomePageProps {
  onLaunchLab: (labId: LabManifest['id']) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onLaunchLab }) => {
  const [activeCaseStudy, setActiveCaseStudy] = useState<CaseStudyId | null>(null);
  const [isContactOpen, setIsContactOpen] = useState(false);

  const scrollToOutcomes = () => {
    document.getElementById('business-outcomes')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="page-container">
      <HeroSection
        onLaunchExperience={() => onLaunchLab('agentic-transaction')}
        onScrollToOutcomes={scrollToOutcomes}
      />

      <LabCatalogSection
        onLaunchLab={onLaunchLab}
        onSelectCaseStudy={setActiveCaseStudy}
      />

      <BusinessOutcomesSection onOpenContact={() => setIsContactOpen(true)} />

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

      <ContactModal isOpen={isContactOpen} onClose={() => setIsContactOpen(false)} />
    </main>
  );
};
