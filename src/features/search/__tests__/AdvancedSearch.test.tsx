import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdvancedSearch } from '../AdvancedSearch';

// Mock Clerk useUser
vi.mock('@clerk/clerk-react', () => ({
  useUser: () => ({ user: null }),
}));

// Mock convex useQuery
vi.mock('convex/react', () => ({
  useQuery: () => [],
}));

// Mock convex api import tree to satisfy import resolution
vi.mock('../../../../convex/_generated/api', () => ({
  api: { search: { globalSearch: vi.fn() } },
}));

describe('AdvancedSearch', () => {
  it('renders heading and prompt when query length < 2', () => {
    render(
      <MemoryRouter>
        <AdvancedSearch />
      </MemoryRouter>
    );

    expect(screen.getByText('Search')).toBeInTheDocument();
  });
});
