import type { LucideIcon } from "lucide-react";
import {
  Building2,
  DollarSign,
  CreditCard,
  Bell,
  Palette,
  UserCircle,
  Users,
  Plug,
  Database,
} from "lucide-react";

export type SettingsSectionId =
  | "firm"
  | "billing"
  | "subscription"
  | "notifications"
  | "appearance"
  | "account"
  | "team"
  | "integrations"
  | "data";

export interface SettingsNavItem {
  id: SettingsSectionId;
  label: string;
  description: string;
  icon: LucideIcon;
  keywords?: string[];
}

export interface SettingsNavGroup {
  id: string;
  label: string;
  items: SettingsNavItem[];
}

export const SETTINGS_NAV_GROUPS: SettingsNavGroup[] = [
  {
    id: "workspace",
    label: "Workspace",
    items: [
      {
        id: "firm",
        label: "Firm profile",
        description: "Name, contact details, and practice areas",
        icon: Building2,
        keywords: ["company", "address", "email", "practice"],
      },
      {
        id: "team",
        label: "Team",
        description: "Members, invites, and roles",
        icon: Users,
        keywords: ["invite", "members", "roles", "permissions"],
      },
    ],
  },
  {
    id: "billing",
    label: "Billing",
    items: [
      {
        id: "subscription",
        label: "Subscription & plan",
        description: "LegalFlow plan, renewal, M-Pesa & card payments",
        icon: CreditCard,
        keywords: ["subscription", "plan", "upgrade", "paystack", "m-pesa", "mpesa", "renewal", "billing", "payment"],
      },
      {
        id: "billing",
        label: "Invoicing & rates",
        description: "Default rates, tax, currency, invoice numbering",
        icon: DollarSign,
        keywords: ["rate", "tax", "currency", "invoice", "prefix", "payment terms"],
      },
    ],
  },
  {
    id: "preferences",
    label: "Preferences",
    items: [
      {
        id: "notifications",
        label: "Notifications",
        description: "Email alerts and reminders",
        icon: Bell,
        keywords: ["email", "reminders", "tasks", "appointments"],
      },
      {
        id: "appearance",
        label: "Appearance",
        description: "Light and dark mode",
        icon: Palette,
        keywords: ["theme", "dark", "light"],
      },
    ],
  },
  {
    id: "account-security",
    label: "Account & security",
    items: [
      {
        id: "account",
        label: "Account & security",
        description: "Sign-in, password, and sessions",
        icon: UserCircle,
        keywords: ["password", "2fa", "sessions", "clerk"],
      },
    ],
  },
  {
    id: "connections",
    label: "Connections",
    items: [
      {
        id: "integrations",
        label: "Integrations",
        description: "Gmail for automated emails",
        icon: Plug,
        keywords: ["gmail", "google", "oauth", "email"],
      },
    ],
  },
  {
    id: "data",
    label: "Data",
    items: [
      {
        id: "data",
        label: "Export & privacy",
        description: "Download your firm data",
        icon: Database,
        keywords: ["export", "csv", "backup", "download"],
      },
    ],
  },
];

export const ALL_SETTINGS_NAV_ITEMS = SETTINGS_NAV_GROUPS.flatMap((g) => g.items);

export const DEFAULT_SETTINGS_SECTION: SettingsSectionId = "firm";

export function isSettingsSectionId(value: string | null): value is SettingsSectionId {
  return ALL_SETTINGS_NAV_ITEMS.some((item) => item.id === value);
}

export function findNavItem(id: SettingsSectionId): SettingsNavItem | undefined {
  return ALL_SETTINGS_NAV_ITEMS.find((item) => item.id === id);
}

export function settingsPath(section: SettingsSectionId = DEFAULT_SETTINGS_SECTION): string {
  return section === DEFAULT_SETTINGS_SECTION ? "/settings" : `/settings/${section}`;
}
