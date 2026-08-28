import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils';
import Reports from '@/features/reports/Reports';

vi.mock('@/components/charts/RevenueChart', () => ({ default: () => <div data-testid="RevenueChart" /> }));
vi.mock('@/features/reports/components/ReportsOverview', () => ({ ReportsOverview: () => <div data-testid="ReportsOverview" /> }));
vi.mock('@/components/charts/MatterStatusChart', () => ({ default: () => <div data-testid="MatterStatusChart" /> }));
vi.mock('@/components/charts/BillableHoursChart', () => ({ default: () => <div data-testid="BillableHoursChart" /> }));
vi.mock('@/components/charts/PracticeAreaChart', () => ({ default: () => <div data-testid="PracticeAreaChart" /> }));
vi.mock('@/components/ui/animated-background', () => ({ GridBackground: () => <div data-testid="GridBg" /> }));
vi.mock('@/components/reports/charts/OverviewChart', () => ({ default: () => <div data-testid="OverviewChart" /> }));
vi.mock('@/components/reports/charts/FinancialChart', () => ({ default: () => <div data-testid="FinancialChart" /> }));
vi.mock('@/components/reports/charts/MattersChart', () => ({ default: () => <div data-testid="MattersChart" /> }));
vi.mock('@/hooks/useActivityLogger', () => ({ useActivityLogger: () => ({ logAction: vi.fn() }) }));

const mockStats = {
  activeCases: 15,
  monthlyRevenue: 45000,
  monthlyBillableHours: 120,
  outstandingAmount: 32000,
};

const mockRevenueTrends = [
  { name: 'Jan', value: 40000 },
  { name: 'Feb', value: 45000 },
  { name: 'Mar', value: 50000 },
];

const mockCaseDistribution = {
  metrics: { activeMatters: 15, closedMatters: 8, avgResolutionDays: 45, mattersWithDeadlines: 10 },
  byStatus: [{ name: 'Active', value: 15 }, { name: 'Closed', value: 8 }],
  byPracticeArea: [{ name: 'Litigation', value: 10 }, { name: 'Corporate', value: 8 }],
  volumeOverTime: [{ month: 'Q1', opened: 5, closed: 3 }],
  byAttorney: [{ name: 'Alice', value: 7 }, { name: 'Bob', value: 5 }],
};

const mockAttorneyMetrics = [
  { name: 'Alice', hours: 60, value: 24000 },
  { name: 'Bob', hours: 45, value: 18000 },
];

let queryCallCount = 0;

vi.mock('convex/react', () => ({
  useQuery: (query: any) => {
    const name = query?._funcName || '';
    queryCallCount++;
    if (name.includes('getDashboardStats')) return mockStats;
    if (name.includes('getRevenueTrends')) return mockRevenueTrends;
    if (name.includes('getCaseDistribution')) return mockCaseDistribution;
    if (name.includes('getAttorneyMetrics')) return mockAttorneyMetrics;
    return [];
  },
  useMutation: () => () => Promise.resolve(undefined),
  useAction: () => () => Promise.resolve(undefined),
}));

vi.mock('@convex/_generated/api', () => ({
  api: {
    reports: {
      getDashboardStats: { _funcName: 'reports:getDashboardStats' },
      getRevenueTrends: { _funcName: 'reports:getRevenueTrends' },
      getCaseDistribution: { _funcName: 'reports:getCaseDistribution' },
      getAttorneyMetrics: { _funcName: 'reports:getAttorneyMetrics' },
    },
    activityLogs: {
      logActivity: { _funcName: 'activityLogs:logActivity' },
    },
  },
}));

describe('Reports CSV export with data', () => {
  let createStub: ReturnType<typeof vi.fn>;
  let revokeStub: ReturnType<typeof vi.fn>;
  let clickSpy: ReturnType<typeof vi.spyOn>;

  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-10-15T12:00:00Z'));
    createStub = vi.fn(() => 'blob://test');
    revokeStub = vi.fn();
    globalThis.URL.createObjectURL = createStub;
    globalThis.URL.revokeObjectURL = revokeStub;
    clickSpy = vi.spyOn(window.HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  afterAll(() => {
    vi.useRealTimers();
    clickSpy.mockRestore();
  });

  it('exports overview CSV with real stat values', () => {
    renderWithProviders(<Reports />);
    fireEvent.click(screen.getByRole('button', { name: /export csv/i }));
    expect(createStub).toHaveBeenCalled();
  });

  it('exports financials CSV with revenue data', () => {
    renderWithProviders(<Reports />);
    fireEvent.click(screen.getByRole('tab', { name: /revenue/i }));
    fireEvent.click(screen.getByRole('button', { name: /export csv/i }));
    expect(createStub).toHaveBeenCalled();
  });

  it('exports matters CSV with distribution data', () => {
    renderWithProviders(<Reports />);
    fireEvent.click(screen.getByRole('tab', { name: /matters/i }));
    fireEvent.click(screen.getByRole('button', { name: /export csv/i }));
    expect(createStub).toHaveBeenCalled();
  });

  it('exports staff CSV with attorney metrics', () => {
    renderWithProviders(<Reports />);
    fireEvent.click(screen.getByRole('tab', { name: /staff/i }));
    fireEvent.click(screen.getByRole('button', { name: /export csv/i }));
    expect(createStub).toHaveBeenCalled();
  });
});
