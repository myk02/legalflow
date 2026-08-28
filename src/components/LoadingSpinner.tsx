import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  text?: string;
}

const LoadingSpinner = ({ size = "md", className, text }: LoadingSpinnerProps) => {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-8 w-8",
    lg: "h-12 w-12",
  };

  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 animate-fade-in", className)}>
      <div className="relative">
        {/* Outer glow ring */}
        <div className={cn(
          "absolute inset-0 rounded-full bg-primary/20 blur-md animate-pulse",
          sizeClasses[size]
        )} />
        {/* Spinner */}
        <Loader2 className={cn(
          "animate-spin text-primary relative z-10",
          "drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]",
          sizeClasses[size]
        )} />
      </div>
      {text && (
        <p className="text-sm font-medium text-muted-foreground animate-pulse">
          {text}
        </p>
      )}
    </div>
  );
};

export default LoadingSpinner;
