"use client";

export interface Tab {
  id: string;
  label: string;
  icon: string;
  badge?: number;
  disabled?: boolean;
}

interface TabNavigationProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (tabId: string) => void;
}

export default function TabNavigation({ tabs, activeTab, onChange }: TabNavigationProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
      <div className="flex items-center overflow-x-auto" role="tablist">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              disabled={tab.disabled}
              onClick={() => !tab.disabled && onChange(tab.id)}
              className={`group relative flex items-center gap-2 px-5 py-4 text-sm font-semibold whitespace-nowrap transition-all border-b-2 ${
                isActive
                  ? 'border-[#F97316] text-[#F97316] bg-orange-50/50'
                  : tab.disabled
                  ? 'border-transparent text-slate-300 cursor-not-allowed'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="text-lg">{tab.icon}</span>
              <span>{tab.label}</span>
              
              {/* Badge */}
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className={`ml-1 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full text-[10px] font-bold ${
                  isActive
                    ? 'bg-[#F97316] text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}>
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              )}

              {/* Active Indicator */}
              {isActive && (
                <span
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#F97316]"
                  style={{ transition: 'all 0.3s ease' }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
