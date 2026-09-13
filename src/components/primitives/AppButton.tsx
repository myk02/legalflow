import * as React from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ButtonProps = React.ComponentProps<typeof Button>;

interface AppButtonProps extends ButtonProps {
  /** Shows a spinner, disables the button, and blocks double-submit. */
  loading?: boolean;
}

/**
 * Product button. Import this from features instead of `ui/button`
 * so loading states, analytics hooks, or permission gates can be
 * added globally later without touching every call site.
 */
export const AppButton = React.forwardRef<HTMLButtonElement, AppButtonProps>(
  ({ loading, disabled, children, className, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        disabled={disabled || loading}
        className={cn(className)}
        {...props}
      >
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : null}
        {children}
      </Button>
    );
  }
);
AppButton.displayName = "AppButton";
