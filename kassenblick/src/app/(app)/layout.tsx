import { Sidebar } from "@/components/sidebar";

export const dynamic = "force-dynamic";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <main className="lg:pl-64">
        <div className="px-4 sm:px-6 lg:px-8 py-5 pt-20 lg:pt-8 max-w-7xl mx-auto pb-12">
          {children}
        </div>
      </main>
    </div>
  );
}
