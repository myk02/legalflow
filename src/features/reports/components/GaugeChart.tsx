import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface GaugeChartProps {
  value: number;
  target: number;
  max?: number;
  label: string;
  description?: string;
  unit?: string;
}

export function GaugeChart({ 
  value, 
  target, 
  max = 100, 
  label,
  description,
  unit = '%'
}: GaugeChartProps) {
  const percentage = (value / max) * 100;
  const targetPercentage = (target / max) * 100;
  
  const data = [
    { name: 'Value', value: percentage },
    { name: 'Remaining', value: 100 - percentage }
  ];
  
  const getColor = () => {
    if (percentage >= targetPercentage) return '#10b981'; // green
    if (percentage >= targetPercentage * 0.85) return '#f59e0b'; // orange
    if (percentage >= targetPercentage * 0.7) return '#eab308'; // yellow
    return '#ef4444'; // red
  };

  const getStatus = () => {
    if (percentage >= targetPercentage) return { label: 'On Target', variant: 'default' as const };
    if (percentage >= targetPercentage * 0.85) return { label: 'Near Target', variant: 'secondary' as const };
    if (percentage >= targetPercentage * 0.7) return { label: 'Below Target', variant: 'outline' as const };
    return { label: 'Critical', variant: 'destructive' as const };
  };

  const status = getStatus();
  
  return (
    <Card className="border-refined">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-sm font-semibold">{label}</CardTitle>
            {description && (
              <CardDescription className="text-xs mt-1">{description}</CardDescription>
            )}
          </div>
          <Badge variant={status.variant} className="text-xs">
            {status.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative">
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                startAngle={180}
                endAngle={0}
                innerRadius={60}
                outerRadius={80}
                dataKey="value"
                stroke="none"
              >
                <Cell fill={getColor()} />
                <Cell fill="#e5e7eb" opacity={0.3} />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          
          {/* Center value display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ marginTop: '20px' }}>
            <div className="text-3xl font-bold tabular-nums">
              {value.toFixed(1)}{unit}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Target: {target}{unit}
            </div>
          </div>
        </div>
        
        {/* Progress indicators */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Progress to target</span>
            <span className="font-semibold">
              {((value / target) * 100).toFixed(0)}%
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div
              className="h-2 rounded-full transition-all duration-500"
              style={{ 
                width: `${Math.min((value / target) * 100, 100)}%`,
                backgroundColor: getColor()
              }}
            />
          </div>
        </div>

        {/* Gap to target */}
        {value < target && (
          <div className="mt-3 p-2 bg-muted/50 rounded text-xs">
            <span className="text-muted-foreground">Gap to target: </span>
            <span className="font-semibold text-orange-600">
              {(target - value).toFixed(1)}{unit}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
