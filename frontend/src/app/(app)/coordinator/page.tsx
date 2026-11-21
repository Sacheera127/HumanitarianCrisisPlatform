"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CoordinatorRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/dashboard/coordinator");
  }, [router]);
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#005288] border-t-transparent" />
        <p className="text-xs font-semibold text-slate-500">Connecting to Emergency Coordinator Incident Command…</p>
      </div>
    </div>
  );
}
