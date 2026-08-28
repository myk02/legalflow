import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { SettingsSectionLayout } from "./SettingsSectionLayout";

export const AppearanceSection = () => {
  const { theme, setTheme } = useTheme();

  const options = [
    { value: "system" as const, label: "System", description: "Match this device", icon: Monitor },
    { value: "light" as const, label: "Light", description: "Bright background", icon: Sun },
    { value: "dark" as const, label: "Dark", description: "Reduced glare", icon: Moon },
  ];

  return (
    <SettingsSectionLayout
      title="Appearance"
      description="Choose how LegalFlow looks on your device. Your preference is saved in this browser."
    >
      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Theme</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Select a theme for the interface.</p>
          </div>
        </div>
        <div className="legal-panel-body pt-0">
          <table className="w-full">
            <tbody>
              {options.map((option) => {
                const Icon = option.icon;
                const isActive = theme === option.value;
                return (
                  <tr key={option.value} className="border-b border-[var(--color-border)] last:border-b-0">
                    <td className="py-3 px-4" colSpan={2}>
                      <button
                        type="button"
                        onClick={() => setTheme(option.value)}
                        className={cn(
                          "w-full flex items-center gap-3 rounded-lg p-3 transition-colors text-left",
                          isActive ? "bg-[var(--color-bg)]" : "hover:bg-[var(--color-bg)]"
                        )}
                        style={isActive ? { borderLeft: "3px solid var(--color-accent)" } : {}}
                        aria-pressed={isActive}
                      >
                        <div className={cn("h-10 w-10 rounded-lg flex items-center justify-center", isActive ? "icon-box" : "bg-[var(--color-bg)]")}>
                          <Icon className={cn("h-5 w-5", isActive ? "text-[var(--color-accent)]" : "text-[var(--color-text-secondary)]")} />
                        </div>
                        <div>
                          <span className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>{option.label}</span>
                          <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>{option.description}</p>
                        </div>
                        {isActive && (
                          <div className="ml-auto">
                            <div className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--color-accent)" }} />
                          </div>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </SettingsSectionLayout>
  );
};
