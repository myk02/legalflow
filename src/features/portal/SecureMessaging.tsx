import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { MessageSquare, Send, Paperclip, Search, Archive, Star } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import LoadingSpinner from "@/components/LoadingSpinner";

interface SecureMessagingProps {
  clientId: Id<"clients">;
  isClient?: boolean;
}

export default function SecureMessaging({ clientId, isClient = false }: SecureMessagingProps) {
  const { toast } = useToast();
  const [selectedThreadId, setSelectedThreadId] = useState<Id<"messageThreads"> | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [newThreadOpen, setNewThreadOpen] = useState(false);
  const [newThreadSubject, setNewThreadSubject] = useState("");
  const [newThreadMessage, setNewThreadMessage] = useState("");

  // Queries
  const threads = useQuery(
    api.messages.getClientThreads,
    clientId ? { clientId } : "skip"
  );
  const messages = useQuery(
    api.messages.getThreadMessages,
    selectedThreadId ? { threadId: selectedThreadId } : "skip"
  );

  // Mutations
  const sendMessage = useMutation(api.messages.sendMessage);
  const createThread = useMutation(api.messages.createThread);
  const markAsRead = useMutation(api.messages.markAsRead);
  const archiveThread = useMutation(api.messages.archiveThread);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedThreadId) return;

    try {
      await sendMessage({
        threadId: selectedThreadId,
        content: newMessage,
      });
      setNewMessage("");
      toast({
        title: "Message sent",
        description: "Your message has been delivered.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCreateThread = async () => {
    if (!newThreadSubject.trim() || !newThreadMessage.trim()) {
      toast({
        title: "Missing information",
        description: "Please provide both a subject and message.",
        variant: "destructive",
      });
      return;
    }

    try {
      const threadId = await createThread({
        clientId,
        subject: newThreadSubject,
        initialMessage: newThreadMessage,
      });
      setNewThreadOpen(false);
      setNewThreadSubject("");
      setNewThreadMessage("");
      setSelectedThreadId(threadId);
      toast({
        title: "Thread created",
        description: "Your message has been sent.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create thread. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleSelectThread = async (threadId: Id<"messageThreads">) => {
    setSelectedThreadId(threadId);
    await markAsRead({ threadId });
  };

  const selectedThread = threads?.find((t) => t._id === selectedThreadId);

  if (!threads) {
    return <LoadingSpinner />;
  }

  return (
    <div className="flex h-[600px] border rounded-lg overflow-hidden">
      {/* Thread List */}
      <div className="w-1/3 border-r flex flex-col">
        <div className="p-2 border-b space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Messages</h3>
            <Dialog open={newThreadOpen} onOpenChange={setNewThreadOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <MessageSquare className="h-4 w-4 mr-2" />
                  New Message
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New Message</DialogTitle>
                  <DialogDescription>
                    Start a new conversation
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-2">
                  <div>
                    <label className="text-sm font-medium">Subject</label>
                    <Input
                      value={newThreadSubject}
                      onChange={(e) => setNewThreadSubject(e.target.value)}
                      placeholder="Enter subject..."
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Message</label>
                    <Textarea
                      value={newThreadMessage}
                      onChange={(e) => setNewThreadMessage(e.target.value)}
                      placeholder="Type your message..."
                      rows={6}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setNewThreadOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button onClick={handleCreateThread}>Send Message</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search messages..." className="pl-8" />
          </div>
        </div>

        <ScrollArea className="flex-1">
          {threads.length === 0 ? (
            <div className="p-2 text-center text-muted-foreground">
              <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No messages yet</p>
            </div>
          ) : (
            <div className="divide-y">
              {threads.map((thread) => {
                const unreadCount = thread.unreadCount?.[clientId] || 0;
                const isSelected = selectedThreadId === thread._id;

                return (
                  <div
                    key={thread._id}
                    className={`p-2 cursor-pointer hover:bg-muted/50 transition-colors ${
                      isSelected ? "bg-muted" : ""
                    }`}
                    onClick={() => handleSelectThread(thread._id)}
                  >
                    <div className="flex items-start justify-between mb-1">
                      <h4 className="font-medium text-sm">{thread.subject}</h4>
                      {unreadCount > 0 && (
                        <Badge variant="default" className="ml-2">
                          {unreadCount}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-1">
                      {thread.lastMessagePreview}
                    </p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{thread.lastMessageSender}</span>
                      <span>{format(thread.lastMessageAt, "MMM d, h:mm a")}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Message View */}
      <div className="flex-1 flex flex-col">
        {selectedThread ? (
          <>
            {/* Thread Header */}
            <div className="p-2 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">{selectedThread.subject}</h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedThread.participants.length} participants
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {selectedThread.priority && (
                    <Badge
                      variant={
                        selectedThread.priority === "urgent"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {selectedThread.priority}
                    </Badge>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      archiveThread({
                        threadId: selectedThread._id,
                        isArchived: !selectedThread.isArchived,
                      })
                    }
                  >
                    <Archive className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-2">
              {!messages ? (
                <LoadingSpinner />
              ) : (
                <div className="space-y-2">
                  {messages.map((message) => {
                    const isOwnMessage = message.senderType === (isClient ? "client" : "attorney");

                    return (
                      <div
                        key={message._id}
                        className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[70%] rounded-lg p-2 ${
                            isOwnMessage
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium">
                              {message.senderName}
                            </span>
                            <span className="text-xs opacity-70">
                              {format(message.sentAt, "MMM d, h:mm a")}
                            </span>
                          </div>
                          <p className="text-sm whitespace-pre-wrap">
                            {message.content}
                          </p>
                          {message.attachments && message.attachments.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {message.attachments.map((attachment, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center gap-2 text-xs p-2 rounded bg-background/10"
                                >
                                  <Paperclip className="h-3 w-3" />
                                  <span>{attachment.name}</span>
                                  <span className="opacity-70">
                                    ({Math.round(attachment.size / 1024)} KB)
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                          {message.readBy && message.readBy.length > 1 && (
                            <div className="mt-1 text-xs opacity-70">
                              ?? Read
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>

            {/* Message Input */}
            <div className="p-2 border-t">
              <div className="flex gap-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message..."
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                />
                <Button variant="outline" size="icon">
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Button onClick={handleSendMessage}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <MessageSquare className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p>Select a conversation to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
