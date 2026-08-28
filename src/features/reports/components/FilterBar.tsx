import { useState } from "react";
import { CalendarIcon, Filter, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface ReportFilters {
  dateRange: string;
  practiceAreas: string[];
  attorneys: string[];
  matterStatus: string[];
}

interface FilterBarProps {
  onFilterChange: (filters: ReportFilters) => void;
  practiceAreaOptions?: string[];
  attorneyOptions?: string[];
  statusOptions?: string[];
  showFilters?: boolean;
  onToggleFilters?: () => void;
}

export function FilterBar({ 
  onFilterChange, 
  practiceAreaOptions = [],
  attorneyOptions = [],
  statusOptions = ['intake', 'active', 'review', 'closed'],
  showFilters: _showFilters = true,
  onToggleFilters: _onToggleFilters
}: FilterBarProps) {
  const [filters, setFilters] = useState<ReportFilters>({
    dateRange: 'month',
    practiceAreas: [],
    attorneys: [],
    matterStatus: []
  });
  
  const updateFilter = <K extends keyof ReportFilters>(
    key: K, 
    value: ReportFilters[K]
  ) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const toggleArrayFilter = (key: 'practiceAreas' | 'attorneys' | 'matterStatus', value: string) => {
    const currentValues = filters[key];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    updateFilter(key, newValues);
  };

  const clearAllFilters = () => {
    const clearedFilters: ReportFilters = {
      dateRange: 'month',
      practiceAreas: [],
      attorneys: [],
      matterStatus: []
    };
    setFilters(clearedFilters);
    onFilterChange(clearedFilters);
  };

  const hasActiveFilters = 
    filters.practiceAreas.length > 0 || 
    filters.attorneys.length > 0 || 
    filters.matterStatus.length > 0;
  
  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-semibold">Filters</h3>
            {hasActiveFilters && (
              <Badge variant="secondary" className="ml-2">
                {filters.practiceAreas.length + filters.attorneys.length + filters.matterStatus.length} active
              </Badge>
            )}
          </div>
          {hasActiveFilters && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={clearAllFilters}
              className="text-xs"
            >
              <X className="h-3 w-3 mr-1" />
              Clear All
            </Button>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
          {/* Date Range */}
          <div className="space-y-2">
            <Label htmlFor="date-range" className="text-xs">Date Range</Label>
            <Select 
              value={filters.dateRange} 
              onValueChange={(value) => updateFilter('dateRange', value)}
            >
              <SelectTrigger id="date-range" className="min-h-[40px]">
                <CalendarIcon className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="quarter">This Quarter</SelectItem>
                <SelectItem value="year">This Year</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {/* Practice Areas */}
          {practiceAreaOptions.length > 0 && (
            <div className="space-y-2">
              <Label className="text-xs">Practice Areas</Label>
              <Select onValueChange={(value) => toggleArrayFilter('practiceAreas', value)}>
                <SelectTrigger className="min-h-[40px]">
                  <SelectValue placeholder={
                    filters.practiceAreas.length > 0 
                      ? `${filters.practiceAreas.length} selected` 
                      : "All Areas"
                  } />
                </SelectTrigger>
                <SelectContent>
                  {practiceAreaOptions.map(area => (
                    <SelectItem key={area} value={area}>
                      {filters.practiceAreas.includes(area) && '✓ '}{area}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          
          {/* Attorneys */}
          {attorneyOptions.length > 0 && (
            <div className="space-y-2">
              <Label className="text-xs">Attorneys</Label>
              <Select onValueChange={(value) => toggleArrayFilter('attorneys', value)}>
                <SelectTrigger className="min-h-[40px]">
                  <SelectValue placeholder={
                    filters.attorneys.length > 0 
                      ? `${filters.attorneys.length} selected` 
                      : "All Attorneys"
                  } />
                </SelectTrigger>
                <SelectContent>
                  {attorneyOptions.map(attorney => (
                    <SelectItem key={attorney} value={attorney}>
                      {filters.attorneys.includes(attorney) && '✓ '}{attorney}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          
          {/* Matter Status */}
          <div className="space-y-2">
            <Label className="text-xs">Matter Status</Label>
            <Select onValueChange={(value) => toggleArrayFilter('matterStatus', value)}>
              <SelectTrigger className="min-h-[40px]">
                <SelectValue placeholder={
                  filters.matterStatus.length > 0 
                    ? `${filters.matterStatus.length} selected` 
                    : "All Statuses"
                } />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map(status => (
                  <SelectItem key={status} value={status}>
                    {filters.matterStatus.includes(status) && '✓ '}
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        
        {/* Active Filters Display */}
        {hasActiveFilters && (
          <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t">
            <span className="text-xs text-muted-foreground mr-2">Active filters:</span>
            {filters.practiceAreas.map(area => (
              <Badge 
                key={area} 
                variant="secondary"
                className="cursor-pointer hover:bg-secondary/80"
                onClick={() => toggleArrayFilter('practiceAreas', area)}
              >
                {area}
                <X className="h-3 w-3 ml-1" />
              </Badge>
            ))}
            {filters.attorneys.map(attorney => (
              <Badge 
                key={attorney} 
                variant="secondary"
                className="cursor-pointer hover:bg-secondary/80"
                onClick={() => toggleArrayFilter('attorneys', attorney)}
              >
                {attorney}
                <X className="h-3 w-3 ml-1" />
              </Badge>
            ))}
            {filters.matterStatus.map(status => (
              <Badge 
                key={status} 
                variant="secondary"
                className="cursor-pointer hover:bg-secondary/80"
                onClick={() => toggleArrayFilter('matterStatus', status)}
              >
                {status}
                <X className="h-3 w-3 ml-1" />
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
