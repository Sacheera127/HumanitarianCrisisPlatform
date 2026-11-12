import { CrisisMap } from "@/components/map/CrisisMap";

export default function AdminPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold">Overview</h2>
      <CrisisMap />
    </div>
  );
}
