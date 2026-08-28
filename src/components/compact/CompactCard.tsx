import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface CompactCardProps {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'xs';
  hover?: boolean;
  onClick?: () => void;
}

export function CompactCard({ 
  children, 
  className, 
  variant = 'default',
  hover = false,
  onClick 
}: CompactCardProps) {
  const baseClass = variant === 'xs' ? 'compact-card-xs' : 'compact-card';
  
  return (
    <div
      className={cn(
        baseClass,
        hover && 'compact-interactive cursor-pointer',
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
