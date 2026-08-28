import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useAction } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Users, Building2, Mail, Phone, MapPin, Briefcase, Loader2, FileText, ArrowRight } from "lucide-react";
import { motion, MotionConfig, type Variants } from "framer-motion";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import WelcomeEmailDialog, { type NewClientWelcome } from "./WelcomeEmailDialog";
import type { Id } from "@convex/_generated/dataModel";

const clientSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().min(1, "Email is required").email("Invalid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 digits").optional().or(z.literal("")),
  company: z.string().optional(),
  address: z.string().optional(),
  matterType: z.string().min(1, "Please select a matter type"),
  notes: z.string().optional(),
  assignedAttorneyName: z.string().optional(),
  assignedAttorneyEmail: z.string().email("Invalid attorney email").optional().or(z.literal("")),
  assignedAttorneyPhone: z.string().optional(),
});

type ClientFormValues = z.infer<typeof clientSchema>;

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.09, delayChildren: 0.05 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.21, 0.47, 0.32, 0.98] },
  },
};

const Clients = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const createClient = useMutation(api.clients.create);
  const logActivity = useMutation(api.activityLogs.logActivity);
  const generateClientEmail = useAction(api.email.clientEmailAi.generateClientEmail);
  const { toast } = useToast();
  const [welcomeEmail, setWelcomeEmail] = useState<NewClientWelcome | null>(null);

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      company: "",
      address: "",
      matterType: "",
      notes: "",
      assignedAttorneyName: "",
      assignedAttorneyEmail: "",
      assignedAttorneyPhone: "",
    },
  });

    const onSubmit = async (data: ClientFormValues) => {
      try {
        setIsSubmitting(true);

        const fullName = `${data.firstName} ${data.lastName}`;

        const clientId = await createClient({
          name: fullName,
          email: data.email,
          phone: data.phone || undefined,
          address: data.address || undefined,
          company: data.company || undefined,
          firstName: data.firstName,
          lastName: data.lastName,
          notes: data.notes || undefined,
        });

        // Try to log activity but don't block on failure
        try {
          const sessionId = sessionStorage.getItem("ai-agent-session-id") || `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          sessionStorage.setItem("ai-agent-session-id", sessionId);
          
          await logActivity({
            sessionId,
            activityType: "data_create",
            entityType: "client",
            entityId: clientId as string,
            entityName: fullName,
            page: "Clients",
            action: "Created client",
            metadata: {
              email: data.email,
              company: data.company,
              matterType: data.matterType,
            },
          });
        } catch (logError) {
          console.warn("Activity logging failed:", logError);
        }

        toast({
          title: "Client created",
          description: "Generating welcome email...",
        });

        // Generate AI welcome email (with fallback)
        const assignedAttorneyName = data.assignedAttorneyName || undefined;
        const assignedAttorneyEmail = data.assignedAttorneyEmail || undefined;
        const assignedAttorneyPhone = data.assignedAttorneyPhone || undefined;

        let emailSubject = "Welcome to our law firm";
        let emailHtml = `
          <p>Hello ${fullName},</p>
          <p>Welcome! We have received your intake and we're ready to assist you.</p>
          <p><strong>Matter type:</strong> ${data.matterType}</p>
          ${assignedAttorneyName ? `<p><strong>Your point of contact:</strong> ${assignedAttorneyName}</p>` : ""}
          ${assignedAttorneyEmail ? `<p><strong>Email:</strong> ${assignedAttorneyEmail}</p>` : ""}
          ${assignedAttorneyPhone ? `<p><strong>Phone:</strong> ${assignedAttorneyPhone}</p>` : ""}
          <p>If you have any questions, just reply to this email.</p>
          <p>Regards,<br/>LegalFlow Team</p>
        `;

        try {
          const result = await generateClientEmail({
            clientId: clientId as Id<"clients">,
            userPrompt: `Write a professional welcome email for a new client at our law firm. The matter type is ${data.matterType}. Include the assigned attorney information if available. Keep it warm, professional, and informative.`,
          });
          emailSubject = result.subject;
          emailHtml = result.html;
        } catch (error) {
          console.error("Failed to generate AI email:", error);
        }

        // Show the welcome email dialog for review and sending
        setIsSubmitting(false);
        setWelcomeEmail({
          clientId: clientId as string,
          fullName,
          to: data.email || "",
          subject: emailSubject,
          html: emailHtml,
          matterType: data.matterType,
        });
      } catch (error) {
        console.error('Error in onSubmit:', error);
        toast({
          title: "Error creating client",
          description: error instanceof Error ? error.message : "Please try again or contact support.",
          variant: "destructive",
        });
        setIsSubmitting(false);
      }
    };

  return (
    <LegalPageShell
      className="legal-emerald"
      title="New client"
      description="Add a client to your practice"
      icon={Users}
      back={{ label: "Clients", href: "/clients" }}
    >
      <MotionConfig reducedMotion="user">
        <motion.div variants={containerVariants} initial="hidden" animate="show">
          {/* Workflow Progress Indicator */}
          <motion.div variants={itemVariants} className="mb-6">
            <div className="mx-stepper">
              <div className="mx-step mx-step--current">
                <span className="mx-step-index">1</span>
                <Users className="h-4 w-4" />
                <span>Create Client</span>
                <span className="mx-here">You are here</span>
              </div>
              <ArrowRight aria-hidden className="mx-step-sep" />
              <div className="mx-step">
                <span className="mx-step-index">2</span>
                <Briefcase className="h-4 w-4" />
                <span>Create Matter</span>
              </div>
              <ArrowRight aria-hidden className="mx-step-sep" />
              <div className="mx-step">
                <span className="mx-step-index">3</span>
                <FileText className="h-4 w-4" />
                <span>Add Documents</span>
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants}>
          <Card className="mx-form-card border-0 shadow-none">
            <CardHeader className="mx-form-head pb-3">
              <CardTitle className="mx-form-title">Client Information</CardTitle>
              <p className="mx-form-desc">
                Complete this form in under 2 minutes. All fields marked with * are required.
              </p>
            </CardHeader>
            <CardContent className="mx-form-body">
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
              {/* Name Fields */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="John" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Contact Fields */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address *</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Mail className="absolute left-3 top-3 icon-compact-xs text-muted-foreground" />
                          <Input
                            type="email"
                            placeholder="john.doe@example.com"
                            className="pl-9"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <p className="text-xs text-muted-foreground">Used for portal access and invoices</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Phone className="absolute left-3 top-3 icon-compact-xs text-muted-foreground" />
                          <Input
                            type="tel"
                            placeholder="(555) 123-4567"
                            className="pl-9"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <p className="text-xs text-muted-foreground">Optional</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Company and Address Fields */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="company"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company / Organization</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Building2 className="absolute left-3 top-3 icon-compact-xs text-muted-foreground" />
                          <Input
                            placeholder="Acme Corporation"
                            className="pl-9"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <p className="text-xs text-muted-foreground">Optional - for business clients</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-3 icon-compact-xs text-muted-foreground" />
                          <Textarea
                            placeholder="123 Main Street, Suite 100, City, ST 12345"
                            className="pl-9 min-h-[70px]"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <p className="text-xs text-muted-foreground">Optional - full mailing address</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Matter Type */}
              <FormField
                control={form.control}
                name="matterType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Matter Type *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger className="pl-9">
                        <SelectValue placeholder="Select the type of legal matter" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="family">Family Law</SelectItem>
                        <SelectItem value="corporate">Corporate Law</SelectItem>
                        <SelectItem value="litigation">Litigation</SelectItem>
                        <SelectItem value="real-estate">Real Estate</SelectItem>
                        <SelectItem value="employment">Employment Law</SelectItem>
                        <SelectItem value="intellectual-property">Intellectual Property</SelectItem>
                        <SelectItem value="criminal">Criminal Defense</SelectItem>
                        <SelectItem value="immigration">Immigration</SelectItem>
                        <SelectItem value="estate-planning">Estate Planning</SelectItem>
                        <SelectItem value="bankruptcy">Bankruptcy</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      What type of legal assistance does this client need?
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Assigned Attorney Section */}
              <div className="border-t pt-4">
                <h3 className="text-sm font-semibold mb-4 flex items-center gap-3">
                  <Users className="icon-compact-xs" />
                  Assigned Attorney (for Welcome Email)
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <FormField
                    control={form.control}
                    name="assignedAttorneyName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Attorney Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Jane Smith, Esq." {...field} />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          Optional - will be included in the welcome email
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="assignedAttorneyEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Attorney Email</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Mail className="absolute left-3 top-3 icon-compact-xs text-muted-foreground" />
                            <Input
                              type="email"
                              placeholder="attorney@lawfirm.com"
                              className="pl-9"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="assignedAttorneyPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Attorney Phone</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Phone className="absolute left-3 top-3 icon-compact-xs text-muted-foreground" />
                            <Input
                              type="tel"
                              placeholder="(555) 987-6543"
                              className="pl-9"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Notes */}
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Additional Notes</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Any important details about the client or case..."
                        className="min-h-[80px]"
                        {...field}
                      />
                    </FormControl>
                    <p className="text-xs text-muted-foreground">
                      Optional - add any relevant information about the client
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Submit Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-6">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="mx-submit flex-1"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Client"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => form.reset()}
                  disabled={isSubmitting}
                  className="w-full sm:w-auto"
                >
                  Clear Form
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
      </motion.div>

        {/* Help Card */}
        <motion.div variants={itemVariants}>
          <Card className="mx-help border-0">
            <CardContent className="p-5 relative z-[1]">
              <div className="flex items-start gap-3.5">
                <div className="mx-help-icon">
                  <Users className="h-5 w-5" />
                </div>
                <div className="space-y-1.5 mx-help-text">
                  <p className="mx-help-title">What happens next?</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Client appears in the CRM list with a live health score.</li>
                    <li>Portal invites + automated birthday reminders activate immediately.</li>
                    <li>Communication timeline & satisfaction survey unlock on the detail view.</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        </motion.div>
      </MotionConfig>

      <WelcomeEmailDialog welcome={welcomeEmail} onClose={() => setWelcomeEmail(null)} />
    </LegalPageShell>
  );
};

export default Clients;