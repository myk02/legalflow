/**
 * Kanban Board Types
 * Universal type definitions for Kanban board components
 */

export interface KanbanColumn {
  id: string;
  title: string;
  color?: string;
  limit?: number; // WIP limit
  collapsed?: boolean;
}

export interface KanbanItem {
  id: string;
  status: string;
  [key: string]: any; // Allow additional properties
}

export interface KanbanBoardProps<T extends KanbanItem> {
  columns: KanbanColumn[];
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

export interface KanbanColumnProps {
  column: KanbanColumn;
  items: KanbanItem[];
  renderCard: (item: KanbanItem) => React.ReactNode;
  onColumnEdit?: (columnId: string) => void;
  onColumnDelete?: (columnId: string) => void;
  emptyStateMessage?: string;
}

export interface KanbanCardProps {
  item: KanbanItem;
  children: React.ReactNode;
  isDragging?: boolean;
}
