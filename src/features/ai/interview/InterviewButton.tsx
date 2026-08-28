import { useState } from "react";
import { Button } from "@/components/ui/button";
import InterviewDialog from "./InterviewDialog";
import { Sparkles, Loader2 } from "lucide-react";

interface InterviewButtonProps {
  templateSlug: string;
  onInterviewComplete?: (data: { template_slug: string; collected_fields: Record<string, string> }) => void;
}

const InterviewButton = ({
  templateSlug,
  onInterviewComplete,
}: InterviewButtonProps) => {
  const [isInterviewOpen, setIsInterviewOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleInterviewComplete = (data: { template_slug: string; collected_fields: Record<string, string> }) => {
    setIsInterviewOpen(false);
    setIsLoading(false);
    if (onInterviewComplete) {
      onInterviewComplete(data);
    }
  };

  return (
    <>
      <Button
        onClick={() => setIsInterviewOpen(true)}
        disabled={isLoading}
        className="w-full"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Starting Interview...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4 mr-2" />
            Start Interview
          </>
        )}
      </Button>
      
      <InterviewDialog
        templateSlug={templateSlug}
        onComplete={handleInterviewComplete}
        open={isInterviewOpen}
        onOpenChange={setIsInterviewOpen}
      />
    </>
  );
};

export default InterviewButton;