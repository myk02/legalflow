import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";

export const OverdueTasksAlert = () => {
    const tasks = useQuery(api.tasks.list);

    const overdueTasks = tasks?.filter((task) => {
        if (task.status === "completed") return false;
        return new Date(task.dueDate) < new Date();
    }).sort((a, b) => a.dueDate - b.dueDate) || [];

    if (overdueTasks.length === 0) {
        return null;
    }

    const criticalCount = overdueTasks.filter((t) => t.priority === "high").length;

    return (
        <Alert variant="destructive" className="border-amber-500 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/20">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-500" />
            <AlertTitle className="text-amber-900 dark:text-amber-100 font-semibold">
                {overdueTasks.length} Overdue Task{overdueTasks.length > 1 ? 's' : ''}
                {criticalCount > 0 && (
                    <Badge variant="destructive" className="ml-2 text-[10px] px-1.5 h-4">
                        {criticalCount} Critical
                    </Badge>
                )}
            </AlertTitle>
            <AlertDescription className="text-amber-800 dark:text-amber-200">
                <div className="mt-2 space-y-2">
                    {overdueTasks.slice(0, 3).map((task) => (
                        <div key={task._id} className="flex items-center justify-between gap-2 text-sm">
                            <div className="flex-1 min-w-0">
                                <span className="font-medium truncate block">{task.title}</span>
                                <span className="text-xs text-amber-700 dark:text-amber-300">
                                    Due {format(new Date(task.dueDate), "MMM d, yyyy")}
                                </span>
                            </div>
                            {task.priority === "high" && (
                                <Badge variant="destructive" className="text-[10px] px-1.5 h-4 flex-shrink-0">
                                    High
                                </Badge>
                            )}
                        </div>
                    ))}
                    {overdueTasks.length > 3 && (
                        <p className="text-xs text-amber-700 dark:text-amber-300">
                            +{overdueTasks.length - 3} more overdue task{overdueTasks.length - 3 > 1 ? 's' : ''}
                        </p>
                    )}
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full mt-3 border-amber-600 dark:border-amber-500 text-amber-900 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/30"
                        asChild
                    >
                        <Link to="/matters?tab=tasks">
                            View All Tasks <ArrowRight className="ml-2 h-3 w-3" />
                        </Link>
                    </Button>
                </div>
            </AlertDescription>
        </Alert>
    );
};
