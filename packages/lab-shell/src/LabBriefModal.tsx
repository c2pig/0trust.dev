import React, { useEffect, useState } from 'react';
import { LayoutGrid, X } from 'lucide-react';

export interface LabBriefTab {
  id: string;
  label: string;
  content: React.ReactNode;
}

export interface LabBriefModalProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  tabs?: LabBriefTab[];
  scenariosContent?: React.ReactNode;
  objectiveContent?: React.ReactNode;
  architectureContent?: React.ReactNode;
  defaultTabId?: string;
  ariaLabel?: string;
  maxWidth?: string;
  children?: React.ReactNode;
}

export function LabBriefModal({
  open,
  onClose,
  title,
  subtitle,
  tabs,
  scenariosContent,
  objectiveContent,
  architectureContent,
  defaultTabId,
  ariaLabel = 'Lab Brief',
  maxWidth = '940px',
  children
}: LabBriefModalProps): React.ReactElement | null {
  const resolvedTabs: LabBriefTab[] =
    tabs ??
    [
      ...(scenariosContent !== undefined
        ? [{ id: 'scenarios', label: '1. Scenarios', content: scenariosContent }]
        : []),
      ...(objectiveContent !== undefined
        ? [{ id: 'objective', label: '2. Objective', content: objectiveContent }]
        : []),
      ...(architectureContent !== undefined
        ? [{ id: 'architecture', label: '3. Architecture', content: architectureContent }]
        : [])
    ];

  const [activeTabId, setActiveTabId] = useState<string>(
    defaultTabId ?? resolvedTabs[0]?.id ?? 'scenarios'
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (resolvedTabs.length > 0 && !resolvedTabs.some((t) => t.id === activeTabId)) {
      setActiveTabId(resolvedTabs[0].id);
    }
  }, [resolvedTabs, activeTabId]);

  if (!open) return null;

  const activeTab = resolvedTabs.find((t) => t.id === activeTabId) ?? resolvedTabs[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(3px)',
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '20px 16px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth,
          margin: 'auto',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            backgroundColor: 'var(--bg-canvas)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '6px',
                backgroundColor: 'var(--accent-primary-dim)',
                color: 'var(--accent-primary-ink)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <LayoutGrid size={15} />
            </span>
            <div>
              <h2 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                {title}
              </h2>
              {subtitle && (
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {subtitle}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm"
            aria-label="Close Lab Brief"
            style={{ padding: '4px 8px' }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Tab Switcher */}
        {resolvedTabs.length > 0 && (
          <div
            role="tablist"
            aria-label={ariaLabel}
            style={{
              display: 'flex',
              gap: '4px',
              padding: '8px 18px',
              borderBottom: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              flexWrap: 'wrap'
            }}
          >
            {resolvedTabs.map((tab) => {
              const isActive = tab.id === activeTab?.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTabId(tab.id)}
                  className="btn btn-sm"
                  style={{
                    backgroundColor: isActive ? 'var(--accent-primary-dim)' : 'transparent',
                    borderColor: isActive ? 'var(--accent-primary-border)' : 'transparent',
                    color: isActive ? 'var(--accent-primary-ink)' : 'var(--text-secondary)',
                    fontWeight: isActive ? 700 : 500
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Modal Body */}
        <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {activeTab ? activeTab.content : children}
        </div>
      </div>
    </div>
  );
}
