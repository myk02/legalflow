/**
 * KanbanColumn Component
 * Individual column in the Kanban board
 */

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MoreVertical, Plus, ChevronDown, ChevronRight } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { KanbanItem } from "./types";
import { useState } from "react";

interface KanbanColumnProps {
  column: {
    id: string;
    title: string;
    color?: string;
    limit?: number;
    collapsed?: boolean;
  };
  items: KanbanItem[];
  renderCard: (item: KanbanItem) => React.ReactNode;
  onColumnEdit?: (columnId: string) => void;
  onColumnDelete?: (columnId: string) => void;
  onAdd?: (columnId: string) => void;
  emptyStateMessage?: string;
}

export function KanbanColumn({
  column,
  items,
  renderCard,
  onColumnEdit,
  onColumnDelete,
  onAdd,
  emptyStateMessage = "No items",
}: KanbanColumnProps) {
  const [isCollapsed, setIsCollapsed] = useState(column.collapsed || false);
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
  });

  const itemIds = items.map((item) => item.id);
  const isOverLimit = column.limit && items.length >= column.limit;

  return (
    <Card
      className={cn(
        "flex-shrink-0 w-80 flex flex-col",
        isOver && "ring-2 ring-primary"
      )}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 flex-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={() => setIsCollapsed(!isCollapsed)}
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              {column.color && (
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: column.color }}
                />
              )}
              {column.title}
            </CardTitle>
            <Badge variant="secondary" className="ml-auto">
              {items.length}
              {column.limit && `/${column.limit}`}
            </Badge>
            {isOverLimit && (
              <Badge variant="destructive" className="text-xs">
                Limit
              </Badge>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onAdd && (
                <DropdownMenuItem onClick={() => onAdd(column.id)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Item
                </DropdownMenuItem>
              )}
              {onColumnEdit && (
                <DropdownMenuItem onClick={() => onColumnEdit(column.id)}>
                  Edit Column
                </DropdownMenuItem>
              )}
              {onColumnDelete && (
                <DropdownMenuItem
                  onClick={() => onColumnDelete(column.id)}
                  className="text-destructive"
                >
                  Delete Column
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      
      {!isCollapsed && (
        <CardContent
          ref={setNodeRef}
          className="flex-1 overflow-y-auto p-2 pt-0 min-h-[200px]"
        >
          <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
            {items.length === 0 ? (
              <div className="text-center text-sm text-muted-foreground py-4">
                {emptyStateMessage}
              </div>
            ) : (
              items.map((item) => <div key={item.id}>{renderCard(item)}</div>)
            )}
          </SortableContext>
          {onAdd && items.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full mt-2"
              onClick={() => onAdd(column.id)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  );
}
