import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/clerk-react';

type ProvidersProps = { children?: React.ReactNode };
function Providers({ children }: ProvidersProps) {
  return (
    <ClerkProvider publishableKey="pk_test_Y2xlcmsuZXhhbXBsZS5jb20k">
      <MemoryRouter>
        {children}
      </MemoryRouter>
    </ClerkProvider>
  );
}

export function renderWithProviders(ui: React.ReactElement, initialRoute?: string) {
  if (!initialRoute) {
    return render(ui, { wrapper: Providers as React.ComponentType });
  }
  return render(
    <ClerkProvider publishableKey="pk_test_Y2xlcmsuZXhhbXBsZS5jb20k">
      <MemoryRouter initialEntries={[initialRoute]}>
        {ui}
      </MemoryRouter>
    </ClerkProvider>
  );
}
