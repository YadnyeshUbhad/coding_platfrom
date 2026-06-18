import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './store/authStore';
import { AppRouter } from './router';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, retry: 1 },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppRouter />
        <Toaster 
          position="top-right" 
          toastOptions={{ 
            style: { 
              background: '#1a2236', 
              color: '#f1f5f9', 
              border: '1px solid #2a3550' 
            } 
          }} 
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
