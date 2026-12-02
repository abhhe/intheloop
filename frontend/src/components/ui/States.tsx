import React from "react";
import { AlertCircle, Info, Loader2 } from "lucide-react";

export function LoadingState({ label = "Loading your CareerOS workspace..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-14 px-6 text-center">
      <Loader2 className="h-7 w-7 animate-spin text-indigo-600 mb-3" aria-hidden="true" />
      <p className="text-sm font-medium text-slate-700">{label}</p>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white py-12 px-6 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        {icon}
      </div>
      <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
    >
      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export function DemoBanner({ moduleName }: { moduleName: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs sm:text-sm text-indigo-950">
      <Info className="h-4 w-4 shrink-0 mt-0.5 text-indigo-600" aria-hidden="true" />
      <span>
        <strong>Demonstration Preview ({moduleName}):</strong> Sample data is shown below for UI
        preview. Live backend persistence and AI recommendations for this module will be connected
        in the next phase.
      </span>
    </div>
  );
}
