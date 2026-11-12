export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="bg-brand-700 px-6 py-3 font-semibold text-white">Admin Console</header>
      <div className="p-6">{children}</div>
    </div>
  );
}
