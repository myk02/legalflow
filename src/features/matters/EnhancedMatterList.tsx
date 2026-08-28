import { useMemo, useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Doc } from "@convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { LegalToolbar } from "@/components/layout/LegalToolbar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Scale,
  Calendar,
  ArrowRight,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Trash2,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Checkbox } from "@/components/ui/checkbox";
import { format, differenceInDays } from "date-fns";
import { motion, MotionConfig, type Variants } from "framer-motion";
import CreateTaskDialog from "./components/CreateTaskDialog";
import { MatterKanbanView } from "./components/MatterKanbanView";

type Matter = Doc<"matters">;

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  pending: "Pending",
  closed: "Closed",
  onhold: "On hold",
};

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.21, 0.47, 0.32, 0.98] },
  },
};

export default function EnhancedMatterList() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [sortBy, setSortBy] = useState("date");
  const [viewMode, setViewMode] = useState<"list" | "grid" | "board">("list");
  const [searchParams] = useSearchParams();
  const tab = searchParams.get("tab");
  const taskParam = searchParams.get("task");
  const clientFilter = searchParams.get("client");

  const matters = useQuery(api.matters.getAll, {});
  const tasks = useQuery(api.tasks.list, {});

  const calculateRiskScore = (matter: Matter) => {
    let risk = 0;
    if (matter.nextDeadline) {
      const days = differenceInDays(new Date(matter.nextDeadline), new Date());
      if (days < 0) risk += 40;
      else if (days <= 3) risk += 30;
      else if (days <= 7) risk += 15;
    }
    if (matter.priority === "high") risk += 20;
    const matterTasks = tasks?.filter((t) => t.matterId === matter._id) || [];
    const overdue = matterTasks.filter((t) => t.dueDate && t.dueDate < Date.now() && t.status !== "completed");
    risk += Math.min(overdue.length * 5, 20);
    return Math.min(100, risk);
  };

  const filteredMatters = useMemo(() => {
    if (!matters) return [];
    let list = matters.filter((matter) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        matter.title.toLowerCase().includes(q) ||
        matter.caseNumber?.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (clientFilter && matter.clientId !== (clientFilter as any)) return false;
      if (filterStatus !== "all" && matter.status !== filterStatus) return false;
      if (filterPriority !== "all" && matter.priority !== filterPriority) return false;
      return true;
    });

    if (sortBy === "risk") list.sort((a, b) => calculateRiskScore(b) - calculateRiskScore(a));
    else if (sortBy === "deadline")
      list.sort((a, b) => (a.nextDeadline ?? Infinity) - (b.nextDeadline ?? Infinity));
    else if (sortBy === "title") list.sort((a, b) => a.title.localeCompare(b.title));
    else list.sort((a, b) => b._creationTime - a._creationTime);

    return list;
  }, [matters, search, filterStatus, filterPriority, sortBy, tasks, calculateRiskScore, clientFilter]);

  // Tasks tab view (also entered directly via /matters?task=<id> deep link)
  if (tab === "tasks" || taskParam) {
    return <TasksView tasks={tasks} matters={matters} highlightTaskId={taskParam} />;
  }

  return (
    <LegalPageShell
      className="legal-emerald"
      title="Matters"
      description={`${filteredMatters.length} case${filteredMatters.length === 1 ? "" : "s"}`}
      icon={Scale}
      action={{ label: "+ New Matter", href: "/matters/new" }}
    >
      <MotionConfig reducedMotion="user">
        <motion.div variants={containerVariants} initial="hidden" animate="show">
          <motion.div variants={itemVariants}>
            <LegalToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search matters�">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full sm:w-[128px] h-9 border-[var(--color-border)] bg-[var(--color-surface)]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="onhold">On hold</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterPriority} onValueChange={setFilterPriority}>
                <SelectTrigger className="w-full sm:w-[128px] h-9 border-[var(--color-border)] bg-[var(--color-surface)]">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All priority</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full sm:w-[128px] h-9 border-[var(--color-border)] bg-[var(--color-surface)]">
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Newest</SelectItem>
                  <SelectItem value="deadline">Deadline</SelectItem>
                  <SelectItem value="title">Title</SelectItem>
                  <SelectItem value="risk">Risk</SelectItem>
                </SelectContent>
              </Select>
              <div className="legal-tabs-minimal">
                <button type="button" data-active={viewMode === "list"} onClick={() => setViewMode("list")}>
                  List
                </button>
                <button type="button" data-active={viewMode === "grid"} onClick={() => setViewMode("grid")}>
                  Grid
                </button>
                <button type="button" data-active={viewMode === "board"} onClick={() => setViewMode("board")}>
                  Board
                </button>
              </div>
            </LegalToolbar>
          </motion.div>

          {filteredMatters.length === 0 && viewMode !== "board" ? (
            <motion.section variants={itemVariants} className="legal-panel legal-panel--static legal-empty">
              <Scale className="h-10 w-10 mx-auto mb-2 opacity-25" style={{ color: "var(--color-accent)" }} />
              <p className="font-medium" style={{ color: "var(--color-text-primary)" }}>
                No matters yet
              </p>
              <p className="text-sm mt-1">Create a matter to start tracking a case.</p>
              <Button className="legal-btn-primary border-0 mt-4" asChild>
                <Link to="/matters/new">Create matter</Link>
              </Button>
            </motion.section>
          ) : viewMode === "board" ? (
            <motion.section variants={itemVariants}>
              <MatterKanbanView matters={filteredMatters as any} isLoading={matters === undefined} />
            </motion.section>
          ) : viewMode === "list" ? (
            <motion.section variants={itemVariants} className="legal-panel legal-panel--static legal-list-panel">
              <ul className="legal-list">
                {filteredMatters.map((matter) => (
                  <li key={matter._id}>
                    <MatterRow matter={matter} urgent={calculateRiskScore(matter) >= 30} />
                  </li>
                ))}
              </ul>
            </motion.section>
          ) : (
            <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredMatters.map((matter) => (
                <MatterTile key={matter._id} matter={matter} urgent={calculateRiskScore(matter) >= 30} />
              ))}
            </motion.div>
          )}
        </motion.div>
      </MotionConfig>
    </LegalPageShell>
  );
}

function TaskRow({
  task,
  matterTitle,
  matterId,
  onToggleComplete,
  onDelete,
  highlighted,
}: {
  task: { _id: string; title: string; dueDate?: number; priority: string; status: string };
  matterTitle: string;
  matterId?: string;
  onToggleComplete: (taskId: string, currentStatus: string) => void;
  onDelete?: (taskId: string) => void;
  highlighted?: boolean;
}) {
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (highlighted && ref.current) {
      ref.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlighted]);

  return (
    <li
      ref={ref}
      className={`flex items-start gap-2 p-2 rounded-lg hover:bg-muted/50 ${
        highlighted ? "ring-2 ring-[var(--color-accent)] bg-muted/60" : ""
      }`}
    >
      <Checkbox
        checked={task.status === "completed"}
        onCheckedChange={() => onToggleComplete(task._id, task.status)}
        className="mt-0.5"
        aria-label={`Mark "${task.title}" complete`}
      />
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${task.status === "completed" ? "line-through text-muted-foreground" : ""}`}>
          {task.title}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {matterId ? (
            <Link to={`/matters/${matterId}`} className="hover:underline">
              {matterTitle}
            </Link>
          ) : (
            matterTitle
          )}
          {task.dueDate ? ` · Due ${format(new Date(task.dueDate), "MMM d, yyyy")}` : ""}
        </p>
      </div>
      <Badge
        variant={task.priority === "high" ? "destructive" : "outline"}
        className="text-[10px] px-1.5 h-4 shrink-0 capitalize"
      >
        {task.priority}
      </Badge>
      {onDelete && (
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive shrink-0"
          onClick={() => {
            if (window.confirm(`Delete task "${task.title}"?`)) onDelete(task._id);
          }}
          aria-label={`Delete "${task.title}"`}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      )}
    </li>
  );
}

function TasksView({ tasks, matters, highlightTaskId }: { tasks: any; matters: any; highlightTaskId?: string | null }) {
  const updateTask = useMutation(api.tasks.update);
  const deleteTask = useMutation(api.tasks.remove);
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const now = Date.now();
  const overdue = tasks?.filter((t: any) => t.dueDate && t.dueDate < now && t.status !== "completed") || [];
  const upcoming = tasks?.filter((t: any) => t.dueDate && t.dueDate >= now && t.dueDate < now + 7 * 86400000 && t.status !== "completed") || [];
  const completed = tasks?.filter((t: any) => t.status === "completed")?.slice(0, 5) || [];

  const getMatterTitle = (matterId: any) => {
    const m = matters?.find((m: any) => m._id === matterId);
    return m?.title || "Unknown matter";
  };

  const handleToggleComplete = async (taskId: string, currentStatus: string) => {
    try {
      await updateTask({
        id: taskId as any,
        status: currentStatus === "completed" ? "pending" : "completed",
        completedDate: currentStatus === "completed" ? undefined : Date.now(),
      });
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  };

  const handleDelete = async (taskId: string) => {
    try {
      await deleteTask({ id: taskId as any });
      toast({ title: "Task deleted" });
    } catch (error) {
      console.error("Failed to delete task:", error);
      toast({ title: "Failed to delete task", variant: "destructive" });
    }
  };

  return (
    <LegalPageShell
      className="legal-emerald"
      title="Tasks"
      description={`${overdue.length} overdue � ${upcoming.length} upcoming`}
      icon={CheckCircle2}
      headerActions={
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          + New Task
        </Button>
      }
    >
      <CreateTaskDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        matters={matters ?? []}
      />
      {overdue.length > 0 && (
        <section className="legal-panel legal-panel--static p-2">
          <h3 className="text-sm font-semibold flex items-center gap-2 mb-3 text-red-600 dark:text-red-400">
            <AlertTriangle className="h-4 w-4" />
            Overdue ({overdue.length})
          </h3>
          <ul className="space-y-2">
            {overdue.map((task: any) => (
              <TaskRow
                key={task._id}
                task={task}
                matterTitle={getMatterTitle(task.matterId)}
                matterId={task.matterId}
                onToggleComplete={handleToggleComplete}
                onDelete={handleDelete}
                highlighted={highlightTaskId === task._id}
              />
            ))}
          </ul>
        </section>
      )}

      {upcoming.length > 0 && (
        <section className="legal-panel legal-panel--static p-2">
          <h3 className="text-sm font-semibold flex items-center gap-2 mb-3 text-amber-600 dark:text-amber-400">
            <Clock className="h-4 w-4" />
            Due this week ({upcoming.length})
          </h3>
          <ul className="space-y-2">
            {upcoming.map((task: any) => (
              <TaskRow
                key={task._id}
                task={task}
                matterTitle={getMatterTitle(task.matterId)}
                matterId={task.matterId}
                onToggleComplete={handleToggleComplete}
                onDelete={handleDelete}
                highlighted={highlightTaskId === task._id}
              />
            ))}
          </ul>
        </section>
      )}

      {overdue.length === 0 && upcoming.length === 0 && (
        <section className="legal-panel legal-panel--static legal-empty">
          <CheckCircle2 className="h-10 w-10 mx-auto mb-2 opacity-25" style={{ color: "var(--color-accent)" }} />
          <p className="font-medium" style={{ color: "var(--color-text-primary)" }}>
            No pending tasks
          </p>
          <p className="text-sm mt-1">All tasks are completed or none have been created yet.</p>
        </section>
      )}
    </LegalPageShell>
  );
}

function MatterRow({ matter, urgent }: { matter: Matter; urgent: boolean }) {
  const status = STATUS_LABEL[matter.status] ?? matter.status;
  return (
    <Link
      to={`/matters/${matter._id}`}
      className={`legal-list-row group mx-row--${matter.status}`}
    >
      <span className="legal-page-icon shrink-0 !w-9 !h-9">
        <Activity className="h-4 w-4" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="legal-list-row-title block">{matter.title}</span>
        <span className="legal-list-row-meta block mt-0.5">
          {status}
          {matter.caseNumber ? ` � #${matter.caseNumber}` : ""}
          {matter.nextDeadline ? ` � Due ${format(new Date(matter.nextDeadline), "MMM d")}` : ""}
        </span>
      </span>
      <span className="flex items-center gap-2 shrink-0">
        {urgent && <span className="legal-badge legal-badge--overdue">Attention</span>}
        <span className={`mx-priority mx-priority--${matter.priority}`}>
          {matter.priority}
        </span>
        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" style={{ color: "var(--color-accent)" }} />
      </span>
    </Link>
  );
}

function MatterTile({ matter, urgent }: { matter: Matter; urgent: boolean }) {
  const status = STATUS_LABEL[matter.status] ?? matter.status;
  return (
    <Link to={`/matters/${matter._id}`} className="block h-full focus-visible:outline-none">
      <article className={`mx-tile mx-tile--${matter.status} h-full`}>
        <div className="flex items-start justify-between gap-2.5">
          <p className="mx-tile-title">{matter.title}</p>
          <span className={`mx-priority mx-priority--${matter.priority} shrink-0`}>
            {matter.priority}
          </span>
        </div>
        <p className="mx-tile-meta">{status}</p>
        {matter.nextDeadline && (
          <p className="mx-tile-deadline">
            <Calendar className="h-3 w-3" />
            {format(new Date(matter.nextDeadline), "MMM d, yyyy")}
          </p>
        )}
        {urgent && (
          <span className="legal-badge legal-badge--overdue mt-3 inline-flex">Needs attention</span>
        )}
      </article>
    </Link>
  );
}

