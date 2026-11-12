"use client";

import dynamic from "next/dynamic";

export const CrisisMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => <div className="h-96 animate-pulse rounded-card bg-slate-200" />,
});
