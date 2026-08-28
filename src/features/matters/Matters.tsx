import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Briefcase, Users, Scale, Loader2, FileText, Plus, ArrowRight } from "lucide-react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { motion, MotionConfig, type Variants } from "framer-motion";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { MatterTemplateSelector } from "./components/MatterTemplateSelector";

const matterSchema = z.object({
  clientId: z.string().min(1, "Please select a client"),
  title: z.string().min(5, "Matter title must be at least 5 characters"),
  practiceArea: z.string().min(1, "Please select a practice area"),
  type: z.string().min(1, "Please select a matter type"),
  status: z.string().min(1, "Please select a status"),
  description: z.string().optional(),
  assignedAttorneyId: z.string().optional(),
  billingRate: z.string().optional(),
  caseNumber: z.string().optional(),
});

type MatterFormValues = z.infer<typeof matterSchema>;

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

const PRACTICE_AREAS = [
  "Family Law",
  "Corporate Law",
  "Litigation",
  "Real Estate",
  "Employment Law",
  "Intellectual Property",
  "Criminal Defense",
  "Immigration",
  "Estate Planning",
  "Bankruptcy",
  "Tax Law",
  "Other",
];

const MATTER_TYPES = [
  { value: "hourly", label: "Hourly" },
  { value: "flat-fee", label: "Flat Fee" },
  { value: "contingency", label: "Contingency" },
  { value: "retainer", label: "Retainer" },
  { value: "pro-bono", label: "Pro Bono" },
];

const STATUS_OPTIONS = [
  { value: "intake", label: "Intake" },
  { value: "active", label: "Active" },
  { value: "awaiting_client", label: "Awaiting Client" },
  { value: "review", label: "Review" },
  { value: "closed", label: "Closed" },
];

const Matters = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [prefilledFromWorkflow, setPrefilledFromWorkflow] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [skipTemplates, setSkipTemplates] = useState(false);
  const createMatter = useMutation(api.matters.create);
  const createTask = useMutation(api.tasks.create);
  const incrementTemplateUsage = useMutation(api.matterTemplates.incrementUsage);
  const clients = useQuery(api.clients.list);
  const matterTemplates = useQuery(api.matterTemplates.list, {});
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  // Pre-fill clientId from URL if coming from client workflow
  const clientIdFromUrl = searchParams.get("clientId");
  
  const form = useForm<MatterFormValues>({
    resolver: zodResolver(matterSchema),
    defaultValues: {
      clientId: clientIdFromUrl || "",
      title: "",
      practiceArea: "",
      type: "",
      status: "intake",
      description: "",
      assignedAttorneyId: "",
      billingRate: "",
      caseNumber: "",
    },
  });

  // Pre-fill the form if clientId is provided in URL
  useEffect(() => {
    if (clientIdFromUrl && clients) {
      const client = clients.find(c => c._id === clientIdFromUrl);
      if (client) {
        form.setValue("clientId", clientIdFromUrl);
        // Auto-fill title with suggested format
        form.setValue("title", `${client.name} - New Matter`);
        setPrefilledFromWorkflow(true);
      }
    }
  }, [clientIdFromUrl, clients, form]);

  const onSubmit = async (data: MatterFormValues) => {
    try {
      setIsSubmitting(true);

      const matterId = await createMatter({
        clientId: data.clientId as Id<"clients">,
        title: data.title,
        practiceArea: data.practiceArea,
        type: data.type,
        status: data.status,
        description: data.description || undefined,
        assignedAttorneyId: data.assignedAttorneyId || undefined,
        billingRate: data.billingRate ? parseFloat(data.billingRate) : undefined,
        caseNumber: data.caseNumber || undefined,
      });

      // Instantiate any tasks defined by the selected matter template.
      const template = selectedTemplateId
        ? matterTemplates?.find((t) => t._id === selectedTemplateId)
        : undefined;
      if (template && template.taskTemplates.length > 0) {
        const now = Date.now();
        for (const taskTemplate of template.taskTemplates) {
          await createTask({
            matterId,
            assignedTo: taskTemplate.assignedToRole || data.assignedAttorneyId || "Unassigned",
            title: taskTemplate.title || "Untitled task",
            description: taskTemplate.description || undefined,
            dueDate: now + (taskTemplate.daysFromStart ?? 0) * 24 * 60 * 60 * 1000,
            priority: taskTemplate.priority || "medium",
          });
        }
      }

toast({
          title: "Matter created successfully!",
          description:
            template && template.taskTemplates.length > 0
              ? `${data.title} was created with ${template.taskTemplates.length} template task${template.taskTemplates.length === 1 ? "" : "s"}.`
              : `${data.title} has been added to your matters.`,
        });

        // Determine the best next step based on what was filled in
        const nextStep = getNextStepRecommendation(data);
        
        // Always show the next step guidance (best practice from legal matter management)
        setTimeout(() => {
          toast({
            title: `Recommended Next Step: ${nextStep.title}`,
            description: nextStep.description,
            duration: 10000,
          });
          
          // Navigate to matter detail with the next step recommendation
          navigate(`/matters/${matterId}?nextStep=${nextStep.action}&justCreated=true`);
        }, 1500);
     } catch (error) {
       toast({
         title: "Error creating matter",
         description: error instanceof Error ? error.message : "Please try again or contact support.",
         variant: "destructive",
       });
     } finally {
       setIsSubmitting(false);
     }
   };

   const handleGenerateDescription = () => {
     const values = form.getValues();
     
     // Generate description based on filled fields
     const parts = [];
     
     if (values.title) {
       parts.push(`Matter Title: ${values.title}`);
     }
     
     if (values.clientId && clients) {
       const client = clients.find(c => c._id === values.clientId);
       if (client) {
         parts.push(`Client: ${client.name}${client.company ? ` (${client.company})` : ''}`);
       }
     }
     
     if (values.practiceArea) {
       parts.push(`Practice Area: ${values.practiceArea}`);
     }
     
     if (values.type) {
       const typeLabel = MATTER_TYPES.find(t => t.value === values.type)?.label;
       if (typeLabel) {
         parts.push(`Matter Type: ${typeLabel}`);
       }
     }
     
     if (values.status) {
       const statusLabel = STATUS_OPTIONS.find(s => s.value === values.status)?.label;
       if (statusLabel) {
         parts.push(`Status: ${statusLabel}`);
       }
     }
     
     if (values.assignedAttorneyId) {
       parts.push(`Assigned Attorney: ${values.assignedAttorneyId}`);
     }
     
     if (values.billingRate) {
       parts.push(`Billing Rate: KES ${values.billingRate}/hr`);
     }
     
     if (values.caseNumber) {
       parts.push(`Case Number: ${values.caseNumber}`);
     }
     
     // Combine parts into a coherent description
     if (parts.length > 0) {
       const generatedDescription = parts.join('\n\n');
       form.setValue('description', generatedDescription);
       toast({
         title: "Description Generated",
         description: "AI has generated a description based on the information you provided.",
       });
     } else {
       toast({
         title: "Insufficient Information",
         description: "Please fill in some fields to generate a description.",
         variant: "destructive",
       });
     }
   };

   // Determine the best next step based on what was filled in
const getNextStepRecommendation = (data: MatterFormValues) => {
      // Based on best practices for legal matter management workflow:
      // 1. Add Documents (most common - upload contracts, evidence, correspondence)
      // 2. Create Tasks (set up initial tasks and milestones)
      // 3. Set Up Billing (configure rates and invoicing)
      // 4. Review/Verify Case Details
      // 5. Schedule Client Meeting
      
      // Priority-based recommendation logic
      let recommendation = {
        title: "Add Documents",
        description: "Upload relevant documents, contracts, evidence, or correspondence for this matter. This is the foundation of case management and ensures all case-related information is centralized.",
        action: "documents",
        priority: 1
      };

      // If no description was provided, prioritize adding description
      if (!data.description || data.description.trim() === "") {
        recommendation = {
          title: "Add Description",
          description: "Provide a detailed description of the matter, including key facts, legal issues, objectives, and strategy. This helps maintain case context and supports better decision-making.",
          action: "description",
          priority: 1
        };
      }
      // For active matters without assigned attorney, prioritize assigning
      else if ((!data.assignedAttorneyId || data.assignedAttorneyId.trim() === "") && data.status === "active") {
        recommendation = {
          title: "Create Tasks & Assign Team",
          description: "Set up initial tasks, milestones, and assign team members. Create a task checklist to track progress and ensure nothing falls through the cracks.",
          action: "tasks",
          priority: 1
        };
      }
      // For active matters without billing setup, set up billing
      else if ((!data.billingRate || data.billingRate.trim() === "") && data.status === "active") {
        recommendation = {
          title: "Set Up Billing",
          description: "Configure billing rates and payment arrangements. Set up time tracking to ensure accurate billing and revenue management.",
          action: "billing",
          priority: 2
        };
      }
      // For matters with case number, suggest reviewing details
      else if (data.caseNumber && data.status !== "intake") {
        recommendation = {
          title: "Verify Case Details",
          description: "Review and verify all case details, court information, and deadlines. Ensure all case metadata is accurate before proceeding.",
          action: "overview",
          priority: 3
        };
      }
      // Default: Add documents as the most common next step
      else {
        recommendation = {
          title: "Add Documents",
          description: "Upload relevant documents, contracts, evidence, or correspondence for this matter. This is the foundation of case management.",
          action: "documents",
          priority: 1
        };
      }

      return recommendation;
   };

   const clientsLoading = clients === undefined;
  const hasClients = (clients?.length ?? 0) > 0;

  const handleTemplateSelect = async (templateId: string) => {
    const template = matterTemplates?.find((t) => t._id === templateId);
    if (!template) return;
    setSelectedTemplateId(templateId);

    // Pre-fill the form from the template.
    if (template.practiceArea && PRACTICE_AREAS.includes(template.practiceArea)) {
      form.setValue("practiceArea", template.practiceArea);
    }
    const clientName = clients?.find(
      (c) => c._id === form.getValues("clientId")
    )?.name;
    const currentTitle = form.getValues("title");
    if (!currentTitle || /New Matter$/.test(currentTitle)) {
      form.setValue("title", `${clientName ? `${clientName} - ` : ""}${template.name}`);
    }
    if (template.description) {
      form.setValue("description", template.description);
    }

    try {
      await incrementTemplateUsage({ id: templateId });
    } catch {
      // Usage tracking is best-effort.
    }
  };

  const showTemplatePicker =
    !skipTemplates &&
    !selectedTemplateId &&
    Array.isArray(matterTemplates) &&
    matterTemplates.length > 0;

  return (
    <LegalPageShell
      className="legal-emerald"
      title="New matter"
      description="Link a client and set up the case"
      icon={Briefcase}
      back={{ label: "Matters", href: "/matters" }}
    >
      <MotionConfig reducedMotion="user">
        <motion.div variants={containerVariants} initial="hidden" animate="show">
          {showTemplatePicker ? (
            <motion.div variants={itemVariants}>
              <MatterTemplateSelector
                onSelect={handleTemplateSelect}
                onSkip={() => setSkipTemplates(true)}
              />
            </motion.div>
          ) : (
          <>
          {/* Workflow Progress Indicator */}
          <motion.div variants={itemVariants} className="mb-2">
            <div className="mx-stepper">
              <div className="mx-step mx-step--done">
                <span className="mx-step-index">1</span>
                <Users className="h-4 w-4" />
                <span>Create Client</span>
              </div>
              <ArrowRight aria-hidden className="mx-step-sep" />
              <div className="mx-step mx-step--current">
                <span className="mx-step-index">2</span>
                <Briefcase className="h-4 w-4" />
                <span>Create Matter</span>
                {prefilledFromWorkflow && <span className="mx-here">You are here</span>}
              </div>
              <ArrowRight aria-hidden className="mx-step-sep" />
              <div className="mx-step mx-step--done">
                <span className="mx-step-index">3</span>
                <FileText className="h-4 w-4" />
                <span>Add Documents</span>
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants}>
          <Card className="mx-form-card border-0 shadow-none">
            <CardHeader className="mx-form-head">
              <CardTitle className="mx-form-title">Matter Details</CardTitle>
              <CardDescription className="mx-form-desc">
                Please fill in the information below. Fields marked with * are required.
              </CardDescription>
            </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {/* Client Selection */}
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-medium">Client *</FormLabel>
                    <Select 
                      value={field.value} 
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <div className="relative">
                          <Users className="absolute left-3 top-3 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
                          <SelectTrigger className="pl-9 h-11 bg-background/50 border-border/60 focus:ring-primary/20">
                            <SelectValue placeholder="Select a client" />
                          </SelectTrigger>
                        </div>
                      </FormControl>
                      <SelectContent>
                        {clientsLoading ? (
                          <SelectItem value="loading" disabled>
                            Loading clients...
                          </SelectItem>
                        ) : !hasClients ? (
                          <div className="px-2 py-4 text-center">
                            <p className="text-sm text-muted-foreground mb-2">
                              No clients found
                            </p>
                            <Button variant="outline" size="sm" asChild>
                              <Link to="/clients/new">
                                <Plus className="h-4 w-4 mr-1" />
                                Create Client
                              </Link>
                            </Button>
                          </div>
                        ) : (
                          clients.map((client) => (
                            <SelectItem key={client._id} value={client._id}>
                              {client.name}
                              {client.company && ` (${client.company})`}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Matter Title */}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-medium">Matter Title *</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Briefcase className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="e.g., Smith v. Jones Contract Dispute"
                          className="pl-9 h-11 bg-background/50 border-border/60 focus:ring-primary/20"
                          {...field}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Practice Area and Type */}
              <div className="grid gap-3 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="practiceArea"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground font-medium">Practice Area *</FormLabel>
                      <Select 
                        value={field.value} 
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <div className="relative">
                            <Scale className="absolute left-3 top-3 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
                            <SelectTrigger className="pl-9 h-11 bg-background/50 border-border/60 focus:ring-primary/20">
                              <SelectValue placeholder="Select practice area" />
                            </SelectTrigger>
                          </div>
                        </FormControl>
                        <SelectContent>
                          {PRACTICE_AREAS.map((area) => (
                            <SelectItem key={area} value={area}>
                              {area}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground font-medium">Matter Type *</FormLabel>
                      <Select 
                        value={field.value} 
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11 bg-background/50 border-border/60 focus:ring-primary/20">
                            <SelectValue placeholder="Select billing type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {MATTER_TYPES.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Status and Billing Rate */}
              <div className="grid gap-3 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground font-medium">Status *</FormLabel>
                      <Select 
                        value={field.value} 
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11 bg-background/50 border-border/60 focus:ring-primary/20">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {STATUS_OPTIONS.map((status) => (
                            <SelectItem key={status.value} value={status.value}>
                              {status.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="billingRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground font-medium">Billing Rate (KES/hr)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="e.g., 350"
                          step="0.01"
                          min="0"
                          className="h-11 bg-background/50 border-border/60 focus:ring-primary/20"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Case Number and Assigned Attorney */}
              <div className="grid gap-3 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="caseNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground font-medium">Case Number</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., 2024-CIV-001"
                          className="h-11 bg-background/50 border-border/60 focus:ring-primary/20"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="assignedAttorneyId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground font-medium">Assigned Attorney</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Attorney Name"
                          className="h-11 bg-background/50 border-border/60 focus:ring-primary/20"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

               {/* Description */}
               <FormField
                 control={form.control}
                 name="description"
                 render={({ field }) => (
                   <FormItem>
                     <FormLabel className="text-foreground font-medium">Description</FormLabel>
                     <FormControl>
                       <div className="relative">
                         <FileText className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                         <Textarea
                           placeholder="Brief description of the matter, key facts, or objectives..."
                           className="pl-9 min-h-[120px] bg-background/50 border-border/60 focus:ring-primary/20 resize-y"
                           {...field}
                         />
                         <Button
                           type="button"
                           variant="ghost"
                           size="sm"
                           className="mt-2"
                           onClick={handleGenerateDescription}
                         >
                           Auto-generate description
                         </Button>
                       </div>
                     </FormControl>
                     <FormMessage />
                   </FormItem>
                 )}
               />

              {/* Submit Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-border/40">
                <Button
                  type="submit"
                  variant="default"
                  disabled={isSubmitting || clientsLoading}
                  className="mx-submit flex-1 h-12 text-base"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating Matter...
                    </>
                  ) : (
                    "Create Matter"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => form.reset()}
                  disabled={isSubmitting}
                  className="w-full sm:w-auto h-12 border-border/60"
                >
                  Reset Form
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
              <CardContent className="pt-6 relative z-[1]">
                <div className="flex items-start gap-3.5">
                  <div className="mx-help-icon">
                    <Briefcase className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="mx-help-title">What happens next?</p>
                    <p className="mx-help-text">
                      After creating this matter, you'll be redirected to the matter detail page where you can track time,
                      upload documents, manage tasks, and generate invoices specific to this case.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
          </>
          )}
        </motion.div>
      </MotionConfig>
    </LegalPageShell>
  );
};

export default Matters;
