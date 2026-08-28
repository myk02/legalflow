import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils';
import EnhancedMatterList from '@/features/matters/EnhancedMatterList';

vi.mock('convex/react', () => ({
  useQuery: (query: any) => {
    const name = query?._funcName || '';
    if (name.includes('matters:getAll')) {
      return [
        { _id: 'm1', title: 'Smith v Jones', status: 'active', priority: 'high', practiceArea: 'Litigation', clientId: 'c1', _creationTime: 1000 },
        { _id: 'm2', title: 'Estate of Brown', status: 'closed', priority: 'low', practiceArea: 'Estate', clientId: 'c2', _creationTime: 2000 },
      ];
    }
    if (name.includes('tasks:list')) {
      return [
        { _id: 't1', title: 'File motion', matterId: 'm1', dueDate: Date.now() - 86400000, priority: 'high', status: 'open' },
        { _id: 't2', title: 'Review contract', matterId: 'm1', dueDate: Date.now() + 86400000, priority: 'medium', status: 'open' },
        { _id: 't3', title: 'Completed task', matterId: 'm2', dueDate: Date.now(), priority: 'low', status: 'completed' },
      ];
    }
    return [];
  },
  useMutation: () => vi.fn(),
  useAction: () => vi.fn(),
}));

vi.mock('@convex/_generated/api', () => ({
  api: {
    matters: { getAll: { _funcName: 'matters:getAll' } },
    tasks: {
      list: { _funcName: 'tasks:list' },
      update: { _funcName: 'tasks:update' },
    },
  },
}));

describe('EnhancedMatterList — Tasks tab', () => {
  it('renders TasksView when ?tab=tasks is set', () => {
    renderWithProviders(<EnhancedMatterList />, '/matters?tab=tasks');
    expect(screen.getByText('Tasks')).toBeInTheDocument();
  });

  it('shows overdue tasks section', () => {
    renderWithProviders(<EnhancedMatterList />, '/matters?tab=tasks');
    expect(screen.getByText(/Overdue/)).toBeInTheDocument();
    expect(screen.getByText('File motion')).toBeInTheDocument();
  });

  it('shows due this week section for upcoming tasks', () => {
    renderWithProviders(<EnhancedMatterList />, '/matters?tab=tasks');
    expect(screen.getByText(/Due this week/)).toBeInTheDocument();
    expect(screen.getByText('Review contract')).toBeInTheDocument();
  });

  it('does not render completed tasks (not shown in TasksView)', () => {
    renderWithProviders(<EnhancedMatterList />, '/matters?tab=tasks');
    expect(screen.queryByText('Completed task')).not.toBeInTheDocument();
  });

  it('renders matter list view by default (no tab param)', () => {
    renderWithProviders(<EnhancedMatterList />);
    expect(screen.getByText('Smith v Jones')).toBeInTheDocument();
    expect(screen.getByText('Estate of Brown')).toBeInTheDocument();
  });
});
