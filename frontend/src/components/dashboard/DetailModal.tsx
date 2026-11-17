"use client";

import { useEffect, type ReactNode } from "react";
import TabNavigation, { type Tab } from "./TabNavigation";

interface DetailModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  tabs?: Tab[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  content: ReactNode;
  actions?: ReactNode;
  onClose: () => void;
}

export default function DetailModal({
  isOpen,
  title,
  subtitle,
  tabs,
  activeTab,
  onTabChange,
  content,
  actions,
  onClose,
}: DetailModalProps) {
  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden'; // Prevent body scroll

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl shadow-2xl flex flex-col animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-6 border-b border-slate-200">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
            )}
          </div>
          
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 transition"
            aria-label="Close modal"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs (if provided) */}
        {tabs && tabs.length > 0 && onTabChange && activeTab && (
          <div className="border-b border-slate-200">
            <TabNavigation
              tabs={tabs}
              activeTab={activeTab}
              onChange={onTabChange}
            />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {content}
        </div>

        {/* Actions Footer */}
        {actions && (
          <div className="flex items-center justify-end gap-3 p-6 border-t border-slate-200">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
