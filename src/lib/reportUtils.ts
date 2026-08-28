import { format } from "date-fns";
import type { Doc } from "@convex/_generated/dataModel";

// Export utilities for different formats
export const exportUtils = {
  // CSV Export
  exportToCSV: <T extends Record<string, unknown>>(data: T[], filename: string, headers?: (keyof T | string)[]) => {
    if ((!data || data.length === 0) && (!headers || headers.length === 0)) return;
    
    const cols = (headers && headers.length > 0) ? headers : Object.keys((data && data[0]) || {});
    const csvContent = [
      cols.join(','),
      ...data.map(row => 
        cols.map((header) => { const key = String(header);
          const raw = (row as Record<string, unknown>)?.[key];
          const value = raw === null || raw === undefined ? '' : String(raw);
          // Escape quotes and wrap in quotes if contains comma
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',')
      )
    ].join('\n');
    
    downloadFile(csvContent, filename, 'text/csv');
  },

  exportToPDF: async (_elementId: string, _filename: string) => {
    window.print();
  },

  // Excel Export (basic CSV that Excel can open)
  exportToExcel: <T extends Record<string, unknown>>(data: T[], filename: string) => {
    const ensured = filename.endsWith('.xlsx') ? filename : filename.replace(/\.csv$/i, '.xlsx');
    exportUtils.exportToCSV<T>(data, ensured);
  }
};

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Calculate period-over-period metrics
export function calculatePeriodComparison(
  currentData: any[],
  previousData: any[],
  metric: (data: any[]) => number
) {
  const current = metric(currentData);
  const previous = metric(previousData);
  const change = previous > 0 ? ((current - previous) / previous) * 100 : 0;
  
  return { current, previous, change };
}

// Calculate revenue metrics
export function calculateRevenueMetrics(
  invoices: Doc<"invoices">[] | undefined,
  startDate: number,
  endDate: number
) {
  if (!invoices) return { total: 0, paid: 0, outstanding: 0, overdue: 0 };
  
  const filtered = invoices.filter(
    inv => inv.issueDate >= startDate && inv.issueDate <= endDate
  );
  
  const paid = filtered
    .filter(inv => inv.status === 'paid')
    .reduce((sum, inv) => sum + inv.total, 0);
  
  const outstanding = filtered
    .filter(inv => inv.status === 'sent' || inv.status === 'overdue')
    .reduce((sum, inv) => sum + inv.total, 0);
  
  const overdue = filtered
    .filter(inv => inv.status === 'overdue')
    .reduce((sum, inv) => sum + inv.total, 0);
  
  return {
    total: paid + outstanding,
    paid,
    outstanding,
    overdue
  };
}

// Calculate billable hours
export function calculateBillableHours(
  timeEntries: Doc<"timeEntries">[] | undefined,
  startDate: number,
  endDate: number
) {
  if (!timeEntries) return { hours: 0, amount: 0, avgRate: 0 };
  
  const filtered = timeEntries.filter(
    entry => entry.date >= startDate && entry.date <= endDate
  );
  
  const hours = filtered.reduce((sum, entry) => sum + entry.duration / 60, 0);
  const amount = filtered.reduce(
    (sum, entry) => sum + (entry.duration / 60) * entry.billableRate,
    0
  );
  const avgRate = hours > 0 ? amount / hours : 0;
  
  return { hours, amount, avgRate };
}

// Calculate realization rate
export function calculateRealizationRate(
  invoices: Doc<"invoices">[] | undefined,
  timeEntries: Doc<"timeEntries">[] | undefined,
  startDate: number,
  endDate: number
) {
  if (!invoices || !timeEntries) return 0;
  
  const billed = timeEntries
    .filter(entry => entry.date >= startDate && entry.date <= endDate)
    .reduce((sum, entry) => sum + (entry.duration / 60) * entry.billableRate, 0);
  
  const collected = invoices
    .filter(inv => inv.status === 'paid' && inv.paidDate && inv.paidDate >= startDate && inv.paidDate <= endDate)
    .reduce((sum, inv) => sum + inv.total, 0);
  
  return billed > 0 ? (collected / billed) * 100 : 0;
}

// Calculate matter profitability
export function calculateMatterProfitability(
  matters: Doc<"matters">[] | undefined,
  invoices: Doc<"invoices">[] | undefined,
  timeEntries: Doc<"timeEntries">[] | undefined
) {
  if (!matters || !invoices || !timeEntries) return [];
  
  return matters.map(matter => {
    const revenue = invoices
      .filter(inv => inv.matterId === matter._id && inv.status === 'paid')
      .reduce((sum, inv) => sum + inv.total, 0);
    
    const hours = timeEntries
      .filter(entry => entry.matterId === matter._id)
      .reduce((sum, entry) => sum + entry.duration / 60, 0);
    
    const rate = hours > 0 ? revenue / hours : 0;
    
    return {
      id: matter._id,
      title: matter.title,
      practiceArea: matter.practiceArea || 'Other',
      revenue,
      hours,
      rate
    };
  }).filter(m => m.revenue > 0 || m.hours > 0);
}

// Generate forecast data
export function generateForecastData(
  historicalData: Array<{ date: string; revenue: number }>,
  periodsAhead: number = 3
) {
  if (historicalData.length < 3) return [];
  
  // Simple moving average forecast
  const recentData = historicalData.slice(-6);
  const avgRevenue = recentData.reduce((sum, d) => sum + d.revenue, 0) / recentData.length;
  
  // Calculate trend
  const firstHalf = recentData.slice(0, 3).reduce((sum, d) => sum + d.revenue, 0) / 3;
  const secondHalf = recentData.slice(3).reduce((sum, d) => sum + d.revenue, 0) / 3;
  const trend = (secondHalf - firstHalf) / firstHalf;
  
  // Generate forecast
  const forecast = [];
  for (let i = 1; i <= periodsAhead; i++) {
    const forecastValue = avgRevenue * (1 + trend * i * 0.5);
    const stdDev = calculateStdDev(recentData.map(d => d.revenue));
    
    forecast.push({
      date: format(new Date(new Date().setMonth(new Date().getMonth() + i)), 'MMM yyyy'),
      forecast: Math.round(forecastValue),
      lower: Math.round(forecastValue - stdDev),
      upper: Math.round(forecastValue + stdDev)
    });
  }
  
  return forecast;
}

// Calculate standard deviation
function calculateStdDev(values: number[]) {
  const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
  const squareDiffs = values.map(v => Math.pow(v - avg, 2));
  const avgSquareDiff = squareDiffs.reduce((sum, v) => sum + v, 0) / values.length;
  return Math.sqrt(avgSquareDiff);
}

// Format currency
export function formatCurrency(value: number, currency: string = 'KES') {
  return `${currency} ${value.toLocaleString()}`;
}

// Format hours
export function formatHours(hours: number) {
  return `${hours.toFixed(1)}h`;
}

// Format percentage
export function formatPercentage(value: number) {
  return `${value.toFixed(1)}%`;
}

// Get unique values from array
export function getUniqueValues<T>(array: T[], key: keyof T): string[] {
  return Array.from(new Set(array.map(item => String(item[key])))).filter(Boolean);
}

// Filter data by multiple criteria
export function filterData<T>(
  data: T[],
  filters: {
    dateRange?: { start: number; end: number };
    practiceAreas?: string[];
    attorneys?: string[];
    status?: string[];
  },
  dateKey: keyof T = 'date' as keyof T,
  practiceAreaKey: keyof T = 'practiceArea' as keyof T,
  attorneyKey: keyof T = 'attorneyId' as keyof T,
  statusKey: keyof T = 'status' as keyof T
) {
  return data.filter(item => {
    // Date filter
    if (filters.dateRange) {
      const itemDate = item[dateKey] as unknown as number;
      if (itemDate < filters.dateRange.start || itemDate > filters.dateRange.end) {
        return false;
      }
    }
    
    // Practice area filter
    if (filters.practiceAreas && filters.practiceAreas.length > 0) {
      const itemArea = String(item[practiceAreaKey]);
      if (!filters.practiceAreas.includes(itemArea)) return false;
    }
    
    // Attorney filter
    if (filters.attorneys && filters.attorneys.length > 0) {
      const itemAttorney = String(item[attorneyKey]);
      if (!filters.attorneys.includes(itemAttorney)) return false;
    }
    
    // Status filter
    if (filters.status && filters.status.length > 0) {
      const itemStatus = String(item[statusKey]);
      if (!filters.status.includes(itemStatus)) return false;
    }
    
    return true;
  });
}
