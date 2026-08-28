import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import NeuomorphicCard from "@/components/ui/neuomorphic-card";
import { LucideIcon } from "lucide-react";

interface TrendMetricProps {
  label: string;
  value: number | string;
  trend?: number; // percentage change
  previousValue?: number;
  prefix?: string;
  suffix?: string;
  icon?: LucideIcon;
  format?: 'currency' | 'number' | 'hours' | 'percentage';
  showTrend?: boolean;
  glowColor?: 'green' | 'blue' | 'purple' | 'orange' | 'red';
}

export function TrendMetric({ 
  label, 
  value, 
  trend,
  previousValue,
  prefix = "", 
  suffix = "", 
  icon: Icon,
  format = 'number',
  showTrend = true,
  glowColor = 'blue'
}: TrendMetricProps) {
  const formatValue = (val: number | string) => {
    if (typeof val === 'string') return val;
    
    switch (format) {
      case 'currency':
        return `KES ${val.toLocaleString()}`;
      case 'hours':
        return `${val.toFixed(1)}h`;
      case 'percentage':
        return `${val.toFixed(1)}%`;
      default:
        return val.toLocaleString();
    }
  };

  // Calculate trend if previousValue is provided
  const calculatedTrend = trend !== undefined ? trend : 
    (previousValue !== undefined && typeof value === 'number' && previousValue > 0) 
      ? ((value - previousValue) / previousValue) * 100 
      : undefined;

  const isPositive = calculatedTrend !== undefined && calculatedTrend >= 0;
  const isNeutral = calculatedTrend === 0;
  
  const getTrendIcon = () => {
    if (calculatedTrend === undefined || isNeutral) return <Minus className="h-3 w-3" />;
    return isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />;
  };

  const getTrendColor = () => {
    if (calculatedTrend === undefined || isNeutral) return 'text-muted-foreground';
    return isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
  };

  const adjustedGlowColor = calculatedTrend !== undefined && !isNeutral 
    ? (isPositive ? 'green' : 'red') 
    : glowColor;
  
  return (
    <NeuomorphicCard 
      variant="floating" 
      interactive={true} 
      glowColor={adjustedGlowColor}
      className="transition-all hover:scale-[1.02]"
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-2 sm:p-4">
        <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
        {Icon && <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />}
      </CardHeader>
      <CardContent className="p-2 sm:p-4 pt-0">
        <div className="text-lg sm:text-2xl font-bold tracking-tight tabular-nums">
          {prefix}{formatValue(value)}{suffix}
        </div>
        
        {showTrend && calculatedTrend !== undefined && (
          <div className={`flex items-center gap-1 text-xs sm:text-sm mt-2 ${getTrendColor()}`}>
            {getTrendIcon()}
            <span className="font-medium">
              {Math.abs(calculatedTrend).toFixed(1)}%
            </span>
            <span className="text-muted-foreground">vs last period</span>
          </div>
        )}

        {previousValue !== undefined && typeof value === 'number' && (
          <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
            Previous: {prefix}{formatValue(previousValue)}{suffix}
          </p>
        )}
      </CardContent>
    </NeuomorphicCard>
  );
}
