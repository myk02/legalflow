import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface CompactMetaItem {
  label: string;
  value: string | ReactNode;
}

interface CompactMetaProps {
  items: CompactMetaItem[];
  className?: string;
}

export function CompactMeta({ items, className }: CompactMetaProps) {
  return (
    <div className={cn('compact-meta', className)}>
      {items.map((item, index) => (
        <div key={index} className="compact-meta-row">
          <span className="compact-meta-label">{item.label}</span>
          <span className="compact-meta-value">
            {typeof item.value === 'string' ? item.value : item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
