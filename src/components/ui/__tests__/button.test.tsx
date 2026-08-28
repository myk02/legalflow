import { screen } from '@testing-library/react';
import { renderWithProviders as render } from '@/test-utils';
import userEvent from '@testing-library/user-event';
import { Button } from '@/components/ui/button';

describe('Button', () => {
  it('renders children', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
  });

  it('applies size and variant classes', () => {
    render(<Button size="lg" variant="outline">Go</Button>);
    const btn = screen.getByRole('button', { name: /go/i });
    expect(btn.className).toMatch(/h-7/);
    expect(btn.className).toMatch(/border/);
  });

  it('handles clicks', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Tap</Button>);
    await user.click(screen.getByRole('button', { name: /tap/i }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
