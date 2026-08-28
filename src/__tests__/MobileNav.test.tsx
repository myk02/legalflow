import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import MobileNav from '@/components/MobileNav';

const DummyIcon = ({ className = '' }: { className?: string }) => (
  <svg data-testid="icon" className={className} />
);

describe('MobileNav', () => {
  it('renders items and highlights active route', () => {
    const items = [
      { path: '/', label: 'Dashboard', icon: DummyIcon },
      { path: '/clients', label: 'Clients', icon: DummyIcon },
    ];

    render(
      <MemoryRouter initialEntries={["/clients"]}>
        <MobileNav items={items} />
      </MemoryRouter>
    );

    // Both links render
    expect(screen.getByRole('link', { name: /dashboard/i })).toBeInTheDocument();
    const active = screen.getByRole('link', { name: /clients/i });

    // Active link uses the current foreground style for the active state
    expect(active.className).toMatch(/text-foreground/);

    // Active indicator bar should be present (MobileNav renders a small bar for active items)
    expect(active.querySelector('div')).toBeTruthy();
  });
});
