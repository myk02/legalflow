import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProfileStatusBadge } from "../ProfileStatusBadge";

const mockUseAuth = vi.fn();
const mockUseQuery = vi.fn();

vi.mock("convex/react", () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
  ConvexProvider: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock("@clerk/clerk-react", () => ({
  ClerkProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => mockUseAuth(),
}));

describe("ProfileStatusBadge", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("renders nothing while loading or signed out", () => {
    mockUseAuth.mockReturnValue({ userId: null });
    mockUseQuery.mockReturnValue(undefined);

    const { container } = render(<ProfileStatusBadge />);

    expect(container).toBeEmptyDOMElement();
  });

  it("shows Free Trial when trial active and no subscription", () => {
    mockUseAuth.mockReturnValue({ userId: "u_123" });
    mockUseQuery.mockReturnValue({ isTrialActive: true, subscriptionStatus: "inactive" });

    render(<ProfileStatusBadge />);

    const els = screen.getAllByText(/Free Trial|Trial/i);
    expect(els.length).toBeGreaterThan(0);
  });

  it("shows Premium when subscription active", () => {
    mockUseAuth.mockReturnValue({ userId: "u_123" });
    mockUseQuery.mockReturnValue({ isTrialActive: false, subscriptionStatus: "active" });

    render(<ProfileStatusBadge />);

    const els = screen.getAllByText(/Premium|Pro/i);
    expect(els.length).toBeGreaterThan(0);
  });

  it("shows Expired if neither trial nor subscription", () => {
    mockUseAuth.mockReturnValue({ userId: "u_123" });
    mockUseQuery.mockReturnValue({ isTrialActive: false, subscriptionStatus: "canceled" });

    render(<ProfileStatusBadge />);

    const els = screen.getAllByText(/Expired/i);
    expect(els.length).toBeGreaterThan(0);
  });
});
