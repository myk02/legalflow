import { useState, useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, CheckCircle, X, Calendar } from "lucide-react";
import { Link } from "react-router-dom";

export const StartYourDayPrompt = () => {
    const [isDismissed, setIsDismissed] = useState(false);
    const [hasViewedToday, setHasViewedToday] = useState(false);
    const tasks = useQuery(api.tasks.list);
    const appointments = useQuery(api.appointments.list);

    useEffect(() => {
        // Check if user has already seen this today
        const lastViewed = localStorage.getItem("startYourDayLastViewed");
        const today = new Date().toDateString();

        if (lastViewed === today) {
            setHasViewedToday(true);
        }
    }, []);

    const handleDismiss = () => {
        const today = new Date().toDateString();
        localStorage.setItem("startYourDayLastViewed", today);
        setIsDismissed(true);
    };

    // Don't show if dismissed or already viewed today
    if (isDismissed || hasViewedToday) {
        return null;
    }

    // Only show in the morning (before 12 PM)
    const currentHour = new Date().getHours();
    if (currentHour >= 12) {
        return null;
    }

    // Get today's tasks and appointments
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayTasks = tasks?.filter((t) => {
        if (t.status === "completed") return false;
        const dueDate = new Date(t.dueDate);
        return dueDate >= today && dueDate < tomorrow;
    }) || [];

    const todayAppointments = appointments?.filter((a) => {
        const aptDate = new Date(a.start);
        return aptDate >= today && aptDate < tomorrow;
    }) || [];

    const totalItems = todayTasks.length + todayAppointments.length;

    if (totalItems === 0) {
        return null;
    }

    return (
        <Card className="border-border shadow-sm relative overflow-hidden">
            <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 h-6 w-6 rounded-full hover:bg-primary/10"
                onClick={handleDismiss}
            >
                <X className="h-3 w-3" />
            </Button>
            <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-primary/20 flex items-center justify-center">
                        <Sparkles className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                        <CardTitle className="text-base font-semibold">Start Your Day</CardTitle>
                        <CardDescription className="text-xs">Your focus for today</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                    <div className="p-2 rounded-lg bg-background/60 border border-border/50">
                        <div className="flex items-center gap-2 mb-1">
                            <CheckCircle className="h-4 w-4 text-primary" />
                            <span className="text-xs font-medium text-muted-foreground">Tasks</span>
                        </div>
                        <p className="text-2xl font-bold text-foreground">{todayTasks.length}</p>
                    </div>
                    <div className="p-2 rounded-lg bg-background/60 border border-border/50">
                        <div className="flex items-center gap-2 mb-1">
                            <Calendar className="h-4 w-4 text-primary" />
                            <span className="text-xs font-medium text-muted-foreground">Meetings</span>
                        </div>
                        <p className="text-2xl font-bold text-foreground">{todayAppointments.length}</p>
                    </div>
                </div>

                <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                        You have <span className="font-semibold text-foreground">{totalItems} item{totalItems > 1 ? 's' : ''}</span> scheduled for today.
                    </p>
                    <div className="flex gap-2">
                        <Button size="sm" className="flex-1" asChild>
                            <Link to="/matters?tab=tasks">
                                View Tasks
                            </Link>
                        </Button>
                        <Button size="sm" variant="outline" className="flex-1" asChild>
                            <Link to="/calendar">
                                View Calendar
                            </Link>
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
