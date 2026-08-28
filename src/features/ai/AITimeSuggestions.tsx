import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Sparkles, Check, X, Edit, Clock, DollarSign, TrendingUp } from "lucide-react";
import { useUser } from "@clerk/clerk-react";
import { toast } from "@/components/ui/sonner";
import { Id } from "@convex/_generated/dataModel";

export const AITimeSuggestions = () => {
  const { user } = useUser();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState<any>(null);
  const [selectedMatter, setSelectedMatter] = useState<string>("");
  const [adjustedDuration, setAdjustedDuration] = useState<string>("");

  const suggestions = useQuery(api.ai.activityTracker.getPendingSuggestions, {
    userId: user?.id || "",
  });
  
  const stats = useQuery(api.ai.activityTracker.getSuggestionsStats, {
    userId: user?.id || "",
  });

  const matters = useQuery(api.matters.getAll);
  const acceptSuggestion = useMutation(api.ai.activityTracker.acceptSuggestion);
  const rejectSuggestion = useMutation(api.ai.activityTracker.rejectSuggestion);

  const handleAccept = async (suggestionId: Id<"aiActivityLog">) => {
    if (!selectedMatter) {
      toast.error("Please select a matter");
      return;
    }

    try {
      await acceptSuggestion({
        suggestionId,
        matterId: selectedMatter as Id<"matters">,
        adjustedDuration: adjustedDuration ? parseFloat(adjustedDuration) : undefined,
      });
      toast.success("Time entry created successfully");
      setEditDialogOpen(false);
      setSelectedSuggestion(null);
      setSelectedMatter("");
      setAdjustedDuration("");
    } catch (error) {
      toast.error("Failed to create time entry");
    }
  };

  const handleReject = async (id: Id<"aiActivityLog">) => {
    try {
      await rejectSuggestion({ id });
      toast.success("Suggestion dismissed");
    } catch (error) {
      toast.error("Failed to dismiss suggestion");
    }
  };

  const openEditDialog = (suggestion: any) => {
    setSelectedSuggestion(suggestion);
    setAdjustedDuration(suggestion.suggestedTimeEntry?.duration?.toString() || "");
    setEditDialogOpen(true);
  };

  if (!suggestions || suggestions.length === 0) return null;

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "email":
        return "??";
      case "document":
        return "??";
      case "calendar":
        return "??";
      case "meeting":
        return "??";
      default:
        return "?";
    }
  };

  return (
    <>
      <Card className="border-l-4 border-l-purple-500 bg-gradient-to-r from-purple-500/10 to-transparent animate-in slide-in-from-top">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-500 animate-pulse" />
              AI Detected Unbilled Activities
            </CardTitle>
            {stats && (
              <div className="flex items-center gap-2 text-xs">
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3 text-muted-foreground" />
                  <span className="font-medium">{stats.totalHours.toFixed(1)}h</span>
                </div>
                {stats.totalValue > 0 && (
                  <div className="flex items-center gap-1">
                    <DollarSign className="h-3 w-3 text-green-500" />
                    <span className="font-medium text-green-500">
                      ${stats.totalValue.toFixed(0)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {suggestions.map((suggestion) => {
            const entry = suggestion.suggestedTimeEntry;
            if (!entry) return null;

            const confidenceColor =
              entry.confidence > 0.8
                ? "text-green-500"
                : entry.confidence > 0.6
                ? "text-yellow-500"
                : "text-orange-500";

            return (
              <div
                key={suggestion._id}
                className="flex items-start gap-2 p-2 bg-muted/50 rounded-lg hover:bg-muted/70 transition-colors"
              >
                <div className="text-2xl mt-1">
                  {getActivityIcon(suggestion.activityType)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm">
                      {entry.duration}h - {entry.description}
                    </span>
                    {entry.billable && (
                      <Badge variant="outline" className="text-[10px] bg-green-500/10 text-green-500 border-green-500/20">
                        Billable
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="capitalize">{suggestion.activityType}</span>
                    <span>·</span>
                    <span className={confidenceColor}>
                      {(entry.confidence * 100).toFixed(0)}% confident
                    </span>
                    {entry.clientName && (
                      <>
                        <span>·</span>
                        <span>{entry.clientName}</span>
                      </>
                    )}
                    {entry.estimatedValue && (
                      <>
                        <span>·</span>
                        <span className="text-green-500 font-medium">
                          ~${entry.estimatedValue}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => openEditDialog(suggestion)}
                    className="bg-green-500 hover:bg-green-600 text-white"
                  >
                    <Check className="h-3 w-3 mr-1" />
                    Log
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleReject(suggestion._id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            );
          })}

          <div className="pt-2 border-t border-border">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>?? Tip: Review and log these activities to capture all billable hours</span>
              <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                <a href="/billing">View All Time ?</a>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit/Accept Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Time Entry</DialogTitle>
          </DialogHeader>
          {selectedSuggestion && (
            <div className="space-y-2">
              <div className="p-2 bg-muted/50 rounded-lg">
                <div className="text-sm font-medium mb-1">
                  {selectedSuggestion.suggestedTimeEntry?.description}
                </div>
                <div className="text-xs text-muted-foreground">
                  Activity: {selectedSuggestion.activityType}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Select Matter *</label>
                <Select value={selectedMatter} onValueChange={setSelectedMatter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a matter..." />
                  </SelectTrigger>
                  <SelectContent>
                    {matters?.map((matter) => (
                      <SelectItem key={matter._id} value={matter._id}>
                        {matter.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium">Duration (hours)</label>
                <Input
                  type="number"
                  step="0.1"
                  value={adjustedDuration}
                  onChange={(e) => setAdjustedDuration(e.target.value)}
                  placeholder="e.g., 1.5"
                />
                <div className="text-xs text-muted-foreground mt-1">
                  AI suggested: {selectedSuggestion.suggestedTimeEntry?.duration}h
                </div>
              </div>

              {selectedSuggestion.suggestedTimeEntry?.estimatedValue && (
                <div className="p-2 bg-green-500/10 rounded-lg border border-green-500/20">
                  <div className="flex items-center gap-2 text-sm">
                    <TrendingUp className="h-4 w-4 text-green-500" />
                    <span className="text-green-500 font-medium">
                      Estimated value: $
                      {selectedSuggestion.suggestedTimeEntry.estimatedValue}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => handleAccept(selectedSuggestion._id)}
              disabled={!selectedMatter}
            >
              <Check className="h-4 w-4 mr-1.5" />
              Create Time Entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
