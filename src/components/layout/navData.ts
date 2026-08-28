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
    { path: "/matters", label: "Matters", icon: Briefcase, description: "Case management", color: "text-accent" },
    { path: "/clients", label: "Clients", icon: Users, description: "Client profiles", color: "text-accent" },
    { path: "/calendar", label: "Calendar", icon: Calendar, description: "Schedule & deadlines", color: "text-accent" },
  ],
  secondary: [
    { path: "/intake", label: "Intake & CRM", icon: UserPlus, description: "Leads & pipeline", color: "text-accent" },
    { path: "/billing", label: "Billing", icon: DollarSign, description: "Time & invoices", color: "text-accent" },
    { path: "/documents", label: "Documents", icon: FileText, description: "Files & templates", color: "text-accent" },
    { path: "/reports", label: "Reports", icon: BarChart3, description: "Custom reports", color: "text-accent" },
    { path: "/esignatures", label: "E-Signatures", icon: PenSquare, description: "Digital signing", color: "text-accent" },
    { path: "/trust-accounting", label: "Trust Accounting", icon: Scale, description: "IOLTA & trust", color: "text-accent" },
    // SMS Messaging is hidden until a real SMS gateway (e.g. Africa's
    // Talking) is integrated — the current page only queues rows locally.
    // { path: "/sms", label: "SMS Messaging", icon: MessageSquare, description: "Text clients", color: "text-accent" },
    { path: "/ai", label: "AI", icon: Sparkles, description: "AI command center", color: "text-accent" },
  ],
  settings: [
    { path: "/settings", label: "Settings", icon: SettingsIcon, description: "Firm settings", color: "text-accent" },
  ],
};

export const mobileNavItems: MobileNavItem[] = [
  { path: "/", label: "Home", icon: Home, color: "text-accent", isPrimary: true },
  { path: "/matters", label: "Matters", icon: Briefcase, color: "text-accent", isPrimary: true },
  { path: "/clients", label: "Clients", icon: Users, color: "text-accent", isPrimary: true },
  { path: "/calendar", label: "Calendar", icon: Calendar, color: "text-accent", isPrimary: true },
  { path: "/intake", label: "Intake & CRM", icon: UserPlus, color: "text-accent", isPrimary: false },
  { path: "/billing", label: "Billing", icon: DollarSign, color: "text-accent", isPrimary: false },
  { path: "/documents", label: "Documents", icon: FileText, color: "text-accent", isPrimary: false },
  { path: "/reports", label: "Reports", icon: BarChart3, color: "text-accent", isPrimary: false },
  { path: "/esignatures", label: "E-Signatures", icon: PenSquare, color: "text-accent", isPrimary: false },
  { path: "/trust-accounting", label: "Trust Accounting", icon: Scale, color: "text-accent", isPrimary: false },
  // Hidden until a real SMS gateway exists — see navSections.secondary.
  // { path: "/sms", label: "SMS Messaging", icon: MessageSquare, color: "text-accent", isPrimary: false },
  { path: "/ai", label: "AI", icon: Sparkles, color: "text-accent", isPrimary: false },
  { path: "/settings", label: "Settings", icon: SettingsIcon, color: "text-accent", isPrimary: false },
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
