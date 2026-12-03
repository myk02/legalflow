import { useState, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useUser } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { PracticeAreasInput } from "@/features/settings/components/PracticeAreasInput";
import { Scale, ArrowRight, Check, Loader2, Users } from "lucide-react";

const OnboardingFlow = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useUser();
  const settings = useQuery(api.settings.get);
  const updateFirmProfile = useMutation(api.settings.updateFirmProfile);
  const inviteMember = useMutation(api.team.inviteMember);
  const trialStatus = useQuery(
    api.trial.getTrialStatus,
    user?.id ? { clerkId: user.id } : "skip"
  );
  const isPreparingAccount = !user || trialStatus === undefined || trialStatus === null;

  const [step, setStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [firm, setFirm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    website: "",
  });
  const [practiceAreas, setPracticeAreas] = useState<string[]>([]);
  const [inviteEmailsText, setInviteEmailsText] = useState("");

  useEffect(() => {
    if (settings?.firmName) {
      navigate("/");
    }
  }, [settings, navigate]);

  const handleNext = () => {
    if (step === 1 && (!firm.name.trim() || !firm.email.trim())) {
      toast({
        title: "Required fields missing",
        description: "Firm name and email are required.",
        variant: "destructive",
      });
      return;
    }
    setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleSave = async () => {
    const email = firm.email.trim();
    const rawWebsite = firm.website.trim();
    const website =
      rawWebsite && !/^https?:\/\//i.test(rawWebsite)
        ? `https://${rawWebsite}`
        : rawWebsite;

    if (isPreparingAccount) {
      toast({
        title: "Setting up your account",
        description: "This takes a moment. Please try again shortly.",
        variant: "destructive",
      });
      return;
    }

    if (!firm.name.trim() || !firm.email.trim()) {
      toast({
        title: "Required fields missing",
        description: "Firm name and email are required.",
        variant: "destructive",
      });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({
        title: "Invalid email address",
        description: "Enter a valid firm email before saving.",
        variant: "destructive",
      });
      return;
    }
    if (website) {
      try {
        const parsed = new URL(website);
        if (!parsed.hostname.includes(".")) throw new Error("Invalid host");
      } catch {
        toast({
          title: "Invalid website URL",
          description: "Enter a valid website, for example yourfirm.com.",
          variant: "destructive",
        });
        return;
      }
    }

    setIsSaving(true);
    try {
      await updateFirmProfile({
        firmName: firm.name.trim(),
        firmEmail: email,
        firmPhone: firm.phone.trim() || undefined,
        firmAddress: firm.address.trim() || undefined,
        firmWebsite: website || undefined,
        practiceAreas,
      });

      // Best-effort team invites — never block setup on them.
      const emails = inviteEmailsText
        .split(/[\n,;]+/)
        .map((e) => e.trim().toLowerCase())
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
      let invited = 0;
      for (const inviteEmail of emails) {
        try {
          await inviteMember({ email: inviteEmail, role: "member" });
          invited++;
        } catch {
          // Duplicate/invalid — skip silently, list is optional.
        }
      }

      toast({
        title: "Firm profile saved!",
        description:
          invited > 0
            ? `Invitations sent to ${invited} colleague${invited === 1 ? "" : "s"}. Redirecting to your dashboard...`
            : "Welcome to LegalFlow. Redirecting to your dashboard...",
      });
      setTimeout(() => {
        navigate("/");
      }, 1000);
    } catch (error) {
      console.error("Failed to save profile:", error);
      const message = error instanceof Error ? error.message : "";
      const accessExpired = message.includes("Access expired");
      toast({
        title: accessExpired ? "Subscription required" : "Could not save profile",
        description: accessExpired
          ? "Your trial has ended. Subscribe to continue, then finish setup."
          : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const totalSteps = 4;

  return (
    <div className="min-h-screen flex items-center justify-center p-2" style={{ background: "var(--color-background)" }}>
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl mb-4" style={{ backgroundColor: "var(--color-accent)" }}>
            <Scale className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-text-primary">
            Welcome to LegalFlow
          </h1>
          <p className="text-lg mt-2 text-text-secondary">
            Let's set up your firm profile to get started
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 mb-8">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className="h-2 rounded-full transition-all duration-300"
              style={{
                width: i + 1 === step ? "32px" : "8px",
                backgroundColor: i + 1 <= step ? "var(--color-accent)" : "var(--color-border)",
              }}
            />
          ))}
        </div>

        <Card className="border-[var(--color-border)] bg-[var(--color-surface)]">
          <CardHeader>
            <h2 className="text-xl font-semibold text-text-primary">
              {step === 1 && "Firm Name & Contact"}
              {step === 2 && "Practice Areas"}
              {step === 3 && "Invite Your Team (optional)"}
              {step === 4 && "Review & Complete"}
            </h2>
            <CardDescription>
              {step === 1 && "Enter your firm's basic information"}
              {step === 2 && "Select the areas of law your firm handles"}
              {step === 3 && "Colleagues get an email with a join link — you can skip this"}
              {step === 4 && "Review your details and finish setup"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {step === 1 && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-text-primary">
                    Firm Name <span className="text-[var(--color-danger)]">*</span>
                  </label>
                  <Input
                    value={firm.name}
                    onChange={(e) => setFirm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Smith & Associates LLP"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-text-primary">
                    Email <span className="text-[var(--color-danger)]">*</span>
                  </label>
                  <Input
                    type="email"
                    value={firm.email}
                    onChange={(e) => setFirm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="contact@yourfirm.com"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-text-primary">
                    Phone
                  </label>
                  <Input
                    type="tel"
                    value={firm.phone}
                    onChange={(e) => setFirm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-text-primary">
                    Website
                  </label>
                  <Input
                    type="url"
                    value={firm.website}
                    onChange={(e) => setFirm((f) => ({ ...f, website: e.target.value }))}
                    placeholder="https://yourfirm.com"
                  />
                </div>
              </>
            )}

            {step === 2 && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-text-primary">
                  Practice Areas
                </label>
                <p className="text-xs text-text-secondary">
                  Add the areas of law your firm specializes in. You can add more later.
                </p>
                <PracticeAreasInput
                  value={practiceAreas}
                  onChange={setPracticeAreas}
                  disabled={isSaving}
                />
              </div>
            )}

            {step === 3 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-accent" />
                  <label className="text-sm font-medium text-text-primary">
                    Team member emails
                  </label>
                </div>
                <p className="text-xs text-text-secondary">
                  One email per line (or comma-separated). Each colleague receives an invitation
                  to join your firm workspace. You can also invite them later under Settings → Team.
                </p>
                <Textarea
                  value={inviteEmailsText}
                  onChange={(e) => setInviteEmailsText(e.target.value)}
                  placeholder={"jane@yourfirm.com\npk@yourfirm.com"}
                  rows={4}
                  disabled={isSaving}
                />
              </div>
            )}

            {step === 4 && (
              <div className="space-y-2">
                <div className="rounded-lg p-2" style={{ backgroundColor: "var(--color-border)" }}>
                  <h3 className="text-sm font-semibold mb-2 text-text-primary">
                    Firm Details
                  </h3>
                  <div className="space-y-2 text-sm text-text-secondary">
                    <p><span className="font-medium">Name:</span> {firm.name}</p>
                    <p><span className="font-medium">Email:</span> {firm.email}</p>
                    {firm.phone && <p><span className="font-medium">Phone:</span> {firm.phone}</p>}
                    {firm.website && <p><span className="font-medium">Website:</span> {firm.website}</p>}
                    {firm.address && <p><span className="font-medium">Address:</span> {firm.address}</p>}
                  </div>
                </div>

                {practiceAreas.length > 0 && (
                  <div className="rounded-lg p-2" style={{ backgroundColor: "var(--color-border)" }}>
                    <h3 className="text-sm font-semibold mb-2 text-text-primary">
                      Practice Areas
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {practiceAreas.map((area) => (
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
              </div>
            )}

            <div className="flex items-center justify-between pt-4">
              {step > 1 ? (
                <Button variant="outline" onClick={handleBack}>
                  Back
                </Button>
              ) : (
                <div />
              )}

              {step < totalSteps ? (
                <Button onClick={handleNext}>
                  Continue
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button onClick={handleSave} disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Complete Setup
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-sm mt-6 text-text-secondary">
          You can always update your firm profile later in Settings.
        </p>
      </div>
    </div>
  );
};

export default OnboardingFlow;
