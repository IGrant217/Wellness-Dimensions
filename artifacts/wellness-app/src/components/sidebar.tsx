import { Link, useLocation } from "wouter";
import {
  Home, BookOpen, GraduationCap, Users, Gift,
  Sparkles, Calendar, BarChart2, User, Grid3X3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";

const navItems = [
  { name: "Feed",      href: "/",          icon: Home          },
  { name: "Journal",   href: "/journal",   icon: BookOpen      },
  { name: "Academic",  href: "/academic",  icon: GraduationCap },
  { name: "Community", href: "/community", icon: Users         },
  { name: "Rewards",   href: "/rewards",   icon: Gift          },
  { name: "Room",      href: "/room",      icon: Sparkles      },
  { name: "Events",    href: "/events",    icon: Calendar      },
  { name: "Insights",  href: "/insights",  icon: BarChart2     },
  { name: "Profile",   href: "/profile",   icon: User          },
];

// The 5 tabs shown in the mobile bottom bar
const bottomTabs = [
  { name: "Home",      href: "/",          icon: Home      },
  { name: "Journal",   href: "/journal",   icon: BookOpen  },
  { name: "Community", href: "/community", icon: Users     },
  { name: "Events",    href: "/events",    icon: Calendar  },
  { name: "Profile",   href: "/profile",   icon: User      },
];

export function Sidebar() {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? location === "/" : location.startsWith(href);

  /* Full nav list used in both desktop sidebar and mobile drawer */
  const NavList = ({ onClose }: { onClose?: () => void }) => (
    <nav className="space-y-0.5 mt-2">
      {navItems.map((item) => {
        const active = isActive(item.href);
        return (
          <Link key={item.name} href={item.href}>
            <span
              data-testid={`nav-${item.name.toLowerCase()}`}
              onClick={onClose}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all cursor-pointer text-sm font-medium ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              }`}
            >
              <item.icon className={`h-5 w-5 shrink-0 ${active ? "opacity-100" : "opacity-70"}`} />
              <span>{item.name}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* ── Desktop sidebar ── */}
      <aside className="hidden md:flex flex-col w-[220px] h-screen fixed top-0 left-0 border-r border-sidebar-border bg-sidebar z-40">
        {/* Brand */}
        <div className="px-5 py-5 border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
              <span className="text-white font-black text-sm">M</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground leading-tight">8 Dimensions</p>
              <p className="text-[10px] font-semibold text-muted-foreground tracking-[0.1em] uppercase">of Wellness</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-2">
          <NavList />
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-sidebar-border">
          <p className="text-[11px] text-muted-foreground/70">Maryville University</p>
        </div>
      </aside>

      {/* ── Mobile top header ── */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-sidebar-border bg-sidebar sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center shrink-0">
            <span className="text-white font-black text-xs">M</span>
          </div>
          <span className="text-base font-bold text-foreground">8 Dimensions</span>
        </div>

        {/* "All pages" drawer trigger */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" data-testid="mobile-menu-btn" className="h-9 w-9">
              <Grid3X3 className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[260px] p-0 bg-sidebar">
            <div className="px-5 py-5 border-b border-sidebar-border">
              <p className="text-base font-bold text-foreground">All Pages</p>
              <p className="text-xs text-muted-foreground mt-0.5">Jump anywhere in the app</p>
            </div>
            <div className="px-3 py-2 overflow-y-auto">
              <NavList onClose={() => setOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* ── Mobile bottom tab bar ── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-sidebar border-t border-sidebar-border">
        <div className="flex h-16 w-full">
          {bottomTabs.map((tab) => {
            const active = isActive(tab.href);
            return (
              <Link
                key={tab.name}
                href={tab.href}
                style={{ flex: 1, display: "flex", alignItems: "stretch" }}
              >
                <span
                  className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                    active ? "text-primary" : "text-muted-foreground"
                  }`}
                  style={{
                    flex: 1,
                    borderTop: active ? "3px solid var(--color-primary)" : "3px solid transparent",
                    boxSizing: "border-box",
                  }}
                >
                  <tab.icon
                    className="h-5 w-5"
                    strokeWidth={active ? 2.5 : 1.75}
                  />
                  <span className={`text-[10px] leading-none ${active ? "font-semibold" : "font-medium"}`}>
                    {tab.name}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
