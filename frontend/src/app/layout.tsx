'use client';
import './globals.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { useEffect } from 'react';
import { useAuthStore } from '@/lib/store';
import { useSocket } from '@/lib/socket';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30000 } } });

function SocketProvider({ children }: { children: React.ReactNode }) {
  const { token, loadFromStorage } = useAuthStore();
  useSocket(token);
  useEffect(() => { loadFromStorage(); }, []);
  return <>{children}</>;
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <title>ViraGuard — Outbreak Care Platform</title>
        <meta name="description" content="Remote outbreak monitoring and quarantine support platform" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🧬</text></svg>" />
      </head>
      <body>
        <QueryClientProvider client={queryClient}>
          <SocketProvider>
            {children}
            <Toaster
              position="top-right"
              toastOptions={{
                style: { background: '#1e2d42', color: '#e8f0fe', border: '1px solid #2a3f5a' },
                success: { iconTheme: { primary: '#2ed573', secondary: '#0a1a10' } },
                error: { iconTheme: { primary: '#ff4757', secondary: '#1a0808' } },
              }}
            />
          </SocketProvider>
        </QueryClientProvider>
      </body>
    </html>
  );
}
