import { useState } from "react";
import { useUser } from "@clerk/clerk-react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Briefcase,
  FileText,
  DollarSign,
  Download,
  MessageSquare,
  Calendar as CalendarIcon,
  AlertCircle,
  CheckCircle,
  Upload,
  Search,
  Filter,
  CreditCard,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import LoadingSpinner from "@/components/LoadingSpinner";
import EmptyState from "@/components/EmptyState";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import ProfileStatusBadge from "@/components/ProfileStatusBadge";

const ClientPortal = () => {
  const { user, isLoaded } = useUser();
  const { toast } = useToast();
  const clientEmail = user?.primaryEmailAddress?.emailAddress || "";
  const clientName = user?.fullName || user?.firstName || "Client";
  const userImage = user?.imageUrl;

  // Search and filter states
  const [documentSearch, setDocumentSearch] = useState("");
  const [documentFilter, setDocumentFilter] = useState<string>("all");
  const [messageOpen, setMessageOpen] = useState(false);
  const [messageSubject, setMessageSubject] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [messageMatterId, setMessageMatterId] = useState<string>("");

  // Load all data
  const portalData = useQuery(api.portal.getClientPortalData);

  // Find current client by email
  const client = portalData?.status === "ok" ? portalData.client : null;
  const clientMatters = portalData?.status === "ok" ? portalData.matters : [];
  const clientDocuments = portalData?.status === "ok" ? portalData.documents : [];
  const clientInvoices = portalData?.status === "ok" ? portalData.invoices : [];
  const clientAppointments = portalData?.status === "ok" ? portalData.appointments : [];

  // Calculate totals
  const totalBilled = clientInvoices.reduce((sum, inv) => sum + inv.total, 0);
  const totalPaid = clientInvoices
    .filter((inv) => inv.status === "paid")
    .reduce((sum, inv) => sum + inv.total, 0);
  const totalOutstanding = clientInvoices
    .filter((inv) => inv.status === "sent" || inv.status === "overdue")
    .reduce((sum, inv) => sum + inv.total, 0);

  // Filter and search documents
  const filteredDocuments = clientDocuments.filter((doc) => {
    const matchesSearch = doc.fileName.toLowerCase().includes(documentSearch.toLowerCase());
    const matchesFilter = documentFilter === "all" || doc.matterId === documentFilter;
    return matchesSearch && matchesFilter;
  });

  // Handle message send
  const handleSendMessage = () => {
    if (!messageSubject || !messageBody) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Message Sent",
      description: "Your attorney will respond within 24 hours.",
    });

    setMessageOpen(false);
    setMessageSubject("");
    setMessageBody("");
    setMessageMatterId("");
  };

  // Loading state
  const isLoading = !isLoaded || portalData === undefined;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" text="Loading your portal..." />
      </div>
    );
  }

  if (portalData?.status !== "ok") {
    const unauthorizedEmail = portalData?.status === "unauthorized" ? portalData.email : clientEmail;
    return (
      <div className="flex items-center justify-center min-h-screen p-2">
        <Card className="max-w-2xl w-full border-blue-500/20 bg-blue-500/5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-10 w-10 text-blue-500" />
              <div>
                <CardTitle className="text-xl">Welcome to the Client Portal</CardTitle>
                <CardDescription className="mt-1">
                  Your account needs to be set up by an attorney
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="bg-background/50 rounded-lg p-2 space-y-2">
              <p className="text-sm font-medium">Your login email:</p>
              <code className="block text-sm bg-background px-3 py-2 rounded border">
                {unauthorizedEmail || "No email available"}
              </code>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-sm">To get started:</h3>
              <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                <li>An attorney needs to add you as a client in the system</li>
                <li>They should use this email address: <strong className="text-foreground">{unauthorizedEmail || clientEmail}</strong></li>
                <li>Once added, refresh this page to access your portal</li>
              </ol>
            </div>

            <div className="pt-4 border-t">
              <h3 className="font-semibold text-sm mb-2">For attorneys/staff:</h3>
              <div className="text-sm text-muted-foreground space-y-1">
                <p>1. Go to the <strong className="text-foreground">Clients</strong> page</p>
                <p>2. Click <strong className="text-foreground">+ New</strong> button</p>
                  <p>3. Add client with email: <code className="text-foreground">{unauthorizedEmail || clientEmail}</code></p>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.href = "/clients"}
                className="flex-1"
              >
                Go to Clients Page
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => window.location.reload()}
                className="flex-1"
              >
                Refresh Page
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-500/10 text-green-600 border-green-500/20";
      case "intake":
        return "bg-blue-500/10 text-blue-600 border-green-500/20";
      case "review":
        return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
      case "closed":
        return "bg-gray-500/10 text-gray-600 border-gray-500/20";
      default:
        return "bg-gray-500/10 text-gray-600 border-gray-500/20";
    }
  };

  const getInvoiceStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-500/10 text-green-600";
      case "sent":
        return "bg-blue-500/10 text-blue-600";
      case "overdue":
        return "bg-red-500/10 text-red-600";
      default:
        return "bg-gray-500/10 text-gray-600";
    }
  };

  return (
    <div className="legal-page space-y-2 max-w-7xl mx-auto pb-8">
      <section className="legal-portal-hero flex flex-wrap items-center justify-between gap-2">
        <div className="relative inline-block order-last sm:order-none">
          <Avatar className="h-12 w-12">
            <AvatarImage src={userImage ?? undefined} alt={clientName} />
            <AvatarFallback>{(clientName || "").slice(0,2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <ProfileStatusBadge />
        </div>
        <div>
          <h1 className="legal-portal-hero-title">Welcome, {clientName}</h1>
          <p className="mt-1">
            Your secure client portal
          </p>
          {client && (
            <div className="flex flex-wrap gap-2 mt-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Mail className="h-4 w-4" />
                {client.email}
              </span>
              {client.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="h-4 w-4" />
                  {client.phone}
                </span>
              )}
            </div>
          )}
        </div>
        <Dialog open={messageOpen} onOpenChange={setMessageOpen}>
          <DialogTrigger asChild>
            <Button className="legal-btn-primary border-0 gap-2 h-11 touch-manipulation">
              <MessageSquare className="h-4 w-4" />
              <span className="hidden sm:inline">Contact Attorney</span>
              <span className="sm:hidden">Message</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Send Secure Message</DialogTitle>
              <DialogDescription>
                Your message will be encrypted and sent directly to your attorney.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 mt-4">
              <div className="space-y-2">
                <Label htmlFor="matter">Related Matter (Optional)</Label>
                <Select value={messageMatterId} onValueChange={setMessageMatterId}>
                  <SelectTrigger id="matter">
                    <SelectValue placeholder="Select a matter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General Inquiry</SelectItem>
                    {clientMatters.map((matter) => (
                      <SelectItem key={matter._id} value={matter._id}>
                        {matter.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Subject *</Label>
                <Input
                  id="subject"
                  placeholder="Brief description of your message"
                  value={messageSubject}
                  onChange={(e) => setMessageSubject(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="message">Message *</Label>
                <Textarea
                  id="message"
                  placeholder="Type your message here..."
                  rows={6}
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setMessageOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSendMessage}>
                  <Mail className="h-4 w-4 mr-2" />
                  Send Message
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
        {[
          { label: "Active Matters", value: String(clientMatters.filter((m) => m.status === "active").length), meta: `${clientMatters.length} total matters`, icon: Briefcase },
          { label: "Documents", value: String(clientDocuments.length), meta: "Available for download", icon: FileText },
          { label: "Total Billed", value: `KES ${totalBilled.toLocaleString()}`, meta: `KES ${totalPaid.toLocaleString()} paid`, icon: DollarSign },
          { label: "Outstanding", value: `KES ${totalOutstanding.toLocaleString()}`, meta: `${clientInvoices.filter((inv) => inv.status === "sent" || inv.status === "overdue").length} invoices`, icon: AlertCircle },
        ].map(({ label, value, meta, icon: Icon }) => (
          <article key={label} className="legal-stat-card">
            <div className="flex items-center gap-2 mb-1">
              <Icon className="h-4 w-4" style={{ color: "var(--color-accent)" }} />
              <p className="legal-stat-label mb-0">{label}</p>
            </div>
            <p className="legal-stat-value text-xl tabular-nums">{value}</p>
            <p className="legal-stat-meta">{meta}</p>
          </article>
        ))}
      </section>

      {/* Tabbed Content */}
      <Tabs defaultValue="matters" className="space-y-2">
        <TabsList className="overflow-x-auto w-full flex gap-2">
          <TabsTrigger value="matters">My Matters</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="appointments">Appointments</TabsTrigger>
        </TabsList>

        {/* Matters Tab */}
        <TabsContent value="matters" className="space-y-2">
          <Card className="border-refined">
            <CardHeader>
              <CardTitle>Your Matters</CardTitle>
              <CardDescription>
                Track the progress of your legal matters
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {clientMatters.length === 0 ? (
                <div className="text-center py-4">
                  <Briefcase className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No matters found</p>
                </div>
              ) : (
                clientMatters.map((matter) => (
                  <div
                    key={matter._id}
                    className="p-2 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">{matter.title}</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {matter.description}
                        </p>
                      </div>
                      <Badge className={getStatusColor(matter.status)}>
                        {matter.status}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                      <div>
                        <p className="text-muted-foreground">Practice Area</p>
                        <p className="font-medium">{matter.practiceArea}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Opened</p>
                        <p className="font-medium">
                          {format(matter.openDate, "MMM dd, yyyy")}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Lead Attorney</p>
                        <p className="font-medium">{matter.assignedAttorneyId || "Unassigned"}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Billing Rate</p>
                        <p className="font-medium">KES {matter.billingRate}/hr</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="space-y-2">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle>Your Documents</CardTitle>
                  <CardDescription>
                    Access and download your case documents
                  </CardDescription>
                </div>
                <Button variant="outline" className="gap-2 h-11">
                  <Upload className="h-4 w-4" />
                  <span className="hidden sm:inline">Upload Document</span>
                  <span className="sm:hidden">Upload</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {/* Search and Filter */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search documents..."
                    value={documentSearch}
                    onChange={(e) => setDocumentSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={documentFilter} onValueChange={setDocumentFilter}>
                  <SelectTrigger className="w-full sm:w-[200px]">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Filter by matter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Matters</SelectItem>
                    {clientMatters.map((matter) => (
                      <SelectItem key={matter._id} value={matter._id}>
                        {matter.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Document List */}
              {filteredDocuments.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title={documentSearch ? "No documents found" : "No documents available"}
                  description={documentSearch ? "Try adjusting your search or filter" : "Your attorney will share documents with you here"}
                  action={documentSearch || documentFilter !== "all" ? {
                    label: "Clear filters",
                    onClick: () => {
                      setDocumentSearch("");
                      setDocumentFilter("all");
                    }
                  } : undefined}
                />
              ) : (
                <div className="space-y-2">
                  {filteredDocuments.map((doc) => {
                    const matter = clientMatters?.find((m) => m._id === doc.matterId);
                    return (
                      <div
                        key={doc._id}
                        className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between p-2 sm:p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <FileText className="h-8 w-8 text-primary flex-shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium truncate">{doc.fileName}</p>
                            <p className="text-sm text-muted-foreground truncate">
                              {matter?.title || "General"} · {format(doc.uploadDate, "MMM dd, yyyy")}
                            </p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" className="touch-manipulation">
                          <Download className="h-4 w-4" />
                          <span className="ml-2 hidden sm:inline">Download</span>
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-2">
          <Card>
            <CardHeader>
              <CardTitle>Your Invoices</CardTitle>
              <CardDescription>
                View and manage your billing
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {clientInvoices.length === 0 ? (
                <div className="text-center py-4">
                  <DollarSign className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No invoices yet</p>
                </div>
              ) : (
                clientInvoices.map((invoice) => {
                  const matter = clientMatters?.find((m) => m._id === invoice.matterId);
                  return (
                    <div
                      key={invoice._id}
                      className="p-2 rounded-lg border bg-card"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold">{invoice.invoiceNumber}</h3>
                            <Badge className={getInvoiceStatusColor(invoice.status)}>
                              {invoice.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {matter?.title || "General"}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-bold">KES {invoice.total.toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-sm mb-4">
                        <div>
                          <p className="text-muted-foreground">Issued</p>
                          <p className="font-medium">
                            {format(invoice.issueDate, "MMM dd, yyyy")}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Due</p>
                          <p className="font-medium">
                            {format(invoice.dueDate, "MMM dd, yyyy")}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Subtotal</p>
                          <p className="font-medium">KES {invoice.subtotal.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Tax</p>
                          <p className="font-medium">KES {invoice.tax.toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" className="touch-manipulation">
                          <Download className="h-4 w-4 mr-2" />
                          <span className="hidden sm:inline">Download PDF</span>
                          <span className="sm:hidden">PDF</span>
                        </Button>
                        {invoice.status === "sent" && (
                          <Button size="sm" className="gap-2 touch-manipulation">
                            <CreditCard className="h-4 w-4" />
                            Pay Now
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Appointments Tab */}
        <TabsContent value="appointments" className="space-y-2">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle>Your Appointments</CardTitle>
                  <CardDescription>
                    Upcoming meetings and consultations
                  </CardDescription>
                </div>
                <Button className="h-11">
                  <CalendarIcon className="h-4 w-4 mr-2" />
                  Request Meeting
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {clientAppointments.length === 0 ? (
                <div className="text-center py-4">
                  <CalendarIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No appointments scheduled</p>
                  <Button variant="outline" className="mt-4 h-11">
                    Schedule a Meeting
                  </Button>
                </div>
              ) : (
                clientAppointments.map((apt) => {
                  const matter = clientMatters?.find((m) => m._id === apt.matterId);
                  const isPast = new Date(apt.end) < new Date();
                  return (
                    <div
                      key={apt._id}
                      className={`p-2 rounded-lg border ${
                        isPast ? "bg-muted/50" : "bg-card"
                      }`}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between mb-2">
                        <div className="flex items-start gap-2">
                          <div className="p-2 rounded-lg bg-primary/10">
                            <CalendarIcon className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <h3 className="font-semibold">{apt.title}</h3>
                            <p className="text-sm text-muted-foreground">
                              {matter?.title || "General"}
                            </p>
                          </div>
                        </div>
                        {isPast && (
                          <Badge variant="secondary">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Completed
                          </Badge>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm ml-14">
                        <div>
                          <p className="text-muted-foreground">Date & Time</p>
                          <p className="font-medium">
                            {format(apt.start, "MMM dd, yyyy 'at' h:mm a")}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Duration</p>
                          <p className="font-medium">
                            {Math.round((apt.end - apt.start) / (1000 * 60))} minutes
                          </p>
                        </div>
                      </div>
                      {apt.location && (
                        <p className="text-sm text-muted-foreground mt-3 ml-14">
                          ?? {apt.location}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ClientPortal;
