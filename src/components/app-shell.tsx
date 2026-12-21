import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  CircleHelp,
  Compass,
  HardDrive,
  LayoutDashboard,
  LibraryBig,
  MapPinned,
  Menu,
  NotebookPen,
  Route as RouteIcon,
  Settings,
  WalletCards,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { useExpeditionStore } from "@/lib/expedition-store";
import { cn } from "@/lib/utils";

const navigation: { to: string; label: string; icon: LucideIcon }[] = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/itinerary", label: "Itinerary", icon: RouteIcon },
  { to: "/places", label: "Places & Experiences", icon: MapPinned },
  { to: "/journal", label: "Journal", icon: NotebookPen },
  { to: "/budget", label: "Budget", icon: WalletCards },
  { to: "/research", label: "Research Library", icon: LibraryBig },
  { to: "/settings", label: "Settings", icon: Settings },
];

function Brand() {
  return (
    <Link
      to="/"
      className="group flex items-center gap-3 rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary text-primary-foreground">
        <Compass className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block font-serif text-lg font-semibold leading-5 text-foreground">
          World Is a Classroom
        </span>
        <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Expedition field notes
        </span>
      </span>
    </Link>
  );
}

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <nav aria-label="Main navigation" className="space-y-1">
      {navigation.map(({ to, label, icon: Icon }) => {
        const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
        return (
          <Link
            key={to}
            to={to}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function StorageNote() {
  return (
    <div className="rounded-md border border-border bg-card p-3 text-xs leading-5 text-muted-foreground">
      <div className="mb-1 flex items-center gap-2 font-medium text-foreground">
        <HardDrive className="size-3.5" aria-hidden="true" />
        Local-only storage
      </div>
      Data stays in this browser unless exported.
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { storageError } = useExpeditionStore();

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="fixed left-3 top-3 z-[100] -translate-y-20 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:translate-y-0"
      >
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-border bg-sidebar lg:flex">
        <div className="px-5 pb-7 pt-7">
          <Brand />
        </div>
        <div className="flex-1 overflow-y-auto px-3">
          <Navigation />
        </div>
        <div className="space-y-3 p-4">
          <StorageNote />
          <Link
            to="/help"
            className="flex min-h-10 items-center gap-3 rounded-md px-3 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <CircleHelp className="size-4" aria-hidden="true" />
            Help & data guide
          </Link>
          <p className="px-3 text-[11px] text-muted-foreground">
            Batch 1 · Your notebook, on your device
          </p>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur lg:hidden">
        <Brand />
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Open navigation">
              <Menu aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-[88vw] max-w-sm flex-col bg-sidebar p-0">
            <SheetHeader className="border-b border-border p-5 text-left">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SheetDescription className="sr-only">Choose a notebook section</SheetDescription>
              <Brand />
            </SheetHeader>
            <div className="flex-1 overflow-y-auto p-3">
              <Navigation onNavigate={() => setMenuOpen(false)} />
            </div>
            <div className="space-y-3 p-4">
              <StorageNote />
              <Link
                to="/help"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-10 items-center gap-3 rounded-md px-3 text-sm text-muted-foreground"
              >
                <CircleHelp className="size-4" aria-hidden="true" />
                Help & data guide
              </Link>
            </div>
          </SheetContent>
        </Sheet>
      </header>

      <div className="lg:pl-72">
        <main id="main-content" className="atlas-grid min-h-screen">
          {storageError ? (
            <div
              role="alert"
              className="border-b border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground sm:px-8"
            >
              {storageError}
            </div>
          ) : null}
          <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-8 sm:py-10 xl:px-12">
            {children}
          </div>
        </main>
      </div>
      <Toaster position="bottom-right" richColors />
    </div>
  );
}