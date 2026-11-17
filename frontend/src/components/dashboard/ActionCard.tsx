"use client";

interface ActionCardProps {
  title: string;
  description: string;
  icon: string;
  color?: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export default function ActionCard({
  title,
  description,
  icon,
  color = '#F97316',
  onClick,
  disabled = false,
  loading = false,
}: ActionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className={`group relative flex flex-col items-start gap-3 rounded-2xl border-2 border-slate-200 bg-white p-6 text-left transition-all min-h-[140px] ${
        disabled || loading
          ? 'cursor-not-allowed opacity-50'
          : 'hover:scale-[1.02] hover:shadow-md hover:border-[#F97316]'
      }`}
    >
      {/* Icon Circle */}
      <div
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-2xl text-white shadow-sm transition-transform group-hover:scale-110"
        style={{
          background: `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`,
        }}
      >
        {loading ? (
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" />
        ) : (
          icon
        )}
      </div>

      {/* Content */}
      <div className="flex-1">
        <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#F97316] transition-colors">
          {title}
        </h3>
        <p className="mt-1 text-sm text-slate-600 leading-snug">
          {description}
        </p>
      </div>

      {/* Arrow Icon */}
      <div className="absolute bottom-5 right-5 text-slate-400 transition-all group-hover:text-[#F97316] group-hover:translate-x-1">
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
        </svg>
      </div>
    </button>
  );
}
