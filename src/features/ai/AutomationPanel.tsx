import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { 
  Play, 
  Pause, 
  Plus, 
  Trash2, 
  Clock, 
  Zap, 
  CheckCircle2,
  AlertCircle,
  Mail,
  Tag,
  UserPlus,
  CheckSquare
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CompactBadge } from "@/components/compact";

export function AutomationPanel() {
  const [showPresets, setShowPresets] = useState(false);
  
  const rules = useQuery(api.aiAgent.automation.listRules);
  const presets = useQuery(api.aiAgent.automation.getPresetRules);
  const logs = useQuery(api.aiAgent.automation.getAutomationLogs, { limit: 10 });
  
  const toggleRule = useMutation(api.aiAgent.automation.toggleRule);
  const deleteRule = useMutation(api.aiAgent.automation.deleteRule);
  const createFromPreset = useMutation(api.aiAgent.automation.createRuleFromPreset);

  const handleToggle = async (ruleId: any, enabled: boolean) => {
    await toggleRule({ ruleId, enabled });
  };

  const handleDelete = async (ruleId: any) => {
    if (confirm("Are you sure you want to delete this automation rule?")) {
      await deleteRule({ ruleId });
    }
  };

  const handleCreateFromPreset = async (presetId: string) => {
    await createFromPreset({ presetId });
    setShowPresets(false);
  };

  const getTriggerIcon = (type: string) => {
    switch (type) {
      case "deadline_approaching": return <Clock className="h-4 w-4" />;
      case "invoice_overdue": return <AlertCircle className="h-4 w-4" />;
      case "matter_stalled": return <AlertCircle className="h-4 w-4" />;
      case "client_inactive": return <UserPlus className="h-4 w-4" />;
      case "new_lead": return <UserPlus className="h-4 w-4" />;
      default: return <Zap className="h-4 w-4" />;
    }
  };

  const getActionIcon = (type: string) => {
    switch (type) {
      case "create_task": return <CheckSquare className="h-4 w-4" />;
      case "send_email": return <Mail className="h-4 w-4" />;
      case "add_tag": return <Tag className="h-4 w-4" />;
      case "create_alert": return <AlertCircle className="h-4 w-4" />;
      case "assign_to": return <UserPlus className="h-4 w-4" />;
      default: return <Zap className="h-4 w-4" />;
    }
  };

  if (!rules || !presets) {
    return (
      <Card>
        <CardContent className="p-2">
          <div className="text-center text-muted-foreground">
            Loading automations...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-2">
      {/* Header with Create Button */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="section-title-compact flex items-center gap-2">
              <Zap className="h-5 w-5 text-purple-500" />
              Automation Rules
              <CompactBadge variant="default" size="xs">
                {rules.filter((r: any) => r.enabled).length} Active
              </CompactBadge>
            </CardTitle>
            <Dialog open={showPresets} onOpenChange={setShowPresets}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Rule
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Choose Automation Template</DialogTitle>
                </DialogHeader>
                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {presets.map((preset: any) => (
                    <div
                      key={preset.id}
                      className="p-2 rounded-lg border hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="font-medium mb-1">{preset.name}</div>
                          <p className="text-sm text-muted-foreground mb-3">
                            {preset.description}
                          </p>
                          
                          {/* Trigger */}
                          <div className="flex items-center gap-2 text-xs mb-2">
                            <span className="text-muted-foreground">Trigger:</span>
                            <Badge variant="outline" className="text-xs">
                              {getTriggerIcon(preset.trigger.type)}
                              <span className="ml-1">
                                {preset.trigger.type.replace(/_/g, " ")}
                              </span>
                            </Badge>
                          </div>
                          
                          {/* Actions */}
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-muted-foreground">Actions:</span>
                            <div className="flex gap-1">
                              {preset.actions.map((action: any, i: number) => (
                                <Badge key={i} variant="secondary" className="text-xs">
                                  {getActionIcon(action.type)}
                                  <span className="ml-1">
                                    {action.type.replace(/_/g, " ")}
                                  </span>
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleCreateFromPreset(preset.id)}
                        >
                          Add
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
      </Card>

      {/* Active Rules */}
      {rules.length > 0 ? (
        <Card>
          <CardContent className="p-2 space-y-2">
            {rules.map((rule: any) => (
              <div
                key={rule._id}
                className={`p-2 rounded-lg border ${
                  rule.enabled ? "bg-card" : "bg-muted/30 opacity-60"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">{rule.name}</span>
                      {rule.enabled ? (
                        <CompactBadge variant="success" size="xs">
                          <Play className="h-3 w-3 mr-1" />
                          Active
                        </CompactBadge>
                      ) : (
                        <CompactBadge variant="default" size="xs">
                          <Pause className="h-3 w-3 mr-1" />
                          Paused
                        </CompactBadge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">
                      {rule.description}
                    </p>

                    {/* Rule Details */}
                    <div className="flex items-center gap-2 text-xs">
                      <div className="flex items-center gap-1">
                        {getTriggerIcon(rule.trigger.type)}
                        <span className="text-muted-foreground">
                          {rule.trigger.type.replace(/_/g, " ")}
                        </span>
                      </div>
                      <div className="text-muted-foreground">?</div>
                      <div className="flex gap-1">
                        {rule.actions.map((action: any, i: number) => (
                          <Badge key={i} variant="secondary" className="text-xs">
                            {getActionIcon(action.type)}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Stats */}
                    {rule.runCount > 0 && (
                      <div className="mt-2 text-xs text-muted-foreground">
                        Executed {rule.runCount} time{rule.runCount !== 1 ? "s" : ""}
                        {rule.lastRun && (
                          <> — Last run {new Date(rule.lastRun).toLocaleString()}</>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Controls */}
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={rule.enabled}
                      onCheckedChange={(checked) => handleToggle(rule._id, checked)}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(rule._id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-2 text-center">
            <Zap className="h-12 w-12 mx-auto mb-3 text-purple-500 opacity-50" />
            <h3 className="font-semibold mb-1">No Automation Rules Yet</h3>
            <p className="text-sm text-muted-foreground mb-3">
              Create rules to automate routine tasks and save time.
            </p>
            <Button onClick={() => setShowPresets(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Rule
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Recent Executions */}
      {logs && logs.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Recent Executions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {logs.slice(0, 5).map((log: any) => (
              <div
                key={log._id}
                className="flex items-center justify-between text-xs p-2 rounded border"
              >
                <div className="flex items-center gap-2">
                  {log.result === "success" ? (
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span>{log.ruleName}</span>
                </div>
                <span className="text-muted-foreground">
                  {new Date(log.executedAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
