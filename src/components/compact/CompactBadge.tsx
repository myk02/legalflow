import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface CompactBadgeProps {
  children: ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  size?: 'default' | 'xs';
  className?: string;
}

export function CompactBadge({ 
  children, 
  variant = 'default', 
  size = 'default',
  className 
}: CompactBadgeProps) {
  const sizeClass = size === 'xs' ? 'badge-compact-xs' : 'badge-compact';
  
  const variantClasses = {
    default: 'bg-secondary text-secondary-foreground',
    success: 'bg-success/10 text-success border border-success/20',
    warning: 'bg-warning/10 text-warning border border-warning/20',
    danger: 'bg-danger/10 text-danger border border-danger/20',
    info: 'bg-info/10 text-info border border-info/20',
  };
  
  return (
    <span className={cn(sizeClass, variantClasses[variant], className)}>
      {children}
    </span>
  );
}
