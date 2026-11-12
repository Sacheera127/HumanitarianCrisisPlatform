import Link from "next/link";
import { Card } from "@/components/ui/Card";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-8">
      <h1 className="text-3xl font-bold">Humanitarian Crisis Platform</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {["admin", "responder", "citizen"].map((role) => (
          <Link key={role} href={`/${role}`}>
            <Card title={role[0].toUpperCase() + role.slice(1)}>Open {role} area</Card>
          </Link>
        ))}
      </div>
    </main>
  );
}
