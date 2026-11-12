export default function ResponderLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="bg-brand-700 px-6 py-3 font-semibold text-white">Responder Console</header>
      <div className="p-6">{children}</div>
    </div>
  );
}
