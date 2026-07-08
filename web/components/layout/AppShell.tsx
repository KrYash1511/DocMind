"use client";

import { FileStack, Menu, Quote, Search } from "lucide-react";
import * as React from "react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { Sheet, SheetContent } from "@/components/ui/Sheet";
import { Tooltip, TooltipProvider } from "@/components/ui/Tooltip";
import { cn } from "@/lib/utils";

export interface AppShellHandle {
  openDrawer: () => void;
  openSidebar: () => void;
}

export const AppShell = React.forwardRef<
  AppShellHandle,
  {
    sidebar: React.ReactNode;
    chat: React.ReactNode;
    drawer: React.ReactNode;
    statusLabel: string;
    statusTone: "ready" | "busy" | "error";
    onOpenCommandPalette: () => void;
  }
>(function AppShell({ sidebar, chat, drawer, statusLabel, statusTone, onOpenCommandPalette }, ref) {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  React.useImperativeHandle(ref, () => ({
    openDrawer: () => setDrawerOpen(true),
    openSidebar: () => setSidebarOpen(true),
  }));

  const toneClass = {
    ready: "bg-success/15 text-success",
    busy: "bg-accent/15 text-accent",
    error: "bg-danger/15 text-danger",
  }[statusTone];

  return (
    <div className="flex h-dvh flex-col bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border px-3 sm:px-4">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open documents"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-sm font-bold text-accent-foreground">
              D
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold leading-tight">DocMindAI</p>
              <p className="text-[11px] leading-tight text-muted">Grounded PDF intelligence</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className={cn("hidden rounded-full px-3 py-1 text-xs font-semibold sm:inline-block", toneClass)}>
            {statusLabel}
          </span>
          <TooltipProvider delayDuration={300}>
            <Tooltip label="Search (Ctrl+K)">
              <Button variant="ghost" size="icon" aria-label="Search documents" onClick={onOpenCommandPalette}>
                <Search className="h-4 w-4" />
              </Button>
            </Tooltip>
          </TooltipProvider>
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            className="xl:hidden"
            aria-label="Open citation sources"
            onClick={() => setDrawerOpen(true)}
          >
            <Quote className="h-5 w-5" />
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-75 shrink-0 border-r border-border p-4 lg:block">{sidebar}</aside>

        <main className="flex min-w-0 flex-1 flex-col">{chat}</main>

        <aside className="hidden w-85 shrink-0 border-l border-border p-4 xl:block">{drawer}</aside>
      </div>

      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" title="Documents">
          {sidebar}
        </SheetContent>
      </Sheet>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" title="Sources">
          {drawer}
        </SheetContent>
      </Sheet>

      <Button
        variant="default"
        size="icon"
        aria-label="Browse documents"
        onClick={() => setSidebarOpen(true)}
        className="fixed bottom-4 left-4 z-30 h-11 w-11 rounded-full shadow-lg lg:hidden"
      >
        <FileStack className="h-5 w-5" />
      </Button>
    </div>
  );
});
