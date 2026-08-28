import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageContainerProps {
  children: ReactNode;
  className?: string;
  maxWidth?: string;
  padding?: string;
}

export const PageContainer = ({
  children,
  className,
  maxWidth = "max-w-7xl",
  padding = "p-2 sm:p-6 lg:p-8",
}: PageContainerProps) => {
  return (
    <div className={cn("legal-page w-full", className)}>
      <div className={cn(maxWidth, "mx-auto", padding)}>{children}</div>
    </div>
  );
};

export default PageContainer;
