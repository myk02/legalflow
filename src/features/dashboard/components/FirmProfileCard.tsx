import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Building2, Mail, Phone, Globe, MapPin, Briefcase, Settings } from "lucide-react";
import { Link } from "react-router-dom";
import { settingsPath } from "@/features/settings/config";

export const FirmProfileCard = () => {
  const settings = useQuery(api.settings.get);

  // No settings record → dashboard redirects to /onboarding; avoid duplicate empty state.
  if (settings === null || settings === undefined) {
    return null;
  }

  const hasAnyData = settings.firmName || settings.firmEmail || settings.firmPhone || settings.firmWebsite || settings.firmAddress || (settings.practiceAreas && settings.practiceAreas.length > 0);

  if (!hasAnyData) {
    return (
      <Card className="border-[var(--color-border)] bg-[var(--color-surface)]">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold" style={{ color: "var(--color-text-primary)" }}>
              Firm Profile
            </h3>
            <Button size="sm" variant="outline" asChild>
              <Link to={settingsPath("firm")}>
                <Settings className="h-4 w-4 mr-2" />
                Complete firm profile
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            Add your firm's name, contact details, and practice areas to personalize your dashboard.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-[var(--color-border)] bg-[var(--color-surface)]">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold" style={{ color: "var(--color-text-primary)" }}>
            Firm Profile
          </h3>
          <Button size="sm" variant="outline" asChild>
            <Link to={settingsPath("firm")}>
              <Settings className="h-4 w-4 mr-2" />
              Edit
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {settings.firmName && (
          <div className="flex items-start gap-2">
            <Building2 className="h-5 w-5 mt-0.5 shrink-0" style={{ color: "var(--color-accent)" }} />
            <div>
              <p className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>{settings.firmName}</p>
            </div>
          </div>
        )}

        {settings.firmEmail && (
          <div className="flex items-start gap-2">
            <Mail className="h-5 w-5 mt-0.5 shrink-0" style={{ color: "var(--color-text-secondary)" }} />
            <a href={`mailto:${settings.firmEmail}`} className="text-sm hover:underline" style={{ color: "var(--color-text-secondary)" }}>
              {settings.firmEmail}
            </a>
          </div>
        )}

        {settings.firmPhone && (
          <div className="flex items-start gap-2">
            <Phone className="h-5 w-5 mt-0.5 shrink-0" style={{ color: "var(--color-text-secondary)" }} />
            <a href={`tel:${settings.firmPhone}`} className="text-sm hover:underline" style={{ color: "var(--color-text-secondary)" }}>
              {settings.firmPhone}
            </a>
          </div>
        )}

        {settings.firmWebsite && (
          <div className="flex items-start gap-2">
            <Globe className="h-5 w-5 mt-0.5 shrink-0" style={{ color: "var(--color-text-secondary)" }} />
            <a href={settings.firmWebsite} target="_blank" rel="noopener noreferrer" className="text-sm hover:underline" style={{ color: "var(--color-text-secondary)" }}>
              {settings.firmWebsite}
            </a>
          </div>
        )}

        {settings.firmAddress && (
          <div className="flex items-start gap-2">
            <MapPin className="h-5 w-5 mt-0.5 shrink-0" style={{ color: "var(--color-text-secondary)" }} />
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{settings.firmAddress}</p>
          </div>
        )}

        {settings.practiceAreas && settings.practiceAreas.length > 0 && (
          <div className="flex items-start gap-2">
            <Briefcase className="h-5 w-5 mt-0.5 shrink-0" style={{ color: "var(--color-text-secondary)" }} />
            <div className="flex flex-wrap gap-2">
              {settings.practiceAreas.map((area) => (
                <span
                  key={area}
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                  style={{
                    backgroundColor: "var(--color-accent-light)",
                    color: "var(--color-accent)",
                  }}
                >
                  {area}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
