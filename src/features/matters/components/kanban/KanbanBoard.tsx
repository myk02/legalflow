/**
 * KanbanBoard Component
 * Universal Kanban board with drag-and-drop support
 */

import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { cn } from "@/lib/utils";
import { KanbanColumn } from "./KanbanColumn";
import { KanbanCard } from "./KanbanCard";
import { KanbanItem, KanbanColumn as KanbanColumnType } from "./types";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface KanbanBoardProps<T extends KanbanItem> {
  columns: KanbanColumnType[];
  items: T[];
  onMove: (itemId: string, fromColumn: string, toColumn: string) => void;
  renderCard: (item: T) => React.ReactNode;
  emptyStateMessage?: string;
  isLoading?: boolean;
  onColumnAdd?: (columnId: string) => void;
  onColumnEdit?: (columnId: string) => void;
  onColumnDelete?: (columnId: string) => void;
  className?: string;
}

export function KanbanBoard<T extends KanbanItem>({
  columns,
  items,
  onMove,
  renderCard,
  emptyStateMessage = "No items in this column",
  isLoading = false,
  onColumnAdd,
  onColumnEdit,
  onColumnDelete,
  className,
}: KanbanBoardProps<T>) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;
    setOverId(over?.id as string | null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) {
      setActiveId(null);
      setOverId(null);
      return;
    }

    const activeId = active.id as string;
    const overId = over.id as string;

    // Find the active item
    const activeItem = items.find((item) => item.id === activeId);
    if (!activeItem) {
      setActiveId(null);
      setOverId(null);
      return;
    }

    // Find the target column
    let targetColumnId = overId;
    
    // If we dropped on an item, find its column
    const overItem = items.find((item) => item.id === overId);
    if (overItem) {
      targetColumnId = overItem.status;
    } else {
      // Check if we dropped on a column
      const column = columns.find((col) => col.id === overId);
      if (column) {
        targetColumnId = column.id;
      }
    }

    // Only move if the column changed
    if (activeItem.status !== targetColumnId) {
      onMove(activeId, activeItem.status, targetColumnId);
    }

    setActiveId(null);
    setOverId(null);
  };

  const handleDragCancel = () => {
    setActiveId(null);
    setOverId(null);
  };

  const getItemsByColumn = (columnId: string) => {
    return items.filter((item) => item.status === columnId);
  };

  const activeItem = activeId ? items.find((item) => item.id === activeId) : null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <ScrollArea className={cn("w-full", className)}>
        <div className="flex gap-2 p-2 min-h-[600px]">
          {columns.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              items={getItemsByColumn(column.id)}
              renderCard={renderCard}
              onColumnEdit={onColumnEdit}
              onColumnDelete={onColumnDelete}
              onAdd={onColumnAdd}
              emptyStateMessage={emptyStateMessage}
            />
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      <DragOverlay>
        {activeItem ? (
          <KanbanCard id={activeItem.id} className="rotate-3">
            {renderCard(activeItem as T)}
          </KanbanCard>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
