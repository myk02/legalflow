import { useState, useCallback, useRef } from "react";
import { useToast } from "@/hooks/use-toast";

export interface InterviewQuestion {
  id: string;
  key: string;
  label: string;
  type: "text" | "textarea" | "date" | "select" | "multiselect" | "boolean";
  required?: boolean;
  placeholder?: string;
  helpText?: string;
  options?: string[];
  defaultValue?: string | string[];
}

export interface InterviewSessionData {
  templateSlug: string;
  collected_fields: Record<string, string>;
}

export const useInterview = () => {
  const { toast } = useToast();
  const [isInterviewActive, setIsInterviewActive] = useState(false);
  const [interviewData, setInterviewData] = useState<InterviewSessionData | null>(null);
  const [interviewError, setInterviewError] = useState<string | null>(null);
  const interviewRef = useRef<{ 
    onComplete: ((data: InterviewSessionData) => void) | null,
    onCancel: (() => void) | null
  }>(null);

  // Start an interview for a given template
  const startInterview = useCallback(async (
    templateSlug: string,
    onComplete: (data: InterviewSessionData) => void,
    onCancel?: () => void
  ) => {
    // Store callbacks
    interviewRef.current = { onComplete, onCancel: onCancel || null };
    
    try {
      setIsInterviewActive(true);
      setInterviewError(null);
      setInterviewData(null);
      
      // The actual interview UI will be handled by the InterviewDialog component
      // This function now just sets up the callbacks
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to start interview";
      setIsInterviewActive(false);
      setInterviewError(errorMessage);
      toast({
        title: "Interview Error",
        description: errorMessage,
        variant: "destructive"
      });
    }
  }, [toast]);

  // Complete the interview with collected data
  const completeInterview = useCallback((data: InterviewSessionData) => {
    setInterviewData(data);
    setIsInterviewActive(false);
    
    if (interviewRef.current.onComplete) {
      interviewRef.current.onComplete(data);
    }
    
    toast({
      title: "Interview Complete",
      description: "All information collected successfully",
    });
  }, [toast]);

  // Cancel the interview
  const cancelInterview = useCallback(() => {
    setIsInterviewActive(false);
    setInterviewData(null);
    setInterviewError(null);
    
    if (interviewRef.current.onCancel) {
      interviewRef.current.onCancel();
    }
    
    toast({
      title: "Interview Cancelled",
      description: "You have exited the interview",
    });
  }, [toast]);

  // Reset interview state
  const resetInterview = useCallback(() => {
    setIsInterviewActive(false);
    setInterviewData(null);
    setInterviewError(null);
    interviewRef.current = { onComplete: null, onCancel: null };
  }, []);

  return {
    isInterviewActive,
    interviewData,
    interviewError,
    startInterview,
    completeInterview,
    cancelInterview,
    resetInterview
  };
};