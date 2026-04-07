import { Sidebar } from "./sidebar";
import { FloatingWheelButton } from "./floating-wheel-button";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      {/* md:pl-[220px] offsets for fixed desktop sidebar */}
      <main className="md:pl-[220px] min-h-screen flex flex-col">
        {/* pb-20 on mobile = clears 64px bottom tab bar + 16px gap */}
        <div className="flex-1 p-4 md:p-8 pb-20 md:pb-8">
          {children}
        </div>
      </main>
      <FloatingWheelButton />
    </div>
  );
}
