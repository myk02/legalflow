/**
 * Data export — working CSV exports; danger zone for bulk delete (guarded on backend).
 */

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Download, Trash2, AlertTriangle, Loader2, Users, Briefcase } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { SettingsSectionLayout } from "./SettingsSectionLayout";

export const DataManagementSection = () => {
  const { toast } = useToast();
  const exportClients = useMutation(api.dataExport.exportClients);
  const exportMatters = useMutation(api.dataExport.exportMatters);
  const deleteAllData = useMutation(api.dataExport.deleteAllData);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [exportingClients, setExportingClients] = useState(false);
  const [exportingMatters, setExportingMatters] = useState(false);

  const convertToCSV = (data: Record<string, unknown>[]) => {
    if (data.length === 0) return "";
    const headers = Object.keys(data[0]);
    const escapeCell = (value: unknown) => {
      const cell = String(value ?? "");
      return `"${cell.replace(/"/g, '""')}"`;
    };
    const rows = data.map((row) => headers.map((h) => escapeCell(row[h])).join(","));
    return [headers.map(escapeCell).join(","), ...rows].join("\r\n");
  };

  const downloadCSV = (csv: string, filename: string) => {
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleExportClients = async () => {
    setExportingClients(true);
    try {
      const result = await exportClients();
      const csv = convertToCSV(result.data);
      if (!csv) { toast({ title: "No clients to export", description: "There are no client records yet." }); return; }
      downloadCSV(csv, `clients-${new Date().toISOString().slice(0, 10)}.csv`);
      toast({ title: "Export complete", description: `${result.count} client(s) downloaded.` });
    } catch { toast({ title: "Export failed", description: "Please try again.", variant: "destructive" }); }
    finally { setExportingClients(false); }
  };

  const handleExportMatters = async () => {
    setExportingMatters(true);
    try {
      const result = await exportMatters();
      const csv = convertToCSV(result.data);
      if (!csv) { toast({ title: "No matters to export", description: "There are no matter records yet." }); return; }
      downloadCSV(csv, `matters-${new Date().toISOString().slice(0, 10)}.csv`);
      toast({ title: "Export complete", description: `${result.count} matter(s) downloaded.` });
    } catch { toast({ title: "Export failed", description: "Please try again.", variant: "destructive" }); }
    finally { setExportingMatters(false); }
  };

  const handleDeleteAll = async () => {
    if (deleteConfirmation !== "DELETE ALL DATA") {
      toast({ title: "Confirmation required", description: 'Type "DELETE ALL DATA" exactly to confirm.', variant: "destructive" });
      return;
    }
    setIsDeleting(true);
    try {
      const result = await deleteAllData({ confirmation: deleteConfirmation });
      toast({ title: "Data deleted", description: `${result.recordsDeleted} records have been permanently removed.` });
      setDeleteDialogOpen(false); setDeleteConfirmation("");
      // Reload to reflect the cleared data
      window.location.reload();
    } catch (error) {
      toast({ title: "Deletion not completed", description: error instanceof Error ? error.message : "This action may be disabled.", variant: "destructive" });
    } finally { setIsDeleting(false); }
  };

  return (
    <SettingsSectionLayout
      title="Export & privacy"
      description="Download copies of your data for records or migration. Destructive actions require explicit confirmation."
    >
      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Export data</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Download CSV files you can open in Excel or Google Sheets.</p>
          </div>
        </div>
        <div className="legal-panel-body pt-0">
          <table className="w-full">
            <tbody>
              <tr className="border-b border-[var(--color-border)] last:border-b-0">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="icon-box"><Users className="h-5 w-5" /></div>
                    <div>
                      <p className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>Clients</p>
                      <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Name, email, phone, and intake date</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 w-36 text-right">
                  <Button variant="outline" size="sm" onClick={handleExportClients} disabled={exportingClients}>
                    {exportingClients ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Download className="h-4 w-4 mr-2" />Export CSV</>}
                  </Button>
                </td>
              </tr>
              <tr className="border-b border-[var(--color-border)] last:border-b-0">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="icon-box"><Briefcase className="h-5 w-5" /></div>
                    <div>
                      <p className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>Matters</p>
                      <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Case list with key fields</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 w-36 text-right">
                  <Button variant="outline" size="sm" onClick={handleExportMatters} disabled={exportingMatters}>
                    {exportingMatters ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Download className="h-4 w-4 mr-2" />Export CSV</>}
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="legal-panel legal-panel--static overflow-hidden" style={{ borderColor: "var(--color-danger)" }}>
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-3" style={{ color: "var(--color-danger)" }}>
              <AlertTriangle className="h-4 w-4" />
              Danger zone
            </h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
              Permanently delete all clients, matters, documents, billing records, and settings.
            </p>
          </div>
        </div>
        <div className="legal-panel-body pt-0">
          <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
            <Trash2 className="h-4 w-4 mr-2" />
            Delete all firm data
          </Button>
        </div>
      </div>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Delete all firm data?</DialogTitle>
            <DialogDescription>This permanently removes clients, matters, documents, time entries, invoices, and settings.</DialogDescription>
          </DialogHeader>
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>This action is irreversible</AlertTitle>
            <AlertDescription>Export any data you need before continuing.</AlertDescription>
          </Alert>
          <div className="space-y-3">
            <label className="text-sm">
              Type <span className="font-mono font-semibold">DELETE ALL DATA</span> to confirm
            </label>
            <Input
              value={deleteConfirmation}
              onChange={(e) => setDeleteConfirmation(e.target.value)}
              placeholder="DELETE ALL DATA"
              className="font-mono"
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDeleteDialogOpen(false); setDeleteConfirmation(""); }}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteAll} disabled={isDeleting || deleteConfirmation !== "DELETE ALL DATA"}>
              {isDeleting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Deleting...</> : "Delete everything"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingsSectionLayout>
  );
};
