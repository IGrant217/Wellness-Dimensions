import { Link, useLocation } from "wouter";
import { Menu, Home, BookOpen, GraduationCap, Users, Gift, Sparkles, Calendar, BarChart2, User, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import { useGetAcademicResources } from "@workspace/api-client-react";

const navItems = [
  { name: "Feed", href: "/", icon: Home },
  { name: "Journal", href: "/journal", icon: BookOpen },
  { name: "Academic", href: "/academic", icon: GraduationCap },
  { name: "Community", href: "/community", icon: Users },
  { name: "Rewards", href: "/rewards", icon: Gift },
  { name: "Room", href: "/room", icon: Sparkles },
  { name: "Events", href: "/events", icon: Calendar },
  { name: "Insights", href: "/insights", icon: BarChart2 },
  { name: "Profile", href: "/profile", icon: User },
];

function QuickLinks() {
  const { data: resources } = useGetAcademicResources();

  if (!resources || resources.length === 0) return null;

  return (
    <div className="mt-4 pt-4 border-t border-sidebar-border">
      <p className="px-4 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-2">
        Quick Access
      </p>
      <div className="space-y-1">
        {resources.map((r) => (
          <a
            key={r.url}
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-4 py-2 rounded-full text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
          >
            <span className="text-base leading-none">{r.icon}</span>
            <span className="flex-1 truncate">{r.title}</span>
            <ExternalLink className="h-3 w-3 opacity-40 shrink-0" />
          </a>
        ))}
      </div>
    </div>
  );
}

export function Sidebar() {
  const [location] = useLocation();
  const [_open, setOpen] = useState(false);

  const NavLinks = () => (
    <nav className="space-y-1 mt-6">
      {navItems.map((item) => {
        const isActive = location === item.href;
        return (
          <Link key={item.name} href={item.href}>
            <span
              data-testid={`nav-${item.name.toLowerCase()}`}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-full transition-colors cursor-pointer ${
                isActive
                  ? "bg-primary text-primary-foreground font-medium"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-[220px] h-screen fixed top-0 left-0 border-r border-sidebar-border bg-sidebar p-4 z-40">
        <div className="mb-4 px-4">
          <h1 className="text-xl font-bold text-primary tracking-tight">8 Dimensions</h1>
          <p className="text-xs font-semibold text-muted-foreground tracking-widest mt-1">OF WELLNESS</p>
        </div>
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <NavLinks />
          <QuickLinks />
        </div>
      </aside>

      {/* Mobile Topbar */}
      <div className="md:hidden flex items-center justify-between p-4 border-b border-sidebar-border bg-sidebar sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <Sheet open={_open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" data-testid="mobile-menu-btn">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[240px] p-4 bg-sidebar overflow-y-auto">
              <div className="mb-6 px-2">
                <h1 className="text-xl font-bold text-primary tracking-tight">8 Dimensions</h1>
                <p className="text-xs font-semibold text-muted-foreground tracking-widest mt-1">OF WELLNESS</p>
              </div>
              <NavLinks />
              <QuickLinks />
            </SheetContent>
          </Sheet>
          <div>
            <h1 className="text-lg font-bold text-primary tracking-tight">8 Dimensions</h1>
          </div>
        </div>
      </div>
    </>
  );
}
