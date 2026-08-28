import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageSquare, Phone, Mail, Video, Plus, Calendar, FileText } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { Id } from "@convex/_generated/dataModel";
import { useToast } from "@/hooks/use-toast";

interface CommunicationLogProps {
    clientId: Id<"clients">;
}

export const CommunicationLog = ({ clientId }: CommunicationLogProps) => {
    const { toast } = useToast();
    const communications = useQuery(api.communicationLog.listByClient, { clientId });
    const createCommunication = useMutation(api.communicationLog.create);
    const matters = useQuery(api.matters.getByClient, { clientId });

    const [isAdding, setIsAdding] = useState(false);
    const [formData, setFormData] = useState({
        type: "email" as string,
        subject: "",
        content: "",
        sentTo: "",
        matterId: "" as string,
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await createCommunication({
                clientId,
                type: formData.type,
                subject: formData.subject,
                content: formData.content,
                sentTo: formData.sentTo,
                matterId: formData.matterId ? (formData.matterId as Id<"matters">) : undefined,
            });
            toast({
                title: "Communication logged",
                description: "The communication has been added to the log.",
            });
            setFormData({
                type: "email",
                subject: "",
                content: "",
                sentTo: "",
                matterId: "",
            });
            setIsAdding(false);
        } catch (error) {
            toast({
                title: "Error",
                description: "Could not log communication. Please try again.",
                variant: "destructive",
            });
        }
    };

    const getTypeIcon = (type: string) => {
        switch (type) {
            case "email":
                return <Mail className="h-4 w-4" />;
            case "phone":
                return <Phone className="h-4 w-4" />;
            case "meeting":
                return <Video className="h-4 w-4" />;
            case "sms":
                return <MessageSquare className="h-4 w-4" />;
            default:
                return <MessageSquare className="h-4 w-4" />;
        }
    };

    const getTypeColor = (type: string) => {
        switch (type) {
            case "email":
                return "bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400";
            case "phone":
                return "bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-400";
            case "meeting":
                return "bg-purple-100 text-purple-700 dark:bg-purple-950/30 dark:text-purple-400";
            case "sms":
                return "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400";
            default:
                return "bg-gray-100 text-gray-700 dark:bg-gray-950/30 dark:text-gray-400";
        }
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Communication Log</h3>
                <Button size="sm" onClick={() => setIsAdding(!isAdding)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Log Communication
                </Button>
            </div>

            {isAdding && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">New Communication Entry</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-2">
                                    <Label htmlFor="type">Type</Label>
                                    <Select value={formData.type} onValueChange={(value: any) => setFormData({ ...formData, type: value })}>
                                        <SelectTrigger id="type">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="email">Email</SelectItem>
                                            <SelectItem value="phone">Phone Call</SelectItem>
                                            <SelectItem value="meeting">Meeting</SelectItem>
                                            <SelectItem value="sms">SMS</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="sentTo">Sent To</Label>
                                    <Input
                                        id="sentTo"
                                        value={formData.sentTo}
                                        onChange={(e) => setFormData({ ...formData, sentTo: e.target.value })}
                                        placeholder="Email or phone number"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="matter">Related Matter (Optional)</Label>
                                <Select value={formData.matterId || "none"} onValueChange={(value) => setFormData({ ...formData, matterId: value === "none" ? "" : value })}>
                                    <SelectTrigger id="matter">
                                        <SelectValue placeholder="Select a matter" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">None</SelectItem>
                                        {matters?.map((matter) => (
                                            <SelectItem key={matter._id} value={matter._id}>
                                                {matter.title}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="subject">Subject</Label>
                                <Input
                                    id="subject"
                                    value={formData.subject}
                                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                    placeholder="Brief subject line"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="content">Content</Label>
                                <Textarea
                                    id="content"
                                    value={formData.content}
                                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                                    placeholder="Detailed content of the communication..."
                                    rows={4}
                                    required
                                />
                            </div>
                            <div className="flex gap-2">
                                <Button type="submit">Save Communication</Button>
                                <Button type="button" variant="outline" onClick={() => setIsAdding(false)}>
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            <div className="space-y-2">
                {communications === undefined ? (
                    <div className="text-center py-4 text-muted-foreground">Loading communications...</div>
                ) : communications.length === 0 ? (
                    <Card>
                        <CardContent className="py-4 text-center text-muted-foreground">
                            <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-20" />
                            <p>No communications logged yet</p>
                            <p className="text-sm mt-1">Click "Log Communication" to add your first entry</p>
                        </CardContent>
                    </Card>
                ) : (
                    communications.map((comm) => {
                        const matter = matters?.find((m) => m._id === comm.matterId);
                        return (
                            <Card key={comm._id} className="hover:bg-muted/30 transition-colors">
                                <CardContent className="p-2">
                                    <div className="flex items-start gap-2">
                                        <div className={`h-10 w-10 rounded-lg ${getTypeColor(comm.type)} flex items-center justify-center flex-shrink-0`}>
                                            {getTypeIcon(comm.type)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-medium text-sm text-foreground">{comm.subject}</h4>
                                                    <p className="text-xs text-muted-foreground mt-1">{comm.content}</p>
                                                </div>
                                                <div className="text-right flex-shrink-0">
                                                    <p className="text-xs text-muted-foreground">
                                                        {format(new Date(comm.sentDate), "MMM d, yyyy")}
                                                    </p>
                                                    <Badge variant="outline" className="text-[10px] mt-1 capitalize">
                                                        {comm.type}
                                                    </Badge>
                                                </div>
                                            </div>
                                            {matter && (
                                                <div className="flex items-center gap-1 mt-2">
                                                    <FileText className="h-3 w-3 text-muted-foreground" />
                                                    <span className="text-xs text-muted-foreground">{matter.title}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default CommunicationLog;
