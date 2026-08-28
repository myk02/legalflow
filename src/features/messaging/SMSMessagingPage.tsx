import { useState, useEffect, useRef, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import {
  MessageSquare,
  Send,
  Plus,
  Archive,
  Clock,
  CheckCheck,
  ChevronLeft,
  Inbox,
  BellRing,
  Reply,
  LayoutTemplate,
  ShieldCheck,
} from "lucide-react";
import { format } from "date-fns";
import type { Id } from "@convex/_generated/dataModel";
import type { Doc } from "@convex/_generated/dataModel";

type SmsConversation = Doc<"smsConversations">;

// GSM-7 encoding: 160 chars for single segment, 153 per segment for multi-part
const smsSegments = (text: string) =>
  text.length === 0 ? 0 : text.length <= 160 ? 1 : Math.ceil(text.length / 153);

const SMSTemplates = () => {
  const templates = useQuery(api.smsMessaging.listTemplates, {});
  const createTemplate = useMutation(api.smsMessaging.createTemplate);
  const deleteTemplate = useMutation(api.smsMessaging.deleteTemplate);
  const { toast } = useToast();
  const [newTemplateOpen, setNewTemplateOpen] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateContent, setTemplateContent] = useState("");

  const handleCreate = async () => {
    try {
      await createTemplate({
        name: templateName,
        content: templateContent,
        variables: [],
      });
      toast({ title: "Template created" });
      setNewTemplateOpen(false);
      setTemplateName("");
      setTemplateContent("");
    } catch (error) {
      console.error("Failed to create template:", error);
      toast({ title: "Error", description: "Failed to create template", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">SMS Templates</h3>
        <Button size="sm" variant="outline" onClick={() => setNewTemplateOpen(true)}>
          <Plus className="h-3.5 w-3.5 mr-1" />
          New Template
        </Button>
      </div>
      {(!templates || templates.length === 0) ? (
        <p className="text-sm text-muted-foreground">No templates yet</p>
      ) : (
        <div className="space-y-2">
          {templates.map((t) => (
            <div key={t._id} className="p-2 border border-border rounded-lg flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{t.name}</p>
                <p className="text-xs text-muted-foreground truncate max-w-xs">{t.content}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => deleteTemplate({ id: t._id as any })}>
                <Archive className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={newTemplateOpen} onOpenChange={setNewTemplateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New SMS Template</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <div className="space-y-2"><Label>Name</Label><Input value={templateName} onChange={(e) => setTemplateName(e.target.value)} /></div>
            <div className="space-y-2"><Label>Message</Label><Textarea value={templateContent} onChange={(e) => setTemplateContent(e.target.value)} rows={4} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewTemplateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!templateName || !templateContent}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const SMSMessagingPage = () => {
  const [view, setView] = useState<"list" | "conversation">("list");
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [convTab, setConvTab] = useState<string>("all");
  const [newMessageOpen, setNewMessageOpen] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [newClientId, setNewClientId] = useState("");
  const [newContent, setNewContent] = useState("");
  const [replyContent, setReplyContent] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const activeConversations = useQuery(api.smsMessaging.listConversations, { status: "active" });
  const archivedConversations = useQuery(api.smsMessaging.listConversations, { status: "archived" });
  const templates = useQuery(api.smsMessaging.listTemplates, {});
  const messages = useQuery(api.smsMessaging.getMessages,
    selectedConvId ? { conversationId: selectedConvId as Id<"smsConversations"> } : "skip"
  );
  const selectedConv = useQuery(api.smsMessaging.getConversation,
    selectedConvId ? { id: selectedConvId as Id<"smsConversations"> } : "skip"
  );
  const clients = useQuery(api.clients.list);

  const activeList: SmsConversation[] = useMemo(() => activeConversations ?? [], [activeConversations]);
  const unreadConvCount = activeList.filter((c) => c.unreadCount > 0).length;
  const totalUnreadMessages = activeList.reduce((s, c) => s + c.unreadCount, 0);
  const awaitingReplyCount = activeList.filter((c) => c.lastMessageDirection === "received").length;
  const templateCount = templates?.length ?? 0;

  // Prefill phone number when client changes
  useEffect(() => {
    if (newClientId && clients) {
      const client = clients.find((c) => c._id === newClientId);
      setNewPhone(client?.phone || "");
    }
  }, [newClientId, clients]);
  const sendMessage = useMutation(api.smsMessaging.sendMessage);
  const markAsRead = useMutation(api.smsMessaging.markAsRead);
  const archiveConv = useMutation(api.smsMessaging.archiveConversation);
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (selectedConvId) {
      markAsRead({ conversationId: selectedConvId as Id<"smsConversations"> });
    }
  }, [selectedConvId, markAsRead]);

  const handleNewConversation = async () => {
    if (!newClientId || !newContent || !newPhone) return;
    const client = clients?.find((c) => c._id === newClientId);
    try {
      await sendMessage({
        clientId: newClientId as Id<"clients">,
        phoneNumber: newPhone,
        clientName: client?.name || "Unknown",
        content: newContent,
      });
      toast({ title: "Message sent" });
      setNewMessageOpen(false);
      setNewPhone("");
      setNewContent("");
      setNewClientId("");
    } catch (error) {
      console.error("Failed to send message:", error);
      toast({
        title: "Send failed",
        description: error instanceof Error ? error.message : "Could not send the message",
        variant: "destructive",
      });
    }
  };

  const handleReply = async () => {
    if (!selectedConvId || !replyContent) return;
    try {
      await sendMessage({
        conversationId: selectedConvId as Id<"smsConversations">,
        clientId: selectedConv?.clientId as Id<"clients">,
        phoneNumber: selectedConv?.phoneNumber || "",
        clientName: selectedConv?.clientName || "Client",
        content: replyContent,
      });
      setReplyContent("");
    } catch (error) {
      console.error("Failed to send reply:", error);
      toast({
        title: "Send failed",
        description: error instanceof Error ? error.message : "Could not send the reply",
        variant: "destructive",
      });
    }
  };

  const selectConversation = (id: string) => {
    setSelectedConvId(id);
    setView("conversation");
  };

  const filteredConversations = useMemo(() => {
    const source: SmsConversation[] =
      convTab === "archived"
        ? (archivedConversations ?? [])
        : convTab === "unread"
          ? activeList.filter((c) => c.unreadCount > 0)
          : activeList;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (conv) =>
        conv.clientName.toLowerCase().includes(q) ||
        conv.phoneNumber.toLowerCase().includes(q) ||
        (conv.lastMessagePreview?.toLowerCase().includes(q) ?? false)
    );
  }, [activeList, archivedConversations, convTab, searchQuery]);

  return (
    <div className="space-y-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">SMS Messaging</h1>
          <p className="text-muted-foreground">Two-way text messaging with clients</p>
        </div>
        <Button onClick={() => setNewMessageOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Message
        </Button>
      </div>

      <div className="grid gap-2 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Conversations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Inbox className="h-5 w-5 text-muted-foreground" />
              <span className="text-2xl font-bold">{activeConversations?.length ?? "-"}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">{archivedConversations?.length ?? 0} archived</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Unread</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <BellRing className={`h-5 w-5 ${totalUnreadMessages > 0 ? "text-red-400" : "text-muted-foreground"}`} />
              <span className="text-2xl font-bold">{activeConversations ? totalUnreadMessages : "-"}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              in {unreadConvCount} conversation{unreadConvCount === 1 ? "" : "s"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Awaiting Reply</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Reply className="h-5 w-5 text-blue-500" />
              <span className="text-2xl font-bold">{activeConversations ? awaitingReplyCount : "-"}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">last message from client</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Templates</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <LayoutTemplate className="h-5 w-5 text-purple-500" />
              <span className="text-2xl font-bold">{templates ? templateCount : "-"}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">saved quick replies</p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={convTab} onValueChange={(v) => setConvTab(v)}>
        <TabsList>
          <TabsTrigger value="all">All ({activeConversations?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="unread">Unread ({unreadConvCount})</TabsTrigger>
          <TabsTrigger value="archived">Archived ({archivedConversations?.length ?? 0})</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
        {/* Conversation List */}
        <div className="lg:col-span-1">
          <Card>
            <CardContent className="p-0">
              <div className="p-2 border-b border-border">
                <Input
                  placeholder="Search conversations..."
                  className="text-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              {view === "conversation" && (
                <button
                  onClick={() => setView("list")}
                  className="flex items-center gap-2 p-2 text-sm text-accent hover:bg-muted w-full border-b border-border bg-transparent cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Back to conversations
                </button>
              )}
              <div className={`${view === "conversation" ? "hidden lg:block" : ""}`}>
                {filteredConversations.map((conv) => (
                  <button
                    key={conv._id}
                    onClick={() => selectConversation(conv._id)}
                    className={`w-full text-left p-2 border-b border-border hover:bg-muted transition-colors cursor-pointer ${
                      selectedConvId === conv._id ? "bg-accent/5" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-sm truncate ${conv.unreadCount > 0 ? "font-semibold" : "font-medium"}`}>
                        {conv.clientName}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs text-muted-foreground">
                          {format(conv.lastMessageAt, "MMM d")}
                        </span>
                        {conv.unreadCount > 0 && (
                          <span className="inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-accent text-accent-foreground text-[10px] font-medium">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{conv.phoneNumber}</p>
                    {conv.lastMessagePreview && (
                      <p className={`text-xs truncate mt-0.5 ${conv.unreadCount > 0 ? "text-foreground" : "text-muted-foreground"}`}>
                        {conv.lastMessageDirection === "sent" ? "You: " : ""}
                        {conv.lastMessagePreview}
                      </p>
                    )}
                  </button>
                ))}
                {filteredConversations.length === 0 && (
                  <div className="p-2 text-center text-muted-foreground">
                    <MessageSquare className="h-6 w-6 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">
                      {searchQuery.trim()
                        ? "No conversations match your search"
                        : convTab === "unread"
                          ? "No unread messages"
                          : convTab === "archived"
                            ? "No archived conversations"
                            : "No conversations yet"}
                    </p>
                    {!searchQuery.trim() && convTab === "all" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-3"
                        onClick={() => setNewMessageOpen(true)}
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" />
                        Start a conversation
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          <div className="mt-4">
            <SMSTemplates />
          </div>
        </div>

        {/* Conversation View */}
        <div className="lg:col-span-2">
          <Card className="h-[600px] flex flex-col">
            {selectedConv && view === "conversation" ? (
              <>
                <div className="p-2 border-b border-border flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{selectedConv.clientName}</p>
                    <p className="text-xs text-muted-foreground">{selectedConv.phoneNumber}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => archiveConv({ id: selectedConv._id as any })}>
                    <Archive className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                  {messages?.map((msg) => (
                    <div key={msg._id} className={`flex ${msg.direction === "sent" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                        msg.direction === "sent"
                          ? "bg-accent text-accent-foreground"
                          : "bg-muted"
                      }`}>
                        <p>{msg.content}</p>
                        <div className={`flex items-center gap-1 mt-1 text-[10px] ${
                          msg.direction === "sent" ? "text-accent-foreground/70" : "text-muted-foreground"
                        }`}>
                          <span>{format(msg.sentAt, "h:mm a")}</span>
                          {msg.direction === "sent" && (
                            msg.status === "delivered" || msg.status === "read"
                              ? <CheckCheck className="h-3 w-3" />
                              : <Clock className="h-3 w-3" />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                <div className="p-2 border-t border-border">
                  <form onSubmit={(e) => { e.preventDefault(); handleReply(); }} className="flex gap-2">
                    <Input
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1"
                    />
                    <Button type="submit" disabled={!replyContent}>
                      <Send className="h-4 w-4" />
                    </Button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <div className="text-center">
                  <MessageSquare className="h-8 w-8 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">Select a conversation to view messages</p>
                  <p className="text-xs mt-1">Or start a new conversation</p>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* New Message Dialog */}
      <Dialog open={newMessageOpen} onOpenChange={setNewMessageOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New SMS Message</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <div className="space-y-2">
              <Label>Client</Label>
              <Select value={newClientId} onValueChange={setNewClientId}>
                <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                <SelectContent>
                  {(clients || []).map((c) => (
                    <SelectItem key={c._id} value={c._id}>{c.name} {c.phone ? `- ${c.phone}` : ""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
             <div className="space-y-2">
               <Label>Phone Number</Label>
               <Input
                 value={newPhone}
                 onChange={(e) => setNewPhone(e.target.value)}
                 placeholder="+2547XXXXXXXX"
               />
             </div>
            {(templates?.length ?? 0) > 0 && (
              <div className="space-y-2">
                <Label>Insert Template</Label>
                <Select onValueChange={(v) => {
                  const tpl = templates?.find((t) => t._id === v);
                  if (tpl) setNewContent(tpl.content);
                }}>
                  <SelectTrigger><SelectValue placeholder="Choose a saved template..." /></SelectTrigger>
                  <SelectContent>
                    {(templates || []).map((t) => (
                      <SelectItem key={t._id} value={t._id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Message</Label>
                {newContent.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {newContent.length} chars · ~{smsSegments(newContent)} SMS
                  </span>
                )}
              </div>
              <Textarea value={newContent} onChange={(e) => setNewContent(e.target.value)} rows={4} placeholder="Type your message..." />
            </div>
            <div className="flex items-start gap-2 rounded-lg border border-amber-900/50 bg-amber-950/20 p-2">
              <ShieldCheck className="h-4 w-4 mt-0.5 text-amber-400 shrink-0" />
              <p className="text-xs text-muted-foreground">
                Identify your firm in the first message, text only within quiet hours
                (8am–9pm recipient time), and honor STOP replies immediately.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewMessageOpen(false)}>Cancel</Button>
            <Button onClick={handleNewConversation} disabled={!newClientId || !newContent || !newPhone.trim()}>Send</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SMSMessagingPage;
