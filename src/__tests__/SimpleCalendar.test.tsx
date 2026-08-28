import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders as render } from '@/test-utils';
import { SimpleCalendar } from '@/pages/calendar/SimpleCalendar';

function makeEvent(id: string, title: string, start: Date, end: Date, resource?: any) {
  return { id, title, start, end, resource };
}

describe('SimpleCalendar', () => {
  it('renders upcoming events and handles click', () => {
    const onSelectEvent = vi.fn();
    const now = new Date();
    const events = [
      makeEvent('1', 'A', new Date(now.getTime()+1000), new Date(now.getTime()+3600000), { type: 'client_meeting' }),
      makeEvent('2', 'B', new Date(now.getTime()+2000), new Date(now.getTime()+7200000), { type: 'court_hearing' }),
    ];
    render(<SimpleCalendar events={events} onQuickAdd={vi.fn()} onSelectEvent={onSelectEvent} />);
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
    fireEvent.click(screen.getByText('A'));
    expect(onSelectEvent).toHaveBeenCalledWith('1');
  });

  it('filters by type and search', async () => {
    const onSelectEvent = vi.fn();
    const now = new Date();
    const events = [
      makeEvent('1', 'Alpha Meeting', new Date(now.getTime()+1000), new Date(now.getTime()+3600000), { type: 'client_meeting', clientName: 'Client X' }),
      makeEvent('2', 'Beta Hearing', new Date(now.getTime()+2000), new Date(now.getTime()+7200000), { type: 'court_hearing', matterTitle: 'Matter Y' }),
    ];
    render(<SimpleCalendar events={events} onQuickAdd={vi.fn()} onSelectEvent={onSelectEvent} />);

    // Type filter to client_meeting
    // Open type filter select (second combobox)
    // Change type filter to client_meeting
    fireEvent.change(screen.getByLabelText(/filter by type/i), { target: { value: 'client_meeting' } });
    expect(screen.queryByText('Beta Hearing')).not.toBeInTheDocument();

    // Search for Beta -> should show none after filter
    const search = screen.getByLabelText(/search appointments/i);
    fireEvent.change(search, { target: { value: 'Beta' } });
    expect(screen.queryByText('Alpha Meeting')).not.toBeInTheDocument();
  });

  it('quick add calls onQuickAdd with minimal fields', () => {
    const onQuickAdd = vi.fn();
    const now = new Date();
    const events: any[] = [];
    render(<SimpleCalendar events={events} onQuickAdd={onQuickAdd} onSelectEvent={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/title/i), { target: { value: 'New Appt' } });
    fireEvent.click(screen.getByText('Add'));

    expect(onQuickAdd).toHaveBeenCalled();
    const arg = onQuickAdd.mock.calls[0][0];
    expect(arg.title).toBe('New Appt');
    expect(arg.type).toBeTruthy();
    expect(arg.date).toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it('shows client and matter pickers when provided', () => {
    const onQuickAdd = vi.fn();
    const now = new Date();
    render(
      <SimpleCalendar
        events={[]}
        onQuickAdd={onQuickAdd}
        onSelectEvent={vi.fn()}
        clients={[{ id: 'c1', name: 'Client One' }]}
        matters={[{ id: 'm1', title: 'Matter One' }]}
      />
    );
    // Presence assertions for native selects
    expect(screen.getByLabelText(/client \(optional\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/matter \(optional\)/i)).toBeInTheDocument();
  });
});
