import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface CompactStatProps {
  label: string;
  value: string | number;
  change?: {
    value: string | number;
    type: 'increase' | 'decrease';
  };
  icon?: ReactNode;
  inline?: boolean;
  className?: string;
}

export function CompactStat({ 
  label, 
  value, 
  change, 
  icon,
  inline = false,
  className 
}: CompactStatProps) {
  const containerClass = inline ? 'compact-stat-inline' : 'compact-stat';
  
  return (
    <div className={cn(containerClass, className)}>
      <div className="flex items-center gap-2">
        {icon && <div className="icon-compact-sm text-muted-foreground">{icon}</div>}
        <div className="compact-stat-label">{label}</div>
      </div>
      
      <div className="flex items-center gap-2">
        <div className="compact-stat-value">{value}</div>
        
        {change && (
          <div className={cn(
            'compact-stat-change flex items-center gap-1',
            change.type === 'increase' 
              ? 'compact-stat-change-positive' 
              : 'compact-stat-change-negative'
          )}>
            {change.type === 'increase' ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            <span>{change.value}</span>
          </div>
        )}
      </div>
    </div>
  );
}
