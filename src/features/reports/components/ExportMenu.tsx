import { useState } from "react";
import { Download, FileText, FileSpreadsheet, Printer, Calendar, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

interface ExportMenuProps {
  reportType: string;
  onExport: (format: 'csv' | 'pdf' | 'excel') => void;
  onSchedule?: () => void;
  onShare?: () => void;
  disabled?: boolean;
}

export function ExportMenu({ 
  reportType, 
  onExport, 
  onSchedule, 
  onShare,
  disabled = false 
}: ExportMenuProps) {
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (format: 'csv' | 'pdf' | 'excel') => {
    setIsExporting(true);
    try {
      await onExport(format);
      toast({
        title: "Export successful",
        description: `${reportType} report exported as ${format.toUpperCase()}`,
      });
    } catch (error) {
      console.error("Export failed:", error);
      toast({
        title: "Export failed",
        description: "There was an error exporting the report",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
    toast({
      title: "Print dialog opened",
      description: "Your report is ready to print",
    });
  };

  const handleSchedule = () => {
    if (onSchedule) {
      onSchedule();
    }
  };

  const handleShare = () => {
    if (onShare) {
      onShare();
    }
  };

  return (
    <div className="flex gap-2">
      <Button
        variant="default"
        size="sm"
        disabled={disabled || isExporting}
        onClick={() => handleExport('csv')}
      >
        <Download className="mr-2 h-4 w-4" />
        {isExporting ? 'Exporting...' : 'Export CSV'}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="outline" 
            size="sm" 
            disabled={disabled || isExporting}
            className="min-h-[40px] touch-manipulation"
            aria-label="More export options"
          >
            More
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Export Options</DropdownMenuLabel>
          <DropdownMenuSeparator />
          
          <DropdownMenuItem onClick={() => handleExport('pdf')}>
            <FileText className="mr-2 h-4 w-4" />
            <span>Export as PDF</span>
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={() => handleExport('excel')}>
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            <span>Export as Excel</span>
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            <span>Print Report</span>
          </DropdownMenuItem>
          
          {(onSchedule || onShare) && (
            <>
              <DropdownMenuSeparator />
              {onSchedule && (
                <DropdownMenuItem onClick={handleSchedule}>
                  <Calendar className="mr-2 h-4 w-4" />
                  <span>Schedule Report</span>
                </DropdownMenuItem>
              )}
              {onShare && (
                <DropdownMenuItem onClick={handleShare}>
                  <Share2 className="mr-2 h-4 w-4" />
                  <span>Share Report</span>
                </DropdownMenuItem>
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
