import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Timer, Play, Square, Pause, RotateCcw } from "lucide-react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useUser } from "@clerk/clerk-react";
import { toast } from "@/components/ui/sonner";

interface GlobalTimerProps {
  compact?: boolean;
}

interface TimerState {
  isRunning: boolean;
  isPaused: boolean;
  seconds: number;
  matterId: string;
  description: string;
  startTime: number | null;
  billable: boolean;
}

const TIMER_STORAGE_KEY = "globalTimer";

const GlobalTimer = ({ compact = false }: GlobalTimerProps) => {
  const { user } = useUser();
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [selectedMatter, setSelectedMatter] = useState<string>("");
  const [description, setDescription] = useState("");
  const [billable, setBillable] = useState(true);
  const [open, setOpen] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const matters = useQuery(api.matters.getAll) || [];
  const activeMatters = matters.filter((m) => m.status !== "closed");
  const createTimeEntry = useMutation(api.timeEntries.create);

  // Load timer state from localStorage on mount
  useEffect(() => {
    const savedState = localStorage.getItem(TIMER_STORAGE_KEY);
    if (savedState) {
      try {
        const state: TimerState = JSON.parse(savedState);
        setIsRunning(state.isRunning && !state.isPaused);
        setIsPaused(state.isPaused);
        setSelectedMatter(state.matterId);
        setDescription(state.description);
        setBillable(state.billable);
        
        // Calculate elapsed time if timer was running (and not paused)
        if (state.isRunning && !state.isPaused && state.startTime) {
          const elapsed = Math.floor((Date.now() - state.startTime) / 1000);
          setSeconds(state.seconds + elapsed);
        } else {
          setSeconds(state.seconds);
        }
      } catch (error) {
        console.error("Failed to restore timer state:", error);
      }
    }
  }, []);

  // Save timer state to localStorage
  const saveTimerState = (state: Partial<TimerState>) => {
    const currentState: TimerState = {
      isRunning,
      isPaused,
      seconds,
      matterId: selectedMatter,
      description,
      startTime: Date.now(),
      billable,
      ...state,
    };
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(currentState));
  };

  // Timer effect
  useEffect(() => {
    if (isRunning && !isPaused) {
      intervalRef.current = setInterval(() => {
        setSeconds((s) => {
          const newSeconds = s + 1;
          // Auto-save every 30 seconds
          if (newSeconds % 30 === 0) {
            saveTimerState({ seconds: newSeconds, isRunning: true, isPaused: false });
          }
          return newSeconds;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, isPaused]);

  // Browser notification when timer is running
  useEffect(() => {
    if (isRunning && !isPaused && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission();
      }
    }
  }, [isRunning, isPaused]);

  const formatTime = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${minutes}:${secs.toString().padStart(2, "0")}`;
  };

  const handleStart = () => {
    if (!selectedMatter) {
      toast.error("Please select a matter first");
      return;
    }
    setIsRunning(true);
    setIsPaused(false);
    saveTimerState({ isRunning: true, isPaused: false, matterId: selectedMatter });
    toast.success("Timer started");
  };

  const handlePause = () => {
    setIsPaused(true);
    setIsRunning(false);
    saveTimerState({ isRunning: true, isPaused: true });
    toast.info("Timer paused");
  };

  const handleResume = () => {
    setIsPaused(false);
    setIsRunning(true);
    saveTimerState({ isRunning: true, isPaused: false });
    toast.success("Timer resumed");
  };

  const handleStop = async () => {
    if (seconds < 60) {
      toast.error("Minimum time entry is 1 minute");
      handleReset();
      return;
    }

    if (!selectedMatter || !user?.id) {
      toast.error("Please select a matter");
      return;
    }

    setIsRunning(false);
    setIsPaused(false);

    const matter = activeMatters.find((m) => m._id === selectedMatter);
    const duration = Math.round(seconds / 60); // Convert to minutes
    const hours = (duration / 60).toFixed(2);

    try {
      await createTimeEntry({
        matterId: selectedMatter as any,
        attorneyId: user.id,
        date: Date.now(),
        duration,
        description: description || "Time entry",
        billableRate: billable ? (matter?.billingRate || 0) : 0,
        billed: false,
      });

      toast.success(`Logged ${hours}h (${duration} minutes) to ${matter?.title}`);
      handleReset();
      setOpen(false);
    } catch (error) {
      console.error("Error saving time entry:", error);
      toast.error("Failed to save time entry");
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsPaused(false);
    setSeconds(0);
    setDescription("");
    localStorage.removeItem(TIMER_STORAGE_KEY);
  };

  const switchMatter = (newMatterId: string) => {
    if (isRunning) {
      toast.warning("Timer is running. Stop the timer before switching matters.");
      return;
    }
    setSelectedMatter(newMatterId);
    saveTimerState({ matterId: newMatterId });
  };

  const triggerButton = compact ? (
    <Button
      variant={isRunning ? "default" : "ghost"}
      size="sm"
      className={`h-8 gap-1.5 ${isRunning ? "bg-green-600 hover:bg-green-700" : ""}`}
      onClick={() => setOpen(true)}
      aria-label="Track time"
    >
      <Timer className="h-3.5 w-3.5" />
      {isRunning && <span className="font-mono text-xs">{formatTime(seconds)}</span>}
    </Button>
  ) : (
    <Button
      variant={isRunning ? "default" : "outline"}
      size="sm"
      className={`h-8 gap-2 ${isRunning ? "bg-green-600 hover:bg-green-700" : ""}`}
      onClick={() => setOpen(true)}
    >
      <Timer className="h-4 w-4" />
      {isRunning ? (
        <span className="font-mono">{formatTime(seconds)}</span>
      ) : (
        <span>Track Time</span>
      )}
    </Button>
  );

  return (
    <>
      {triggerButton}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md gap-0 p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6 pb-0">
            <DialogTitle className="flex items-center gap-2 text-base">
              <Timer className="h-4 w-4" />
              Track Time
            </DialogTitle>
          </DialogHeader>
          <div className="px-6 pb-6 pt-4 overflow-y-auto max-h-[min(70dvh,calc(100vh-8rem))]">
            <TimerContent
              isRunning={isRunning}
              isPaused={isPaused}
              seconds={seconds}
              selectedMatter={selectedMatter}
              setSelectedMatter={switchMatter}
              description={description}
              setDescription={setDescription}
              billable={billable}
              setBillable={setBillable}
              activeMatters={activeMatters}
              formatTime={formatTime}
              handleStart={handleStart}
              handlePause={handlePause}
              handleResume={handleResume}
              handleStop={handleStop}
              handleReset={handleReset}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

interface TimerContentProps {
  isRunning: boolean;
  isPaused: boolean;
  seconds: number;
  selectedMatter: string;
  setSelectedMatter: (value: string) => void;
  description: string;
  setDescription: (value: string) => void;
  billable: boolean;
  setBillable: (value: boolean) => void;
  activeMatters: any[];
  formatTime: (seconds: number) => string;
  handleStart: () => void;
  handlePause: () => void;
  handleResume: () => void;
  handleStop: () => void;
  handleReset: () => void;
}

const TimerContent = ({
  isRunning,
  isPaused,
  seconds,
  selectedMatter,
  setSelectedMatter,
  description,
  setDescription,
  billable,
  setBillable,
  activeMatters,
  formatTime,
  handleStart,
  handlePause,
  handleResume,
  handleStop,
  handleReset,
}: TimerContentProps) => {
  const selectedMatterData = activeMatters.find((m) => m._id === selectedMatter);
  
  return (
    <div className="space-y-2">
      {/* Timer Display */}
      <div className="text-center py-4 bg-secondary/50 rounded-lg border border-border">
        <div className="text-3xl font-mono font-medium">
          {formatTime(seconds)}
        </div>
        <div className="text-xs text-muted-foreground mt-1">
          {isRunning ? (
            <span className="flex items-center justify-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              Running...
            </span>
          ) : isPaused ? (
            <span className="flex items-center justify-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-yellow-500" />
              Paused
            </span>
          ) : (
            "Ready to start"
          )}
        </div>
        {selectedMatterData && (isRunning || isPaused) && (
          <div className="text-xs text-muted-foreground mt-2 px-4 truncate">
            {selectedMatterData.title}
          </div>
        )}
      </div>

      {/* Matter Selection */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-muted-foreground">
          Matter
        </label>
        <Select 
          value={selectedMatter} 
          onValueChange={setSelectedMatter}
          disabled={isRunning}
        >
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Select a matter" />
          </SelectTrigger>
          <SelectContent className="z-[200]">
            {activeMatters.map((matter) => (
              <SelectItem key={matter._id} value={matter._id}>
                {matter.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-muted-foreground">
          Description
        </label>
        <Input
          placeholder="What are you working on?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="h-9"
          disabled={isRunning && !isPaused}
        />
      </div>

      {/* Billable Toggle */}
      <div className="flex items-center justify-between py-2 px-3 bg-muted/50 rounded-lg">
        <Label htmlFor="billable" className="text-xs font-medium cursor-pointer">
          Billable Time
        </Label>
        <Switch
          id="billable"
          checked={billable}
          onCheckedChange={setBillable}
        />
      </div>

      {/* Controls */}
      <div className="flex gap-2">
        {!isRunning && !isPaused ? (
          <Button
            onClick={handleStart}
            className="flex-1 bg-green-600 hover:bg-green-700"
            size="sm"
          >
            <Play className="h-4 w-4 mr-1.5" />
            Start
          </Button>
        ) : isPaused ? (
          <>
            <Button
              onClick={handleResume}
              className="flex-1 bg-green-600 hover:bg-green-700"
              size="sm"
            >
              <Play className="h-4 w-4 mr-1.5" />
              Resume
            </Button>
            <Button
              onClick={handleStop}
              variant="destructive"
              className="flex-1"
              size="sm"
            >
              <Square className="h-4 w-4 mr-1.5" />
              Stop & Save
            </Button>
          </>
        ) : (
          <>
            <Button
              onClick={handlePause}
              variant="outline"
              className="flex-1"
              size="sm"
            >
              <Pause className="h-4 w-4 mr-1.5" />
              Pause
            </Button>
            <Button
              onClick={handleStop}
              variant="destructive"
              className="flex-1"
              size="sm"
            >
              <Square className="h-4 w-4 mr-1.5" />
              Stop & Save
            </Button>
          </>
        )}
      </div>
      
      {(seconds > 0 && !isRunning && !isPaused) && (
        <Button variant="ghost" size="sm" onClick={handleReset} className="w-full">
          <RotateCcw className="h-3 w-3 mr-1.5" />
          Reset Timer
        </Button>
      )}

      {/* Keyboard Shortcut Hint */}
      <div className="text-[10px] text-center text-muted-foreground">
        Press <kbd className="px-1 py-0.5 bg-muted rounded border text-[10px]">T</kbd> to toggle timer
      </div>
    </div>
  );
};

export default GlobalTimer;
