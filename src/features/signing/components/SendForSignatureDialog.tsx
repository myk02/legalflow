import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Id } from "@convex/_generated/dataModel";
import type { Doc } from "@convex/_generated/dataModel";
import { Search } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  documents: Doc<"documents">[];
  generatedDocuments?: Doc<"generatedDocuments">[];
  matters: Doc<"matters">[];
  clients: Doc<"clients">[];
  onSubmit: (data: {
    documentId?: Id<"documents">;
    generatedDocumentId?: Id<"generatedDocuments">;
    documentName: string;
    matterId?: Id<"matters">;
    clientId?: Id<"clients">;
    recipientName: string;
    recipientEmail: string;
    message?: string;
  }) => void | Promise<void>;
}

export const SendForSignatureDialog = ({ isOpen, onClose, documents, generatedDocuments = [], matters, clients, onSubmit }: Props) => {
  const [step, setStep] = useState<"document" | "recipient" | "review">("document");
  const [selectedDocId, setSelectedDocId] = useState<string>("");
  const [selectedKind, setSelectedKind] = useState<"documents" | "generated">("documents");
  const [searchDoc, setSearchDoc] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [relatedMatter, setRelatedMatter] = useState("");
  const [relatedClient, setRelatedClient] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const q = searchDoc.toLowerCase();
  const filteredDocs = documents.filter(
    (d) => d.fileName?.toLowerCase().includes(q) || d.title?.toLowerCase().includes(q)
  );
  const filteredGenerated = generatedDocuments.filter(
    (d) => d.documentName?.toLowerCase().includes(q)
  );

  const selectedDoc =
    selectedKind === "generated"
      ? undefined
      : documents.find((d) => d._id === selectedDocId);
  const selectedGeneratedDoc =
    selectedKind === "generated"
      ? generatedDocuments.find((d) => d._id === selectedDocId)
      : undefined;
  const selectedClientName = clients.find((c) => c._id === relatedClient)?.name;

  const reset = () => {
    setStep("document");
    setSelectedDocId("");
    setSelectedKind("documents");
    setSearchDoc("");
    setRecipientName("");
    setRecipientEmail("");
    setRelatedMatter("");
    setRelatedClient("");
    setMessage("");
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (selectedKind === "generated" && !selectedGeneratedDoc) return;
    if (selectedKind === "documents" && !selectedDoc) return;
    setSubmitting(true);
    try {
      await onSubmit({
        documentId: selectedKind === "documents" ? selectedDoc!._id : undefined,
        generatedDocumentId:
          selectedKind === "generated" ? selectedGeneratedDoc!._id : undefined,
        documentName:
          selectedKind === "generated"
            ? selectedGeneratedDoc!.documentName
            : selectedDoc!.fileName || selectedDoc!.title || "Untitled",
        matterId: relatedMatter ? (relatedMatter as Id<"matters">) : undefined,
        clientId: relatedClient ? (relatedClient as Id<"clients">) : undefined,
        recipientName,
        recipientEmail,
        message: message || undefined,
      });
      reset();
    } catch {
      // Send failed — keep the entered details so the user can retry.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) { reset(); onClose(); } }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Send for Signature</DialogTitle>
          <DialogDescription>
            Choose a document and recipient for electronic signature.
          </DialogDescription>
        </DialogHeader>

        {step === "document" && (
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search documents..."
                value={searchDoc}
                onChange={(e) => setSearchDoc(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="max-h-60 overflow-y-auto space-y-3 border rounded-lg p-3">
              {filteredDocs.map((doc) => (
                <button
                  key={doc._id}
                  onClick={() => { setSelectedDocId(doc._id); setSelectedKind("documents"); setStep("recipient"); }}
                  className={`w-full text-left p-3 rounded-lg text-sm transition-colors border cursor-pointer ${
                    selectedDocId === doc._id && selectedKind === "documents"
                      ? "border-accent bg-accent/5"
                      : "border-transparent hover:bg-muted"
                  }`}
                >
                  <div className="font-medium">{doc.fileName || doc.title || "Untitled"}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{doc.fileType}</div>
                </button>
              ))}
              {filteredGenerated.map((doc) => (
                <button
                  key={doc._id}
                  onClick={() => { setSelectedDocId(doc._id); setSelectedKind("generated"); setStep("recipient"); }}
                  className={`w-full text-left p-3 rounded-lg text-sm transition-colors border cursor-pointer ${
                    selectedDocId === doc._id && selectedKind === "generated"
                      ? "border-accent bg-accent/5"
                      : "border-transparent hover:bg-muted"
                  }`}
                >
                  <div className="font-medium flex items-center gap-2">
                    {doc.documentName}
                    <span className="text-[10px] uppercase rounded bg-primary/10 px-1.5 py-0.5">Generated</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{doc.status ?? "draft"}</div>
                </button>
              ))}
              {filteredDocs.length === 0 && filteredGenerated.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No documents found</p>
              )}
            </div>
          </div>
        )}

        {step === "recipient" && (
          <div className="space-y-3">
            <div className="p-3 bg-muted rounded-lg text-sm">
              <span className="text-muted-foreground">Document: </span>
              <span className="font-medium">
                {selectedKind === "generated"
                  ? selectedGeneratedDoc?.documentName
                  : selectedDoc?.fileName || selectedDoc?.title}
              </span>
              {selectedKind === "generated" && (
                <span className="ml-2 text-[10px] uppercase rounded bg-primary/10 px-1.5 py-0.5">
                  will be copied to Documents
                </span>
              )}
            </div>

            <div className="space-y-3">
              <Label>Recipient Name</Label>
              <Input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="e.g. John Doe" />
            </div>
            <div className="space-y-3">
              <Label>Recipient Email</Label>
              <Input value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} placeholder="john@example.com" type="email" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-3">
                <Label>Related Matter (optional)</Label>
                <Select value={relatedMatter} onValueChange={setRelatedMatter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select matter" />
                  </SelectTrigger>
                  <SelectContent>
                    {matters.map((m) => (
                      <SelectItem key={m._id} value={m._id}>{m.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-3">
                <Label>Related Client (optional)</Label>
                <Select value={relatedClient} onValueChange={setRelatedClient}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((c) => (
                      <SelectItem key={c._id} value={c._id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-3">
              <Label>Message (optional)</Label>
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Add a personal message..."
                rows={3}
              />
            </div>
          </div>
        )}

        <DialogFooter className="flex justify-between">
          {step === "recipient" ? (
            <>
              <Button variant="outline" onClick={() => setStep("document")}>Back</Button>
              <Button
                onClick={handleSubmit}
                disabled={!recipientName || !recipientEmail || submitting}
              >
                {submitting ? "Sending..." : "Send for Signature"}
              </Button>
            </>
          ) : step === "document" ? (
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
