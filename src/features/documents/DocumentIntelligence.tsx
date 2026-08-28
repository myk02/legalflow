/**
 * Document Intelligence Components
 * AI-powered document analysis, risk detection, and metadata display
 */

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Id } from "@convex/_generated/dataModel";
import { format } from "date-fns";
import {
  Brain,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
  Calendar as CalendarIcon,
  DollarSign,
  FileText,
  Scale,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AIFeatureGuard } from "@/components/AIFeatureGuard";

interface DocumentMetadataViewerProps {
  documentId: Id<"documents">;
  onAnalyze?: () => void;
}

export const DocumentMetadataViewer = ({ documentId, onAnalyze }: DocumentMetadataViewerProps) => {
  const metadata = useQuery(api.documentMetadata.getByDocument, { documentId });
  const [analyzing, _setAnalyzing] = useState(false);

  if (!metadata) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Document Analysis
          </CardTitle>
          <CardDescription>Extract metadata, detect risks, and check compliance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4 space-y-2">
            <p className="text-muted-foreground">This document hasn't been analyzed yet.</p>
            <AIFeatureGuard
              fallback={<p className="text-sm text-muted-foreground italic">AI analysis is currently unavailable.</p>}
            >
              <Button onClick={onAnalyze} disabled={analyzing}>
                {analyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Brain className="h-4 w-4 mr-2" />
                    Analyze with AI
                  </>
                )}
              </Button>
            </AIFeatureGuard>
          </div>
        </CardContent>
      </Card>
    );
  }

  const riskColor =
    metadata.overallRiskScore >= 8
      ? "text-red-600"
      : metadata.overallRiskScore >= 5
        ? "text-yellow-600"
        : "text-green-600";

  const confidenceColor =
    metadata.confidence >= 85 ? "text-green-600" : metadata.confidence >= 70 ? "text-yellow-600" : "text-red-600";

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            <CardTitle>AI Analysis</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Confidence</p>
              <p className={cn("text-sm font-semibold", confidenceColor)}>{metadata.confidence}%</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Risk Score</p>
              <p className={cn("text-2xl font-bold", riskColor)}>{metadata.overallRiskScore}/10</p>
            </div>
          </div>
        </div>
        <CardDescription>
          Analyzed {format(new Date(metadata.extractedAt), "MMM d, yyyy 'at' h:mm a")} by {metadata.extractedBy}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="parties">Parties</TabsTrigger>
            <TabsTrigger value="risks">Risks</TabsTrigger>
            <TabsTrigger value="clauses">Clauses</TabsTrigger>
            <TabsTrigger value="compliance">Compliance</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-2">
            <div className="grid gap-2 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Document Type</Label>
                <Badge variant="secondary" className="text-sm">
                  {metadata.documentType}
                </Badge>
              </div>
              <div className="space-y-2">
                <Label>Jurisdiction</Label>
                <p className="text-sm">{metadata.jurisdiction}</p>
              </div>
            </div>

            {metadata.dates.execution && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4" />
                  Execution Date
                </Label>
                <p className="text-sm">{format(new Date(metadata.dates.execution), "MMMM d, yyyy")}</p>
              </div>
            )}

            {metadata.dates.deadlines.length > 0 && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  Deadlines ({metadata.dates.deadlines.length})
                </Label>
                <div className="space-y-2">
                  {metadata.dates.deadlines.map((deadline, idx) => (
                    <div key={idx} className="p-2 border rounded-lg">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{deadline.description}</span>
                        <Badge variant="outline">{deadline.type}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {format(new Date(deadline.date), "MMM d, yyyy")}
                      </p>
                      <Progress value={deadline.confidence} className="mt-2 h-1" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {metadata.financialTerms && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Financial Terms
                </Label>
                <div className="p-2 border rounded-lg space-y-1">
                  {metadata.financialTerms.totalValue && (
                    <p className="text-sm">
                      <span className="font-medium">Total Value:</span> {metadata.financialTerms.currency}{" "}
                      {metadata.financialTerms.totalValue.toLocaleString()}
                    </p>
                  )}
                  {metadata.financialTerms.paymentSchedule && (
                    <p className="text-sm">
                      <span className="font-medium">Payment Schedule:</span> {metadata.financialTerms.paymentSchedule}
                    </p>
                  )}
                  <Progress value={metadata.financialTerms.confidence} className="mt-2 h-1" />
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="parties" className="space-y-2">
            <Label className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Identified Parties ({metadata.parties.length})
            </Label>
            {metadata.parties.length === 0 ? (
              <p className="text-sm text-muted-foreground">No parties identified</p>
            ) : (
              <div className="space-y-2">
                {metadata.parties.map((party, idx) => (
                  <div key={idx} className="p-2 border rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{party.name}</span>
                      <Badge variant="outline">{party.role}</Badge>
                    </div>
                    {party.contact && <p className="text-sm text-muted-foreground mt-1">{party.contact}</p>}
                    <Progress value={party.confidence} className="mt-2 h-1" />
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="risks" className="space-y-2">
            <Label className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Risk Flags ({metadata.riskFlags.length})
            </Label>
            {metadata.riskFlags.length === 0 ? (
              <Alert>
                <CheckCircle2 className="h-4 w-4" />
                <AlertTitle>No significant risks detected</AlertTitle>
                <AlertDescription>This document appears to be low risk.</AlertDescription>
              </Alert>
            ) : (
              <ScrollArea className="h-[300px]">
                <div className="space-y-2">
                  {metadata.riskFlags.map((risk, idx) => {
                    const severityColor =
                      risk.severity === "critical"
                        ? "border-red-500 bg-red-50 dark:bg-red-950"
                        : risk.severity === "high"
                          ? "border-orange-500 bg-orange-50 dark:bg-orange-950"
                          : risk.severity === "medium"
                            ? "border-yellow-500 bg-yellow-50 dark:bg-yellow-950"
                            : "border-blue-500 bg-blue-50 dark:bg-blue-950";

                    return (
                      <div key={idx} className={cn("p-2 border-l-4 rounded-lg", severityColor)}>
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant={risk.severity === "critical" || risk.severity === "high" ? "destructive" : "secondary"}>
                            {risk.severity.toUpperCase()}
                          </Badge>
                          <Badge variant="outline">{risk.category}</Badge>
                        </div>
                        <p className="text-sm font-medium mb-1">{risk.description}</p>
                        {risk.recommendation && (
                          <p className="text-sm text-muted-foreground italic mt-2">
                            ?? {risk.recommendation}
                          </p>
                        )}
                        <Progress value={risk.confidence} className="mt-2 h-1" />
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </TabsContent>

          <TabsContent value="clauses" className="space-y-2">
            <Label className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Key Clauses ({metadata.keyClauses.length})
            </Label>
            {metadata.keyClauses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No key clauses identified</p>
            ) : (
              <ScrollArea className="h-[300px]">
                <div className="space-y-2">
                  {metadata.keyClauses.map((clause, idx) => (
                    <div key={idx} className="p-2 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-sm capitalize">{clause.clauseType}</span>
                        {clause.present ? (
                          <Badge variant="default">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Present
                          </Badge>
                        ) : (
                          <Badge variant="destructive">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Missing
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{clause.content}</p>
                      {clause.location && (
                        <p className="text-xs text-muted-foreground mt-1">Location: {clause.location}</p>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </TabsContent>

          <TabsContent value="compliance" className="space-y-2">
            <Label className="flex items-center gap-2">
              <Scale className="h-4 w-4" />
              Compliance Checks ({metadata.complianceChecks.length})
            </Label>
            {metadata.complianceChecks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No compliance checks performed</p>
            ) : (
              <div className="space-y-2">
                {metadata.complianceChecks.map((check, idx) => {
                  const statusColor =
                    check.status === "compliant"
                      ? "border-green-500 bg-green-50 dark:bg-green-950"
                      : check.status === "non_compliant"
                        ? "border-red-500 bg-red-50 dark:bg-red-950"
                        : "border-yellow-500 bg-yellow-50 dark:bg-yellow-950";

                  const StatusIcon =
                    check.status === "compliant"
                      ? CheckCircle2
                      : check.status === "non_compliant"
                        ? AlertTriangle
                        : AlertCircle;

                  return (
                    <div key={idx} className={cn("p-2 border-l-4 rounded-lg", statusColor)}>
                      <div className="flex items-center gap-2 mb-2">
                        <StatusIcon className="h-4 w-4" />
                        <span className="font-medium text-sm">{check.regulation}</span>
                      </div>
                      <Badge
                        variant={
                          check.status === "compliant"
                            ? "default"
                            : check.status === "non_compliant"
                              ? "destructive"
                              : "secondary"
                        }
                        className="mb-2"
                      >
                        {check.status.replace("_", " ").toUpperCase()}
                      </Badge>
                      <p className="text-sm text-muted-foreground">{check.details}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {metadata.confidence < 85 && !metadata.reviewedBy && (
          <Alert className="mt-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Low Confidence Extraction</AlertTitle>
            <AlertDescription>
              This extraction has {metadata.confidence}% confidence. Please review and confirm the accuracy of extracted
              data.
            </AlertDescription>
          </Alert>
        )}

        {metadata.reviewedBy && (
          <div className="mt-4 p-2 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              ? Reviewed by {metadata.reviewedBy} on {format(new Date(metadata.reviewedAt!), "MMM d, yyyy")}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

interface RiskDashboardProps {
  className?: string;
}

export const RiskDashboard = ({ className }: RiskDashboardProps) => {
  const riskDistribution = useQuery(api.documentMetadata.getRiskDistribution);
  const highRiskDocs = useQuery(api.documentMetadata.getHighRiskDocuments, { minRiskScore: 7 });

  if (!riskDistribution) {
    return <div>Loading risk data...</div>;
  }

  const total = riskDistribution.low + riskDistribution.medium + riskDistribution.high + riskDistribution.critical;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Risk Distribution
        </CardTitle>
        <CardDescription>Document risk analysis across your portfolio</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="grid gap-2 md:grid-cols-4">
          <div className="p-2 border rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Low Risk</span>
              <Badge variant="outline" className="bg-green-50">
                {riskDistribution.low}
              </Badge>
            </div>
            <Progress value={total ? (riskDistribution.low / total) * 100 : 0} className="mt-2 bg-green-100" />
          </div>
          <div className="p-2 border rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Medium Risk</span>
              <Badge variant="outline" className="bg-yellow-50">
                {riskDistribution.medium}
              </Badge>
            </div>
            <Progress value={total ? (riskDistribution.medium / total) * 100 : 0} className="mt-2 bg-yellow-100" />
          </div>
          <div className="p-2 border rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">High Risk</span>
              <Badge variant="outline" className="bg-orange-50">
                {riskDistribution.high}
              </Badge>
            </div>
            <Progress value={total ? (riskDistribution.high / total) * 100 : 0} className="mt-2 bg-orange-100" />
          </div>
          <div className="p-2 border rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Critical Risk</span>
              <Badge variant="destructive">{riskDistribution.critical}</Badge>
            </div>
            <Progress value={total ? (riskDistribution.critical / total) * 100 : 0} className="mt-2 bg-red-100" />
          </div>
        </div>

        {highRiskDocs && highRiskDocs.length > 0 && (
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              High Risk Documents ({highRiskDocs.length})
            </Label>
            <ScrollArea className="h-[200px]">
              <div className="space-y-2">
                {highRiskDocs.slice(0, 5).map((doc) => (
                  <div key={doc._id} className="p-2 border border-red-200 rounded-lg bg-red-50 dark:bg-red-950">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Document #{doc.documentId}</span>
                      <Badge variant="destructive">{doc.overallRiskScore}/10</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {doc.riskFlags.length} risk{doc.riskFlags.length !== 1 ? "s" : ""} identified
                    </p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <p className={cn("text-sm font-medium mb-2", className)}>{children}</p>
);
