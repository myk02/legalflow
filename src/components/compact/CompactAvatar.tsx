import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface CompactAvatarProps {
  src?: string;
  alt?: string;
  fallback: string;
  size?: 'default' | 'sm';
  className?: string;
}

export function CompactAvatar({ 
  src, 
  alt, 
  fallback, 
  size = 'default',
  className 
}: CompactAvatarProps) {
  const sizeClass = size === 'sm' ? 'avatar-compact-sm' : 'avatar-compact';
  
  return (
    <Avatar className={cn(sizeClass, className)}>
      {src && <AvatarImage src={src} alt={alt} />}
      <AvatarFallback className="text-xs">{fallback}</AvatarFallback>
    </Avatar>
  );
}
