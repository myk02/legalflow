import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Calendar, Clock, MapPin, FileText, CheckSquare, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { format, addDays, startOfDay, endOfDay } from "date-fns";

export const TomorrowPreparationPanel = () => {
    const appointments = useQuery(api.appointments.list);
    const tasks = useQuery(api.tasks.list);
    const matters = useQuery(api.matters.getAll);
    const documents = useQuery(api.documents.list);

    // Get tomorrow's date range
    const tomorrow = addDays(new Date(), 1);
    const tomorrowStart = startOfDay(tomorrow);
    const tomorrowEnd = endOfDay(tomorrow);

    // Filter tomorrow's appointments
    const tomorrowAppointments = appointments?.filter((apt) => {
        const aptDate = new Date(apt.start);
        return aptDate >= tomorrowStart && aptDate <= tomorrowEnd;
    }).sort((a, b) => a.start - b.start) || [];

    // Filter tomorrow's tasks
    const tomorrowTasks = tasks?.filter((task) => {
        if (task.status === "completed") return false;
        const dueDate = new Date(task.dueDate);
        return dueDate >= tomorrowStart && dueDate <= tomorrowEnd;
    }) || [];

    // Get matters for tomorrow's appointments
    const relevantMatterIds = new Set(
        tomorrowAppointments
            .filter((apt) => apt.matterId)
            .map((apt) => apt.matterId)
    );

    const relevantMatters = matters?.filter((m) => relevantMatterIds.has(m._id)) || [];

    // Get documents for relevant matters
    const relevantDocuments = documents?.filter((doc) =>
        doc.matterId && relevantMatterIds.has(doc.matterId)
    ) || [];

    const totalItems = tomorrowAppointments.length + tomorrowTasks.length;

    if (totalItems === 0) {
        return (
            <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Calendar className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                            <CardTitle className="text-base font-semibold">Tomorrow's Preparation</CardTitle>
                            <CardDescription className="text-xs">{format(tomorrow, "EEEE, MMM d")}</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-4 text-muted-foreground">
                        <Calendar className="h-10 w-10 mx-auto mb-2 opacity-20" />
                        <p className="text-sm">No appointments or tasks tomorrow</p>
                        <p className="text-xs mt-1">Enjoy your free day!</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="border-border/50 shadow-sm">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Calendar className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                            <CardTitle className="text-base font-semibold">Tomorrow's Preparation</CardTitle>
                            <CardDescription className="text-xs">{format(tomorrow, "EEEE, MMM d")}</CardDescription>
                        </div>
                    </div>
                    <Badge variant="secondary" className="gap-1">
                        {totalItems} item{totalItems > 1 ? 's' : ''}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-2">
                {/* Appointments */}
                {tomorrowAppointments.length > 0 && (
                    <div className="space-y-2">
                        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                            <Clock className="h-3 w-3" />
                            Appointments ({tomorrowAppointments.length})
                        </h4>
                        <div className="space-y-2">
                            {tomorrowAppointments.map((apt) => (
                                <div
                                    key={apt._id}
                                    className="p-2 rounded-lg border border-border/50 bg-card hover:bg-muted/30 transition-colors"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex-1 min-w-0">
                                            <h5 className="font-medium text-sm text-foreground truncate">{apt.title}</h5>
                                            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                                                <span className="font-medium">
                                                    {format(new Date(apt.start), "h:mm a")} - {format(new Date(apt.end), "h:mm a")}
                                                </span>
                                                {apt.location && (
                                                    <>
                                                        <span>·</span>
                                                        <span className="flex items-center gap-1">
                                                            <MapPin className="h-3 w-3" />
                                                            {apt.location}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                            {apt.type && (
                                                <Badge variant="outline" className="text-[10px] px-1.5 h-4 mt-1">
                                                    {apt.type.replace(/_/g, ' ')}
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Tasks */}
                {tomorrowTasks.length > 0 && (
                    <div className="space-y-2">
                        <Separator />
                        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                            <CheckSquare className="h-3 w-3" />
                            Tasks Due ({tomorrowTasks.length})
                        </h4>
                        <div className="space-y-2">
                            {tomorrowTasks.map((task) => (
                                <div
                                    key={task._id}
                                    className="p-2 rounded-lg border border-border/50 bg-card hover:bg-muted/30 transition-colors"
                                >
                                    <div className="flex items-start gap-2">
                                        <div className="h-4 w-4 rounded border-2 border-muted-foreground/30 mt-0.5" />
                                        <div className="flex-1 min-w-0">
                                            <h5 className="font-medium text-sm text-foreground">{task.title}</h5>
                                            {task.description && (
                                                <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{task.description}</p>
                                            )}
                                            <Badge
                                                variant={task.priority === "high" ? "destructive" : "secondary"}
                                                className="text-[10px] px-1.5 h-4 mt-1"
                                            >
                                                {task.priority}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Required Documents */}
                {relevantDocuments.length > 0 && (
                    <div className="space-y-2">
                        <Separator />
                        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                            <FileText className="h-3 w-3" />
                            Required Documents ({relevantDocuments.length})
                        </h4>
                        <div className="space-y-1">
                            {relevantDocuments.slice(0, 5).map((doc) => (
                                <div key={doc._id} className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <FileText className="h-3 w-3" />
                                    <span className="truncate">{doc.fileName}</span>
                                </div>
                            ))}
                            {relevantDocuments.length > 5 && (
                                <p className="text-xs text-muted-foreground">+{relevantDocuments.length - 5} more documents</p>
                            )}
                        </div>
                    </div>
                )}

                {/* Quick Actions */}
                <div className="pt-2">
                    <Button variant="ghost" size="sm" className="w-full text-xs text-muted-foreground hover:text-primary h-8" asChild>
                        <Link to="/calendar">
                            View Full Calendar <ArrowRight className="ml-2 h-3 w-3" />
                        </Link>
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};

export default TomorrowPreparationPanel;
