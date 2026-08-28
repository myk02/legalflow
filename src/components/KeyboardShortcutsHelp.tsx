/**
 * Keyboard Shortcuts Help Dialog
 * Shows all available keyboard shortcuts
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { 
  Command, 
  Search, 
  Users, 
  Briefcase, 
  FileText,
  Calendar,
  DollarSign,
  Settings,
  Keyboard,
} from "lucide-react";

interface Shortcut {
  keys: string[];
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const shortcuts: { category: string; items: Shortcut[] }[] = [
  {
    category: "General",
    items: [
      { keys: ["⌘", "K"], description: "Open command palette", icon: Command },
      { keys: ["⌘", "/"], description: "Open keyboard shortcuts", icon: Keyboard },
      { keys: ["⌘", "S"], description: "Save current form", icon: FileText },
      { keys: ["ESC"], description: "Close dialog/modal", icon: Command },
    ],
  },
  {
    category: "Navigation",
    items: [
      { keys: ["G", "H"], description: "Go to Dashboard", icon: Command },
      { keys: ["G", "C"], description: "Go to Clients", icon: Users },
      { keys: ["G", "M"], description: "Go to Matters", icon: Briefcase },
      { keys: ["G", "D"], description: "Go to Documents", icon: FileText },
      { keys: ["G", "A"], description: "Go to Calendar", icon: Calendar },
      { keys: ["G", "B"], description: "Go to Billing", icon: DollarSign },
      { keys: ["G", "S"], description: "Go to Settings", icon: Settings },
    ],
  },
  {
    category: "Actions",
    items: [
      { keys: ["C"], description: "Create new client", icon: Users },
      { keys: ["M"], description: "Create new matter", icon: Briefcase },
      { keys: ["⌘", "T"], description: "Quick time entry", icon: Calendar },
      { keys: ["T"], description: "Toggle timer", icon: Calendar },
      { keys: ["⌘", "F"], description: "Global search", icon: Search },
    ],
  },
];

export const KeyboardShortcutsHelp = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "/" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5" />
            Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription>
            Use these shortcuts to navigate and perform actions quickly
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {shortcuts.map((section) => (
            <div key={section.category}>
              <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase">
                {section.category}
              </h3>
              <div className="space-y-2">
                {section.items.map((shortcut, index) => {
                  const Icon = shortcut.icon;
                  return (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 rounded-lg border bg-card hover:bg-accent/5 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{shortcut.description}</span>
                      </div>
                      <div className="flex gap-1">
                        {shortcut.keys.map((key, i) => (
                          <Badge
                            key={i}
                            variant="secondary"
                            className="font-mono text-xs px-2 py-1"
                          >
                            {key}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t text-center text-xs text-muted-foreground">
          Press <Badge variant="secondary" className="font-mono mx-1">⌘ /</Badge> or{" "}
          <Badge variant="secondary" className="font-mono mx-1">Ctrl /</Badge> to toggle this dialog
        </div>
      </DialogContent>
    </Dialog>
  );
};
