import { ArrowUp, ArrowDown, Minus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export interface ComparisonMetric {
  label: string;
  current: number;
  previous: number;
  format?: 'currency' | 'number' | 'percentage' | 'hours';
  isGoodWhenHigher?: boolean; // true if higher values are better (default: true)
}

interface ComparisonTableProps {
  metrics: ComparisonMetric[];
  title: string;
  description?: string;
  periodLabel?: {
    current: string;
    previous: string;
  };
}

export function ComparisonTable({ 
  metrics, 
  title, 
  description,
  periodLabel = { current: 'Current', previous: 'Previous' }
}: ComparisonTableProps) {
  
  const formatValue = (value: number, format?: string) => {
    switch (format) {
      case 'currency':
        return `KES ${value.toLocaleString()}`;
      case 'percentage':
        return `${value.toFixed(1)}%`;
      case 'hours':
        return `${value.toFixed(1)}h`;
      default:
        return value.toLocaleString();
    }
  };
  
  const getChange = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };
  
  const getIcon = (change: number, isGoodWhenHigher: boolean = true) => {
    if (Math.abs(change) < 0.1) return <Minus className="h-4 w-4 text-gray-400" />;
    
    const isPositiveChange = change > 0;
    const isGoodChange = isGoodWhenHigher ? isPositiveChange : !isPositiveChange;
    
    if (isPositiveChange) {
      return <ArrowUp className={`h-4 w-4 ${isGoodChange ? 'text-green-600' : 'text-red-600'}`} />;
    } else {
      return <ArrowDown className={`h-4 w-4 ${isGoodChange ? 'text-red-600' : 'text-green-600'}`} />;
    }
  };

  const getChangeColor = (change: number, isGoodWhenHigher: boolean = true) => {
    if (Math.abs(change) < 0.1) return 'text-gray-400';
    
    const isPositiveChange = change > 0;
    const isGoodChange = isGoodWhenHigher ? isPositiveChange : !isPositiveChange;
    
    return isGoodChange ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
  };

  const getChangeBadge = (change: number) => {
    if (Math.abs(change) < 5) return null;
    if (change >= 20) return <Badge variant="default" className="ml-2">High Growth</Badge>;
    if (change <= -20) return <Badge variant="destructive" className="ml-2">Significant Drop</Badge>;
    return null;
  };
  
  return (
    <Card className="border-refined">
      <CardHeader className="p-2 sm:p-4">
        <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
        {description && (
          <CardDescription className="text-xs sm:text-sm">{description}</CardDescription>
        )}
      </CardHeader>
      <CardContent className="p-2 sm:p-4 pt-0">
        <div className="overflow-x-auto -mx-4 sm:mx-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[120px]">Metric</TableHead>
                <TableHead className="text-right min-w-[100px]">{periodLabel.current}</TableHead>
                <TableHead className="text-right min-w-[100px]">{periodLabel.previous}</TableHead>
                <TableHead className="text-right min-w-[100px]">Change</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {metrics.map((metric) => {
                const change = getChange(metric.current, metric.previous);
                const isGoodWhenHigher = metric.isGoodWhenHigher !== false;
                
                return (
                  <TableRow key={metric.label} className="hover:bg-muted/50">
                    <TableCell className="font-medium text-sm">
                      {metric.label}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {formatValue(metric.current, metric.format)}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">
                      {formatValue(metric.previous, metric.format)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {getIcon(change, isGoodWhenHigher)}
                        <span className={`font-medium tabular-nums ${getChangeColor(change, isGoodWhenHigher)}`}>
                          {change >= 0 ? '+' : ''}{change.toFixed(1)}%
                        </span>
                        {getChangeBadge(change)}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        
        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-6 p-2 bg-muted/30 rounded-lg">
          <div>
            <p className="text-[10px] sm:text-xs text-muted-foreground uppercase">Avg Change</p>
            <p className="text-base sm:text-lg font-semibold tabular-nums">
              {(metrics.reduce((sum, m) => sum + getChange(m.current, m.previous), 0) / metrics.length).toFixed(1)}%
            </p>
          </div>
          <div>
            <p className="text-[10px] sm:text-xs text-muted-foreground uppercase">Improving</p>
            <p className="text-base sm:text-lg font-semibold text-green-600">
              {metrics.filter(m => getChange(m.current, m.previous) > 0).length}/{metrics.length}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="text-[10px] sm:text-xs text-muted-foreground uppercase">Declining</p>
            <p className="text-base sm:text-lg font-semibold text-red-600">
              {metrics.filter(m => getChange(m.current, m.previous) < 0).length}/{metrics.length}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
