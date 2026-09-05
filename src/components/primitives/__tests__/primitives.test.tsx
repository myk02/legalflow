import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders as render } from '@/test-utils';
import { FileText } from 'lucide-react';
import { StatCard, StatusBadge, EmptyState } from '@/components/primitives';

describe('StatCard', () => {
  it('renders label and value', () => {
    render(<StatCard icon={FileText} label="Total documents" value={42} />);
    expect(screen.getByText('Total documents')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('renders subtext when provided', () => {
    render(<StatCard icon={FileText} label="Outstanding" value="KES 1,000" subtext="3 invoices" />);
    expect(screen.getByText('3 invoices')).toBeInTheDocument();
  });

  it('omits subtext element when not provided', () => {
    const { container } = render(<StatCard icon={FileText} label="Docs" value={1} />);
    expect(container.querySelector('article p + p + p')).toBeNull();
  });
});

describe('StatusBadge', () => {
  it.each([
    ['paid', 'Paid'],
    ['overdue', 'Overdue'],
    ['signed', 'Signed'],
    ['at_risk', 'At Risk'],
  ])('formats status %s as %s', (status, label) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('falls back to outline for unknown statuses', () => {
    render(<StatusBadge status="mystery_state" />);
    expect(screen.getByText('Mystery State')).toBeInTheDocument();
  });
});

describe('EmptyState', () => {
  it('renders title and description', () => {
    render(<EmptyState icon={FileText} title="No invoices" description="Create one to begin" />);
    expect(screen.getByText('No invoices')).toBeInTheDocument();
    expect(screen.getByText('Create one to begin')).toBeInTheDocument();
  });

  it('fires the action on click', () => {
    const onClick = vi.fn();
    render(
      <EmptyState icon={FileText} title="Empty" description="desc" action={{ label: 'Create', onClick }} />
    );
    fireEvent.click(screen.getByText('Create'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
