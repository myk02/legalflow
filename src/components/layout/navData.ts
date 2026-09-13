import {
  Home,
  Briefcase,
  Users,
  FileText,
  Calendar,
  DollarSign,
  UserPlus,
  UserCircle,
  Settings as SettingsIcon,
  BarChart3,
  TrendingUp,
  PenSquare,
  Scale,
  MessageSquare,
  CreditCard,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { NavSections } from "./Sidebar";

export interface MobileNavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  color?: string;
  isPrimary?: boolean;
}

export const navSections: NavSections = {
  main: [
    { path: "/", label: "Dashboard", icon: Home, description: "Today's priorities", color: "text-accent" },
    { path: "/matters", label: "Matters", icon: Briefcase, description: "Active cases & pipeline", color: "text-info" },
    { path: "/clients", label: "Clients", icon: Users, description: "People & companies", color: "text-success" },
    { path: "/calendar", label: "Calendar", icon: Calendar, description: "Hearings & deadlines", color: "text-warning" },
  ],
  secondary: [
    { path: "/intake", label: "Intake & CRM", icon: UserPlus, description: "Capture & qualify leads", color: "text-accent" },
    { path: "/billing", label: "Billing", icon: DollarSign, description: "Time, invoices & payments", color: "text-success" },
    { path: "/documents", label: "Documents", icon: FileText, description: "Files & templates", color: "text-info" },
    { path: "/reports", label: "Reports", icon: BarChart3, description: "Firm performance", color: "text-warning" },
    { path: "/esignatures", label: "E-Signatures", icon: PenSquare, description: "Requests awaiting signature", color: "text-accent" },
    { path: "/trust-accounting", label: "Trust Accounting", icon: Scale, description: "Client funds & reconciliation", color: "text-success" },
    // SMS Messaging is hidden until a real SMS gateway (e.g. Africa's
    // Talking) is integrated — the current page only queues rows locally.
    // { path: "/sms", label: "SMS Messaging", icon: MessageSquare, description: "Text clients", color: "text-info" },
    { path: "/ai", label: "AI", icon: Sparkles, description: "Insights & automation", color: "text-warning" },
  ],
  settings: [
    { path: "/settings", label: "Settings", icon: SettingsIcon, description: "Firm & account", color: "text-muted-foreground" },
  ],
};

export const mobileNavItems: MobileNavItem[] = [
  { path: "/", label: "Home", icon: Home, color: "text-accent", isPrimary: true },
  { path: "/matters", label: "Matters", icon: Briefcase, color: "text-info", isPrimary: true },
  { path: "/clients", label: "Clients", icon: Users, color: "text-success", isPrimary: true },
  { path: "/calendar", label: "Calendar", icon: Calendar, color: "text-warning", isPrimary: true },
  { path: "/intake", label: "Intake & CRM", icon: UserPlus, color: "text-accent", isPrimary: false },
  { path: "/billing", label: "Billing", icon: DollarSign, color: "text-success", isPrimary: false },
  { path: "/documents", label: "Documents", icon: FileText, color: "text-info", isPrimary: false },
  { path: "/reports", label: "Reports", icon: BarChart3, color: "text-warning", isPrimary: false },
  { path: "/esignatures", label: "E-Signatures", icon: PenSquare, color: "text-accent", isPrimary: false },
  { path: "/trust-accounting", label: "Trust Accounting", icon: Scale, color: "text-success", isPrimary: false },
  // Hidden until a real SMS gateway exists — see navSections.secondary.
  // { path: "/sms", label: "SMS Messaging", icon: MessageSquare, color: "text-info", isPrimary: false },
  { path: "/ai", label: "AI", icon: Sparkles, color: "text-warning", isPrimary: false },
  { path: "/settings", label: "Settings", icon: SettingsIcon, color: "text-muted-foreground", isPrimary: false },
];

export const portalNavSections: NavSections = {
  main: [
    { path: "/portal", label: "Portal", icon: UserCircle, description: "Your cases", color: "text-accent" },
  ],
  secondary: [],
  settings: [],
};

export const portalMobileNavItems: MobileNavItem[] = [
  { path: "/portal", label: "Portal", icon: UserCircle, color: "text-accent" },
];
