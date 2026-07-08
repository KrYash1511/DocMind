"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/Button";
import { Tooltip, TooltipProvider } from "@/components/ui/Tooltip";
import { useHasMounted } from "@/hooks/useHasMounted";

const OPTIONS = [
  { value: "light", icon: Sun, label: "Light theme" },
  { value: "dark", icon: Moon, label: "Dark theme" },
  { value: "system", icon: Monitor, label: "System theme" },
] as const;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useHasMounted();

  if (!mounted) return <div className="h-9 w-27" aria-hidden />;

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex items-center gap-0.5 rounded-md bg-surface-2 p-0.5">
        {OPTIONS.map(({ value, icon: Icon, label }) => (
          <Tooltip key={value} label={label}>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={label}
              aria-pressed={theme === value}
              onClick={() => setTheme(value)}
              className={theme === value ? "bg-surface shadow-sm" : "text-muted"}
            >
              <Icon className="h-4 w-4" />
            </Button>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
