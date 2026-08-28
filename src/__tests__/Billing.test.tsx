import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithProviders } from '@/test-utils';
import BillingPage from '@/features/billing/BillingPage';
import { InvoicesTab } from '@/features/billing/components/InvoicesTab';

// Mock UI components that might cause issues in testing
vi.mock('@/components/ui/animated-background', () => ({ GridBackground: () => <div data-testid="GridBg" /> }));
vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        h1: ({ children, ...props }: any) => <h1 {...props}>{children}</h1>,
    },
    MotionConfig: ({ children }: any) => <>{children}</>,
    AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock Data
const mockInvoices = [
    {
        _id: 'inv1',
        invoiceNumber: 'INV-001',
        clientName: 'Client A',
        amount: 1500,
        total: 1500,
        status: 'draft',
        issueDate: 1730000000000,
        dueDate: 1731000000000,
    },
    {
        _id: 'inv2',
        invoiceNumber: 'INV-002',
        clientName: 'Client B',
        amount: 2500,
        total: 2500,
        status: 'sent',
        issueDate: 1729000000000,
        dueDate: 1730000000000,
    },
    {
        _id: 'inv3',
        invoiceNumber: 'INV-003',
        clientName: 'Client C',
        amount: 3500,
        total: 3500,
        status: 'overdue',
        issueDate: 1728000000000,
        dueDate: 1729000000000,
    },
];

// Mock Convex
const mockMutations = {
    createInvoice: vi.fn(),
    updateTimeEntry: vi.fn(),
    sendInvoiceEmail: vi.fn(),
    markPaid: vi.fn(),
    manualSendAndLog: vi.fn().mockResolvedValue({ communicationLogId: 'log1' }),
};

vi.mock('convex/react', () => ({
    useQuery: (query: any) => {
        // Basic router for queries
        if (query?._funcName && typeof query._funcName === 'string') {
            const funcName = query._funcName;
            if (funcName.includes('invoices:list')) return mockInvoices;
            if (funcName.includes('clients:list')) return [];
            if (funcName.includes('timeEntries:list')) return [];
            if (funcName.includes('trustAccounts:summary')) return { totalBalance: 0 };
            if (funcName.includes('billingSummary:get')) return null;
        }
        return [];
    },
    useMutation: (mutation: any) => {
        const name = mutation?._funcName && typeof mutation._funcName === 'string'
            ? mutation._funcName.split(':').pop()
            : 'unknown';
        return mockMutations[name as keyof typeof mockMutations] || vi.fn();
    },
    useAction: (action: any) => {
        const name = action?._funcName && typeof action._funcName === 'string'
            ? action._funcName.split(':').pop()
            : 'unknown';
        return mockMutations[name as keyof typeof mockMutations] || vi.fn();
    },
}));

// Also mock the api object directly since it's imported in the component
vi.mock('../../convex/_generated/api', () => ({
    api: {
        invoices: {
            list: { _funcName: 'invoices:list' },
            create: { _funcName: 'invoices:create' },
            sendInvoiceEmail: { _funcName: 'invoices:sendInvoiceEmail' },
            markPaid: { _funcName: 'invoices:markPaid' },
            getTotals: { _funcName: 'invoices:getTotals' },
        },
        clients: {
            list: { _funcName: 'clients:list' },
        },
        matters: {
            getAll: { _funcName: 'matters:getAll' },
        },
        timeEntries: {
            list: { _funcName: 'timeEntries:list' },
            getUnbilled: { _funcName: 'timeEntries:getUnbilled' },
            update: { _funcName: 'timeEntries:update' },
        },
        activityLogs: {
            logActivity: { _funcName: 'activityLogs:logActivity' },
        },
        email: {
            actions: {
                manualSendAndLog: { _funcName: 'email:actions:manualSendAndLog' },
            },
        },
        payments: {
            list: { _funcName: 'payments:list' },
        },
        trustAccounts: {
            summary: { _funcName: 'trustAccounts:summary' },
        },
        paymentMethods: {
            listPaymentMethods: { _funcName: 'paymentMethods:listPaymentMethods' },
        },
        billingSummary: {
            get: { _funcName: 'billingSummary:get' },
            update: { _funcName: 'billingSummary:update' },
        },
    },
}));

describe('Billing Module', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the billing dashboard header', () => {
        renderWithProviders(<BillingPage />);
        expect(screen.getByText('Billing')).toBeInTheDocument();
    });

    it('renders payments tab when ?tab=payments is set', () => {
        renderWithProviders(<BillingPage />, '/billing?tab=payments');
        expect(screen.getByText('No payments recorded')).toBeInTheDocument();
    });

    it('defaults to the overview tab with the aging report visible', () => {
        renderWithProviders(<BillingPage />);
        expect(screen.getByText('Receivables aging')).toBeInTheDocument();
    });

    it('renders list of invoices', () => {
        renderWithProviders(
            <InvoicesTab
                invoices={mockInvoices as any}
                paymentMethods={[]}
                getClientName={() => 'Test Client'}
                getClientById={() => undefined}
                onSendInvoice={vi.fn()}
                onUpdatePaymentMethods={vi.fn()}
                onMarkPaid={vi.fn()}
                onSendReminder={vi.fn()}
            />
        );
        expect(screen.getByText('INV-001')).toBeInTheDocument();
    });
});
