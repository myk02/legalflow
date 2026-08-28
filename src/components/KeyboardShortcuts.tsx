import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";

interface ShortcutConfig {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  action: () => void;
  description: string;
}

const KeyboardShortcuts = () => {
  const navigate = useNavigate();

  const shortcuts: ShortcutConfig[] = useMemo(() => [
    // Navigation shortcuts
    {
      key: "h",
      ctrl: true,
      description: "Go to Dashboard",
      action: () => navigate("/"),
    },
    {
      key: "c",
      ctrl: true,
      shift: true,
      description: "Go to Clients",
      action: () => navigate("/clients"),
    },
    {
      key: "m",
      ctrl: true,
      shift: true,
      description: "Go to Matters",
      action: () => navigate("/matters"),
    },
    {
      key: "t",
      ctrl: true,
      shift: true,
      description: "Log Time Entry",
      action: () => navigate("/billing"),
    },
    {
      key: "b",
      ctrl: true,
      shift: true,
      description: "Go to Billing",
      action: () => navigate("/billing"),
    },
    {
      key: "r",
      ctrl: true,
      shift: true,
      description: "View Reports",
      action: () => navigate("/reports"),
    },
    {
      key: "d",
      ctrl: true,
      shift: true,
      description: "Go to Documents",
      action: () => navigate("/documents"),
    },
    {
      key: "l",
      ctrl: true,
      shift: true,
      description: "Go to Calendar",
      action: () => navigate("/calendar"),
    },
    {
      key: "i",
      ctrl: true,
      shift: true,
      description: "Go to Intake & CRM",
      action: () => navigate("/intake"),
    },
    {
      key: ",",
      ctrl: true,
      description: "Open Settings",
      action: () => navigate("/settings"),
    },
    // Quick action shortcuts
    {
      key: "n",
      ctrl: true,
      shift: true,
      description: "New Client",
      action: () => navigate("/clients/new"),
    },
    {
      key: "m",
      ctrl: true,
      alt: true,
      description: "New Matter",
      action: () => navigate("/matters/new"),
    },
  ], [navigate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      const shortcut = shortcuts.find((s) => {
        const keyMatch = e.key.toLowerCase() === s.key.toLowerCase();
        // Only check if required modifiers are pressed, don't require absence of others
        const ctrlMatch = s.ctrl ? (e.ctrlKey || e.metaKey) : !e.ctrlKey && !e.metaKey;
        const shiftMatch = s.shift ? e.shiftKey : !e.shiftKey;
        const altMatch = s.alt ? e.altKey : !e.altKey;

        return keyMatch && ctrlMatch && shiftMatch && altMatch;
      });

      if (shortcut) {
        e.preventDefault();
        shortcut.action();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [shortcuts]);

  return null; // This component doesn't render anything
};

export default KeyboardShortcuts;
