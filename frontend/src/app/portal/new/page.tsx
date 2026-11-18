"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function NewRequestRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/portal?tab=new");
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="text-center text-slate-500 text-sm">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#005288] border-t-transparent mx-auto mb-2"></div>
        Opening Emergency Assistance Request Form…
      </div>
    </div>
  );
}
