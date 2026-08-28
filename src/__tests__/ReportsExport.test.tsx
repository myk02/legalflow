import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils';
import Reports from '@/features/reports/Reports';

// Mock heavy charts to simple stubs
vi.mock('@/components/charts/RevenueChart', () => ({ default: () => <div data-testid="RevenueChart" /> }));
vi.mock('@/features/reports/components/ReportsOverview', () => ({ ReportsOverview: () => <div data-testid="ReportsOverview" /> }));
vi.mock('@/components/charts/MatterStatusChart', () => ({ default: () => <div data-testid="MatterStatusChart" /> }));
vi.mock('@/components/charts/BillableHoursChart', () => ({ default: () => <div data-testid="BillableHoursChart" /> }));
vi.mock('@/components/charts/PracticeAreaChart', () => ({ default: () => <div data-testid="PracticeAreaChart" /> }));
vi.mock('@/components/ui/animated-background', () => ({ GridBackground: () => <div data-testid="GridBg" /> }));

// Mock convex queries to return empty arrays by default
vi.mock('convex/react', () => ({
  useQuery: () => ([]),
  useMutation: () => () => Promise.resolve(undefined),
  useAction: () => () => Promise.resolve(undefined),
}));


describe('Reports CSV export', () => {
  let createStub: ReturnType<typeof vi.fn>;
  let revokeStub: ReturnType<typeof vi.fn>;
  let clickSpy: ReturnType<typeof vi.spyOn>;

  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-10-15T12:00:00Z'));
    createStub = vi.fn(() => 'blob://test');
    revokeStub = vi.fn();
    // @ts-expect-error define missing on jsdom
    globalThis.URL.createObjectURL = createStub;
    // @ts-expect-error define missing on jsdom
    globalThis.URL.revokeObjectURL = revokeStub;
    clickSpy = vi.spyOn(window.HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  afterAll(() => {
    vi.useRealTimers();
    clickSpy.mockRestore();
  });

  it('exports Time & Billing CSV', () => {
    renderWithProviders(<Reports />);
    fireEvent.click(screen.getByRole('button', { name: /export csv/i }));
    expect(createStub).toHaveBeenCalled();
    expect(window.HTMLAnchorElement.prototype.click).toHaveBeenCalled();
  });

  it('exports Revenue CSV', () => {
    renderWithProviders(<Reports />);
    fireEvent.click(screen.getByRole('tab', { name: /revenue/i }));
    fireEvent.click(screen.getByRole('button', { name: /export csv/i }));
    expect(createStub).toHaveBeenCalled();
  });

  it('exports Staff CSV', () => {
    renderWithProviders(<Reports />);
    fireEvent.click(screen.getByRole('tab', { name: /staff/i }));
    fireEvent.click(screen.getByRole('button', { name: /export csv/i }));
    expect(revokeStub).toHaveBeenCalled();
  });
});
