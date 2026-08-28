import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

export interface DrillDownData {
  title: string;
  description?: string;
  items: any[];
  columns: {
    key: string;
    label: string;
    format?: (value: any) => string;
  }[];
}

interface DrillDownDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: DrillDownData | null;
}

export function DrillDownDialog({ open, onOpenChange, data }: DrillDownDialogProps) {
  if (!data) return null;

  const formatValue = (value: any, format?: (value: any) => string) => {
    if (format) return format(value);
    if (typeof value === 'number') return value.toLocaleString();
    if (typeof value === 'boolean') return value ? '✓' : '✗';
    return value?.toString() || '-';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>{data.title}</DialogTitle>
          {data.description && (
            <DialogDescription>{data.description}</DialogDescription>
          )}
          <Badge variant="secondary" className="w-fit mt-2">
            {data.items.length} {data.items.length === 1 ? 'item' : 'items'}
          </Badge>
        </DialogHeader>
        
        <ScrollArea className="flex-1 -mx-6 px-6">
          <Table>
            <TableHeader>
              <TableRow>
                {data.columns.map((column) => (
                  <TableHead key={column.key}>{column.label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((item, index) => (
                <TableRow key={index}>
                  {data.columns.map((column) => (
                    <TableCell key={column.key}>
                      {formatValue(item[column.key], column.format)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

// Hook for managing drill-down state
export function useDrillDown() {
  const [drillDownData, setDrillDownData] = useState<DrillDownData | null>(null);
  
  const openDrillDown = (data: DrillDownData) => {
    setDrillDownData(data);
  };
  
  const closeDrillDown = () => {
    setDrillDownData(null);
  };
  
  return { 
    drillDownData,
    openDrillDown, 
    closeDrillDown,
    isOpen: !!drillDownData
  };
}
