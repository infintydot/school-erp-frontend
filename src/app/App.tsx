import { QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { AuthProvider } from '@/app/providers/AuthProvider';
import { TenantProvider } from '@/app/providers/TenantProvider';
import { ToastProvider } from '@/app/providers/ToastProvider';
import { appQueryClient } from '@/app/queryClient';
import { AppRouter } from '@/app/router';

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={appQueryClient}>
        <ToastProvider>
          <TenantProvider>
            <AuthProvider>
              <AppRouter />
            </AuthProvider>
          </TenantProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
