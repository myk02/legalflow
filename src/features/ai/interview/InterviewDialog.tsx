import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogFooter,
} from "@/components/ui/dialog";
import { 
  Button, 
} from "@/components/ui/button";
import { 
  Input, 
} from "@/components/ui/input";
import { 
  Label, 
} from "@/components/ui/label";
import { 
  Textarea, 
} from "@/components/ui/textarea";
import { 
  Select, 
  SelectTrigger, 
  SelectValue, 
  SelectContent, 
  SelectItem,
} from "@/components/ui/select";
import { 
  Switch,
} from "@/components/ui/switch";
import { 
  Progress,
} from "@/components/ui/progress";
import { 
  Separator,
} from "@/components/ui/separator";
import { 
  Sparkles, 
  Loader2, 
  CheckCircle2, 
  AlertTriangle, 
  MessageSquare,
  ArrowRight,
  ArrowLeft
} from "lucide-react";
import { useActivityLogger } from "@/hooks/useActivityLogger";

interface InterviewQuestion {
  id: string;
  key: string;
  label: string;
  type: "text" | "textarea" | "date" | "select" | "multiselect" | "boolean" | "number";
  required?: boolean;
  placeholder?: string;
  helpText?: string;
  options?: string[];
  defaultValue?: string | string[] | number;
}

interface InterviewSession {
  _id: string;
  userId: string;
  templateId: string;
  sessionId: string;
  baseQuestions: InterviewQuestion[];
  allQuestions: InterviewQuestion[];
  questionGroups: {
    id: string;
    title?: string;
    questions: InterviewQuestion[];
  }[];
  currentGroupIndex: number;
  currentQuestionIndexInGroup: number;
  answers: Record<string, any>;
  status: "active" | "completed" | "cancelled";
  startedAt: number;
  completedAt?: number;
}

const InterviewDialog = ({
  templateSlug,
  onComplete,
  open,
  onOpenChange,
}: {
  templateSlug: string;
  onComplete: (data: { template_slug: string; collected_fields: Record<string, string> }) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const { logAction } = useActivityLogger("InterviewDialog");
  const [sessionId, setSessionId] = useState<Id<"interviewSessions"> | null>(null);
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState<string | string[] | number | boolean>("");

  const createSessionMutation = useMutation(api.aiInterview.session.createSession);
  const updateAnswersMutation = useMutation(api.aiInterview.session.updateAnswers);
  const completeSessionMutation = useMutation(api.aiInterview.session.completeSession);
  const cancelSessionMutation = useMutation(api.aiInterview.session.cancelSession);
  const sessionData = useQuery(
    api.aiInterview.session.getSession,
    sessionId ? { sessionId: sessionId as Id<"interviewSessions"> } : "skip"
  );

  useEffect(() => {
    if (sessionData) {
      setSession(sessionData as InterviewSession);
    }
  }, [sessionData]);

  useEffect(() => {
    if (!templateSlug) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setValidationError(null);

    (async () => {
      try {
        const id = await createSessionMutation({ templateSlug });
        if (cancelled) return;
        setSessionId(id);
        logAction("interview_session_created", { templateSlug });
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to start interview");
        console.error("Interview session creation error:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [templateSlug]);

   // Handle answer submission
   const handleAnswerSubmit = useCallback(async (answer: string | string[] | number | boolean) => {
     if (!sessionId || !session) return;
     
     const currentGroup = session.questionGroups[session.currentGroupIndex];
     if (!currentGroup) return;
     
     const currentQuestion = currentGroup.questions[session.currentQuestionIndexInGroup];
     if (!currentQuestion) return;
     
     // Validate the answer
     setValidating(true);
     setValidationError(null);
     
     try {
       // Simple validation
       if (currentQuestion.required && (answer === "" || answer === null || answer === undefined)) {
         setValidationError(`${currentQuestion.label} is required`);
         setValidating(false);
         return;
       }
       
       // Additional validation based on type could go here
       
       // If validation passes, submit the answer
       await updateAnswersMutation({
         sessionId,
         answers: { ...session.answers, [currentQuestion.key]: answer },
         currentGroupIndex: session.currentGroupIndex,
         currentQuestionIndexInGroup: session.currentQuestionIndexInGroup
       });
       
       // Clear validation error on successful submission
       setValidationError(null);
       
     } catch (err) {
       setValidationError(err instanceof Error ? err.message : "Invalid answer");
       console.error("Validation error:", err);
     } finally {
       setValidating(false);
     }
   }, [sessionId, session, updateAnswersMutation]);

  // Handle skipping a question (for optional fields)
  const handleSkipQuestion = useCallback(async () => {
    if (!sessionId || !session) return;
    
    const currentGroup = session.questionGroups[session.currentGroupIndex];
    if (!currentGroup) return;
    
    const currentQuestion = currentGroup.questions[session.currentQuestionIndexInGroup];
    if (!currentQuestion) return;
    
    // Skip by providing empty answer (will be caught by validation if required)
    await handleAnswerSubmit("");
  }, [sessionId, session, handleAnswerSubmit]);

   // Handle going back to previous question
   const handleGoBack = useCallback(async () => {
     if (!sessionId || !session) return;
     
     setValidationError(null);
     
     if (session.currentQuestionIndexInGroup > 0) {
       // Move to previous question in same group
       await updateAnswersMutation({
         sessionId,
         answers: session.answers, // Preserve existing answers
         currentGroupIndex: session.currentGroupIndex,
         currentQuestionIndexInGroup: session.currentQuestionIndexInGroup - 1
       });
     } else if (session.currentGroupIndex > 0) {
       // Move to last question of previous group
       const prevGroupIndex = session.currentGroupIndex - 1;
       const prevGroup = session.questionGroups[prevGroupIndex];
       if (prevGroup) {
         await updateAnswersMutation({
           sessionId,
           answers: session.answers, // Preserve existing answers
           currentGroupIndex: prevGroupIndex,
           currentQuestionIndexInGroup: prevGroup.questions.length - 1
         });
       }
     }
   }, [sessionId, session, updateAnswersMutation]);

  // Handle completing the interview
  const handleCompleteInterview = useCallback(async () => {
    if (!sessionId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const result = await completeSessionMutation({ sessionId });
      logAction("interview_completed", { templateSlug });
      onComplete(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete interview");
      console.error("Interview completion error:", err);
    } finally {
      setLoading(false);
    }
  }, [sessionId, templateSlug, completeSessionMutation, logAction, onComplete]);

  // Handle cancelling the interview
  const handleCancelInterview = useCallback(async () => {
    if (!sessionId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      await cancelSessionMutation({ sessionId });
      logAction("interview_cancelled", { templateSlug });
      // Optionally notify parent component
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel interview");
      console.error("Interview cancellation error:", err);
    } finally {
      setLoading(false);
    }
  }, [sessionId, templateSlug, cancelSessionMutation, logAction]);

  // Get current question
  const currentQuestion = session?.questionGroups[session?.currentGroupIndex || 0]?.questions[session?.currentQuestionIndexInGroup || 0];
  const isLastQuestion = session
    ? session.currentGroupIndex >= session.questionGroups.length - 1 &&
      session.currentQuestionIndexInGroup >= (session.questionGroups[session.currentGroupIndex] || { questions: [] }).questions.length - 1
    : false;
  const isFirstQuestion = session
    ? session.currentGroupIndex === 0 && session.currentQuestionIndexInGroup === 0
    : true;

  // Reset the local answer buffer when the question changes
  useEffect(() => {
    if (!currentQuestion) {
      setCurrentAnswer("");
      return;
    }
    const existing = session?.answers?.[currentQuestion.key];
    if (existing === undefined || existing === null) {
      setCurrentAnswer(currentQuestion.type === "multiselect" ? [] : currentQuestion.defaultValue ?? "");
    } else {
      setCurrentAnswer(existing as string | string[] | number | boolean);
    }
  }, [currentQuestion?.key, session?.currentGroupIndex, session?.currentQuestionIndexInGroup]);
  
   // Calculate progress
   const totalQuestions = session?.questionGroups.reduce((sum, group) => sum + group.questions.length, 0) || 0;
   const completedQuestions = session 
     ? session.questionGroups.slice(0, session.currentGroupIndex).reduce((sum, group) => sum + group.questions.length, 0) + session.currentQuestionIndexInGroup
     : 0;
   const progressPercentage = totalQuestions > 0 ? Math.min(Math.round((completedQuestions / totalQuestions) * 100), 100) : 0;

  // Render question based on type
  const renderQuestion = () => {
    if (!currentQuestion) return null;

    const { type, label, placeholder, helpText, options, required } = currentQuestion;

    switch (type) {
      case "text":
        return (
          <div className="space-y-2">
            <Label>{label}{required && <span className="text-red-500">*</span>}</Label>
            <Input
              value={typeof currentAnswer === "string" ? currentAnswer : ""}
              placeholder={placeholder || `Enter ${label.toLowerCase()}`}
              onChange={(e) => setCurrentAnswer(e.target.value)}
              className="mt-1 block w-full"
              disabled={validating}
            />
            {helpText && <p className="text-sm text-muted-foreground mt-1">{helpText}</p>}
            {validationError && <p className="text-sm text-destructive mt-1">{validationError}</p>}
          </div>
        );

      case "textarea":
        return (
          <div className="space-y-2">
            <Label>{label}{required && <span className="text-red-500">*</span>}</Label>
            <Textarea
              value={typeof currentAnswer === "string" ? currentAnswer : ""}
              placeholder={placeholder || `Enter ${label.toLowerCase()}`}
              onChange={(e) => setCurrentAnswer(e.target.value)}
              className="mt-1 block w-full"
              rows={4}
              disabled={validating}
            />
            {helpText && <p className="text-sm text-muted-foreground mt-1">{helpText}</p>}
            {validationError && <p className="text-sm text-destructive mt-1">{validationError}</p>}
          </div>
        );

      case "date":
        return (
          <div className="space-y-2">
            <Label>{label}{required && <span className="text-red-500">*</span>}</Label>
            <Input
              type="date"
              value={typeof currentAnswer === "string" ? currentAnswer : ""}
              placeholder={placeholder || `Select ${label.toLowerCase()}`}
              onChange={(e) => setCurrentAnswer(e.target.value)}
              className="mt-1 block w-full"
              disabled={validating}
            />
            {helpText && <p className="text-sm text-muted-foreground mt-1">{helpText}</p>}
            {validationError && <p className="text-sm text-destructive mt-1">{validationError}</p>}
          </div>
        );

      case "select":
        return (
          <div className="space-y-2">
            <Label>{label}{required && <span className="text-red-500">*</span>}</Label>
            <Select
              value={typeof currentAnswer === "string" ? currentAnswer : ""}
              onValueChange={(value) => setCurrentAnswer(value || "")}
              disabled={validating}
            >
              <SelectTrigger>
                <SelectValue placeholder={placeholder || "Select an option"} />
              </SelectTrigger>
              <SelectContent>
                {options?.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                )) || []}
              </SelectContent>
            </Select>
            {helpText && <p className="text-sm text-muted-foreground mt-1">{helpText}</p>}
            {validationError && <p className="text-sm text-destructive mt-1">{validationError}</p>}
          </div>
        );

       case "boolean":
         return (
           <div className="space-y-2">
             <Label>{label}</Label>
             <div className="flex items-center gap-2">
               <Switch
                 checked={Boolean(currentAnswer)}
                 onCheckedChange={(checked) => setCurrentAnswer(checked)}
               />
               <span>{currentAnswer ? "Yes" : "No"}</span>
             </div>
             {helpText && <p className="text-sm text-muted-foreground mt-1">{helpText}</p>}
             {validationError && <p className="text-sm text-destructive mt-1">{validationError}</p>}
           </div>
         );

      case "number":
        return (
          <div className="space-y-2">
            <Label>{label}{required && <span className="text-red-500">*</span>}</Label>
            <Input
              type="number"
              value={typeof currentAnswer === "number" ? String(currentAnswer) : ""}
              placeholder={placeholder || `Enter ${label.toLowerCase()}`}
              onChange={(e) => {
                const v = e.target.value;
                setCurrentAnswer(v === "" ? "" : Number(v));
              }}
              className="mt-1 block w-full"
              disabled={validating}
            />
            {helpText && <p className="text-sm text-muted-foreground mt-1">{helpText}</p>}
            {validationError && <p className="text-sm text-destructive mt-1">{validationError}</p>}
          </div>
        );

      default:
        return (
          <div className="space-y-2">
            <Label>{label}{required && <span className="text-red-500">*</span>}</Label>
            <Input
              value={typeof currentAnswer === "string" ? currentAnswer : ""}
              placeholder={placeholder || `Enter ${label.toLowerCase()}`}
              onChange={(e) => setCurrentAnswer(e.target.value)}
              className="mt-1 block w-full"
              disabled={validating}
            />
            {helpText && <p className="text-sm text-muted-foreground mt-1">{helpText}</p>}
            {validationError && <p className="text-sm text-destructive mt-1">{validationError}</p>}
          </div>
        );
    }
  };

  if (loading && !session) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-[400px] w-[calc(100vw-2rem)]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Starting Interview...
            </DialogTitle>
          </DialogHeader>
          <div className="text-center py-4">
            <Loader2 className="h-8 w-8 mx-auto mb-4" />
            <p>Preparing your interview...</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (error) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-[400px] w-[calc(100vw-2rem)]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Interview Error
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <p className="text-destructive">{error}</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                // Reset error state
                setError(null);
              }}>
                Try Again
              </Button>
              <Button onClick={handleCancelInterview}>
                Cancel
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
      );
  }

  if (!session) {
    return null; // Should not happen if loading is handled correctly
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-[500px] w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            AI Interview: {session.questionGroups[session.currentGroupIndex || 0]?.title || "Information Gathering"}
          </DialogTitle>
          <DialogDescription>
            I'll help you gather the necessary information for your document by asking you a few questions. 
            This should take about {Math.ceil(totalQuestions / 3) * 1.5} minutes.
          </DialogDescription>
        </DialogHeader>
        
        <Separator className="my-4" />
        
        {/* Progress Indicator */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Question {completedQuestions + 1} of {totalQuestions}</span>
            <span>{progressPercentage}%</span>
          </div>
          <Progress 
            value={progressPercentage} 
            className="h-2"
          />
        </div>
        
        <Separator className="my-4" />
        
        {/* Question Content */}
        <div className="space-y-2">
          {/* Question */}
          <div className="space-y-2">
            {renderQuestion()}
          </div>
          
          {/* Help Tip */}
          {!isFirstQuestion && !isLastQuestion && (
            <div className="text-xs text-muted-foreground text-center italic">
              Tip: Take your time to answer accurately. You can go back to change answers.
            </div>
          )}
          
          {/* Navigation */}
          <div className="flex items-center justify-between">
            {/* Back Button */}
            {!isFirstQuestion && (
              <Button 
                variant="outline" 
                size="icon" 
                onClick={handleGoBack}
                className="p-2"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
            )}
            
            {/* Forward Actions */}
            <div className="flex gap-2">
              {isLastQuestion ? (
                // Complete button on last question
                <Button 
                  onClick={handleCompleteInterview}
                  disabled={loading}
                  className="flex-1"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Completing...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Finish Interview
                    </>
                  )}
                </Button>
              ) : (
                // Skip and Next buttons
                <>
                  <Button 
                    variant="outline"
                    onClick={handleSkipQuestion}
                    className="flex-1"
                  >
                    Skip Question
                  </Button>
                  <Button
                    onClick={() => handleAnswerSubmit(currentAnswer)}
                    disabled={loading || validating}
                    className="flex-1"
                  >
                    {loading || validating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Next...
                      </>
                    ) : (
                      <>
                        <ArrowRight className="h-4 w-4 mr-2" />
                        Next Question
                      </>
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
        
        {/* Current Answer Preview (for non-first questions) */}
        {completedQuestions > 0 && (
          <div className="border-t pt-4 mt-6">
            <h4 className="font-semibold mb-2 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Your Answer
            </h4>
            <p className="text-sm text-muted-foreground">
              {String(session?.answers[currentQuestion?.key || ""] || "<em>No answer provided</em>")}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default InterviewDialog;
