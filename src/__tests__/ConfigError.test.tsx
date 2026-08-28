import { screen } from '@testing-library/react';
import { renderWithProviders as render } from '@/test-utils';
import ConfigError from '@/components/ConfigError';

vi.mock('@/lib/config', () => ({
  invalidConfig: { VITE_CLERK_PUBLISHABLE_KEY: true, VITE_CONVEX_URL: true },
  hasValidConfig: false,
}));

describe('ConfigError', () => {
  it('shows missing env vars when not set', () => {
    render(<ConfigError />);
    expect(screen.getByText(/Missing.*environment variables/i)).toBeInTheDocument();
    expect(screen.getByText(/VITE_CLERK_PUBLISHABLE_KEY/)).toBeInTheDocument();
    expect(screen.getByText(/VITE_CONVEX_URL/)).toBeInTheDocument();
  });
});
