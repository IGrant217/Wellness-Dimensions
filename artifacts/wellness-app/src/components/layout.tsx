import { Sidebar } from "./sidebar";
import { FloatingWheelButton } from "./floating-wheel-button";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="md:pl-[220px] pb-24 md:pb-8 flex flex-col min-h-screen max-w-7xl mx-auto">
        <div className="flex-1 p-4 md:p-8">
          {children}
        </div>
      </main>
      <FloatingWheelButton />
    </div>
  );
}
