import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer, Legend } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface MatterProfitabilityData {
  id: string;
  title: string;
  hours: number;
  revenue: number;
  practiceArea: string;
}

interface ProfitabilityMatrixProps {
  data: MatterProfitabilityData[];
  onMatterClick?: (matter: MatterProfitabilityData) => void;
}

export function ProfitabilityMatrix({ data, onMatterClick }: ProfitabilityMatrixProps) {
  if (!data || data.length === 0) {
    return (
      <Card className="border-refined">
        <CardHeader>
          <CardTitle>Matter Profitability Matrix</CardTitle>
          <CardDescription>Quadrant analysis of matter performance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[400px] text-muted-foreground">
            <p>No profitability data available for this period</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const avgHours = data.reduce((sum, item) => sum + item.hours, 0) / data.length;
  const avgRevenue = data.reduce((sum, item) => sum + item.revenue, 0) / data.length;
  
  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: MatterProfitabilityData }> }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const rate = data.hours > 0 ? data.revenue / data.hours : 0;
      return (
        <div className="bg-background border rounded-lg p-2 shadow-lg">
          <p className="font-semibold text-sm">{data.title}</p>
          <p className="text-xs text-muted-foreground mb-2">{data.practiceArea}</p>
          <div className="space-y-1 text-xs">
            <p>Hours: <span className="font-semibold">{data.hours.toFixed(1)}h</span></p>
            <p>Revenue: <span className="font-semibold">KES {data.revenue.toLocaleString()}</span></p>
            <p>Rate: <span className="font-semibold">KES {rate.toFixed(0)}/hr</span></p>
          </div>
        </div>
      );
    }
    return null;
  };

  const getQuadrantStats = () => {
    const highProfit = data.filter(m => m.revenue >= avgRevenue && m.hours < avgHours);
    const highValue = data.filter(m => m.revenue >= avgRevenue && m.hours >= avgHours);
    const quickWins = data.filter(m => m.revenue < avgRevenue && m.hours < avgHours);
    const lowProfit = data.filter(m => m.revenue < avgRevenue && m.hours >= avgHours);
    
    return { highProfit, highValue, quickWins, lowProfit };
  };

  const quadrants = getQuadrantStats();
  
  return (
    <Card className="border-refined">
      <CardHeader>
        <CardTitle>Matter Profitability Matrix</CardTitle>
        <CardDescription>
          Quadrant analysis: High revenue + Low hours = Most profitable
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <ResponsiveContainer width="100%" height={400}>
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis 
              type="number" 
              dataKey="hours" 
              name="Hours" 
              label={{ value: 'Hours Spent', position: 'insideBottom', offset: -10 }}
              domain={[0, 'auto']}
            />
            <YAxis 
              type="number" 
              dataKey="revenue" 
              name="Revenue"
              label={{ value: 'Revenue (KES)', angle: -90, position: 'insideLeft' }}
              domain={[0, 'auto']}
              tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
            <Legend />
            
            {/* Average lines */}
            <ReferenceLine 
              x={avgHours} 
              stroke="#ef4444" 
              strokeDasharray="3 3" 
              strokeWidth={2}
              label={{ value: 'Avg Hours', position: 'top' }}
            />
            <ReferenceLine 
              y={avgRevenue} 
              stroke="#ef4444" 
              strokeDasharray="3 3" 
              strokeWidth={2}
              label={{ value: 'Avg Revenue', position: 'right' }}
            />
            
            <Scatter 
              name="Matters" 
              data={data} 
              fill="#8884d8"
              onClick={(data) => onMatterClick && onMatterClick(data)}
              cursor="pointer"
            />
          </ScatterChart>
        </ResponsiveContainer>
        
        {/* Quadrant Legend */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="p-2 border rounded-lg bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-green-700 dark:text-green-400 text-sm">
                ↗ High Profit (Top Right)
              </h4>
              <Badge variant="default" className="bg-green-600">
                {quadrants.highProfit.length}
              </Badge>
            </div>
            <p className="text-xs text-green-600 dark:text-green-500">
              High revenue, Low hours - Ideal! Focus on these practice areas.
            </p>
          </div>
          
          <div className="p-2 border rounded-lg bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-blue-700 dark:text-blue-400 text-sm">
                ↖ High Value (Top Left)
              </h4>
              <Badge variant="default" className="bg-blue-600">
                {quadrants.highValue.length}
              </Badge>
            </div>
            <p className="text-xs text-blue-600 dark:text-blue-500">
              High revenue, High hours - Review efficiency and billing rates.
            </p>
          </div>
          
          <div className="p-2 border rounded-lg bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-900">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-yellow-700 dark:text-yellow-400 text-sm">
                ↘ Quick Wins (Bottom Right)
              </h4>
              <Badge variant="default" className="bg-yellow-600">
                {quadrants.quickWins.length}
              </Badge>
            </div>
            <p className="text-xs text-yellow-600 dark:text-yellow-500">
              Low revenue, Low hours - Good for volume and client acquisition.
            </p>
          </div>
          
          <div className="p-2 border rounded-lg bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-red-700 dark:text-red-400 text-sm">
                ↙ Low Profit (Bottom Left)
              </h4>
              <Badge variant="destructive">
                {quadrants.lowProfit.length}
              </Badge>
            </div>
            <p className="text-xs text-red-600 dark:text-red-500">
              Low revenue, High hours - Consider discontinuing or adjusting rates.
            </p>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2 bg-muted/30 rounded-lg">
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground uppercase">Avg Hours</p>
            <p className="text-lg font-bold tabular-nums">{avgHours.toFixed(1)}h</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground uppercase">Avg Revenue</p>
            <p className="text-lg font-bold tabular-nums">KES {avgRevenue.toLocaleString()}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground uppercase">Avg Rate</p>
            <p className="text-lg font-bold tabular-nums">
              KES {(avgRevenue / (avgHours || 1)).toFixed(0)}/hr
            </p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground uppercase">Total Matters</p>
            <p className="text-lg font-bold tabular-nums">{data.length}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
