import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface AppDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Wide variant for forms and preview layouts. Defaults to the standard max-w-lg. */
  wide?: boolean;
  className?: string;
}

/**
 * Single dialog API for the whole app: `open` / `onOpenChange`.
 * Replaces the `isOpen` / `onClose` one-offs (`SendForSignatureDialog`)
 * and hand-rolled modals (`SignPage`). Always pair async footers with
 * disabled submit buttons while pending — no nested modals.
 */
export function AppDialog({ open, onOpenChange, title, description, children, footer, wide, className }: AppDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(wide && "sm:max-w-2xl", className)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children}
        {footer ? <DialogFooter>{footer}</DialogFooter> : null}
      </DialogContent>
    </Dialog>
  );
}
