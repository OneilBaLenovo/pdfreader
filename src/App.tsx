
import { Toaster } from 'sonner';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route } from 'react-router-dom';

import LibraryProvider from '@/components/features/LibraryProvider';
import StartupGate from '@/components/features/StartupGate';
import AppLayout from '@/components/layout/AppLayout';
import AnimatedRoutes from '@/components/layout/AnimatedRoutes';

import Home from '@/pages/Index';
import Library from '@/pages/Library';
import Browse from '@/pages/Browse';
import Bookmarks from '@/pages/Bookmarks';
import Settings from '@/pages/Settings';
import Reader from '@/pages/ReaderRoute';
import NotFound from '@/pages/NotFound';

const client = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <LibraryProvider>
          <StartupGate>
            <AppLayout>
              <AnimatedRoutes>
                <Route path="/" element={<Home />} />
                <Route path="/library" element={<Library />} />
                <Route path="/browse" element={<Browse />} />
                <Route path="/bookmarks" element={<Bookmarks />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/reader/:id" element={<Reader />} />
                <Route path="*" element={<NotFound />} />
              </AnimatedRoutes>
            </AppLayout>
          </StartupGate>

          <Toaster
            dir="rtl"
            position="top-center"
            closeButton
            toastOptions={{
              className: 'surface',
              style: {
                background: 'hsl(var(--card))',
                color: 'hsl(var(--foreground))',
                borderColor: 'hsl(var(--border))',
                fontFamily: '"Vazirmatn Variable", Tahoma, sans-serif',
              },
            }}
          />
        </LibraryProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
