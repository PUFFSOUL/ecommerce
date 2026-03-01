import { RouterProvider } from 'react-router';
import { router } from './routes';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useEffect, useState } from 'react';

// Loading component to show while validating session
function AuthLoadingScreen() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1E3A34] to-[#0F2E23] flex items-center justify-center">
      <div className="text-center animate-fade-in">
        <div className="mb-6 relative">
          {/* Spinning border */}
          <div className="w-16 h-16 mx-auto border-4 border-[#C8A97E]/30 border-t-[#C8A97E] rounded-full animate-spin"></div>
          {/* Pulsing inner circle */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-[#C8A97E]/20 rounded-full animate-pulse"></div>
        </div>
        <h2 className="text-2xl font-bold text-[#F2EFEA] mb-2 animate-pulse" style={{ fontFamily: 'Righteous, cursive' }}>
          Puff Soul
        </h2>
        <p className="text-[#7C9A87] animate-pulse">Restoring your session...</p>
        <div className="mt-4 flex justify-center space-x-1">
          <div className="w-2 h-2 bg-[#C8A97E] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-2 h-2 bg-[#C8A97E] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-2 h-2 bg-[#C8A97E] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
      </div>
    </div>
  );
}

// AppContent component that uses the auth context
function AppContent() {
  const [mounted, setMounted] = useState(false);
  
  // Ensure component is mounted before accessing context
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <AuthLoadingScreen />;
  }

  return <AppContentInner />;
}

// Separate component to use auth context after mount
function AppContentInner() {
  const { isAuthReady } = useAuth();

  // Show loading screen while validating stored session
  if (!isAuthReady) {
    return <AuthLoadingScreen />;
  }

  return <RouterProvider router={router} />;
}

// Main App component - entry point
export default function App() {
  return (
    <AuthProvider>
      <AppContent />
      <Toaster position="top-right" richColors />
    </AuthProvider>
  );
}