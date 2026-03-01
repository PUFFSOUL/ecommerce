import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiCall } from '../../lib/supabase';
import { toast } from 'sonner';

/**
 * AUTOMATIC SESSION PERSISTENCE & AUTO-LOGIN SYSTEM
 * 
 * This authentication context implements a sophisticated session management system that:
 * 
 * 1. **Saves JWT to localStorage on login** - Session tokens are persisted to the user's device
 * 2. **Validates token on app startup** - Checks if stored token is still valid when app loads
 * 3. **Auto-logs in users** - If token is valid, user is automatically logged in
 * 4. **Shows loading screen** - Displays a loading state during validation
 * 5. **Clears invalid sessions** - Removes expired/invalid tokens automatically
 * 6. **User-friendly notifications** - Shows welcome messages and expiration notices
 * 
 * FLOW:
 * App loads → Check localStorage for token → Validate with server → Auto-login or clear → Show app
 */

interface User {
  id: string;
  email: string;
  name?: string;
  loyaltyPoints?: number;
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  login: (token: string, userData: User, refreshToken?: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
  updateUser: (updates: Partial<User>) => void;
  refreshAccessToken: () => Promise<string | null>;
  isAuthReady: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user');
    console.log('🔄 AuthProvider initializing - User from localStorage:', saved);
    return saved ? JSON.parse(saved) : null;
  });

  const [accessToken, setAccessToken] = useState<string | null>(() => {
    const token = localStorage.getItem('accessToken');
    console.log('🔄 AuthProvider initializing - Token from localStorage:', token ? token.substring(0, 50) + '...' : 'null');
    return token;
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const hasToken = !!localStorage.getItem('accessToken');
    console.log('🔄 AuthProvider initializing - isAuthenticated:', hasToken);
    return hasToken;
  });

  const [isAuthReady, setIsAuthReady] = useState(false); // Changed to false - validation needed

  const logout = () => {
    console.log('🚪 User manually logged out - Clearing session');
    setAccessToken(null);
    setUser(null);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
  };

  // Validate stored token on startup
  useEffect(() => {
    async function validateStoredToken() {
      const storedToken = localStorage.getItem('accessToken');
      const storedUser = localStorage.getItem('user');
      
      if (!storedToken || !storedUser) {
        console.log('✅ No stored session - Auth ready');
        setIsAuthReady(true);
        return;
      }
      
      console.log('🔍 Validating stored session token...');
      
      try {
        // Validate the token by making a test API call
        const response = await apiCall('/customer/validate-session', {
          method: 'POST',
          headers: {
            'X-Customer-Token': storedToken,
          },
        });
        
        if (response.valid) {
          console.log('✅ Stored session is valid - User auto-logged in');
          // Token is valid, update user data if it's fresher from server
          if (response.user) {
            const updatedUser = { ...JSON.parse(storedUser), ...response.user };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
            
            // Show welcome back message
            toast.success(`Welcome back, ${updatedUser.name || updatedUser.email}! 🎉`, {
              description: 'Your session has been restored',
              duration: 3000,
            });
          }
          setIsAuthenticated(true);
        } else {
          console.log('❌ Stored session is invalid - Clearing session');
          // Token is invalid, clear everything
          logout();
          toast.info('Your session has expired. Please log in again.', {
            duration: 4000,
          });
        }
      } catch (error) {
        console.log('⚠️ Error validating session - Clearing session:', error);
        // If validation fails, clear the session
        logout();
      } finally {
        setIsAuthReady(true);
      }
    }
    
    validateStoredToken();
  }, []);

  const login = (accessToken: string, userData: any, refreshToken?: string) => {
    console.log('========================================');
    console.log('AUTH CONTEXT - LOGIN CALLED');
    console.log('Access token (first 50 chars):', accessToken?.substring(0, 50) + '...');
    console.log('User data:', userData);
    console.log('Session will persist indefinitely until manual logout');
    console.log('========================================');
    
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('user', JSON.stringify(userData));
    
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
      console.log('✅ Stored refresh token');
    }
    
    setUser(userData);
    setAccessToken(accessToken);
    setIsAuthenticated(true);
    
    console.log('✅ Session created - Will persist until manual logout');
  };

  const updateUser = (updates: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  // Keep this function for compatibility but it won't auto-logout on failure
  const refreshAccessToken = async (): Promise<string | null> => {
    console.log('🔄 Token refresh requested (but not required for session persistence)');
    const refreshToken = localStorage.getItem('refreshToken');
    
    if (!refreshToken) {
      console.log('⚠️ No refresh token, but session will persist anyway');
      // Don't logout - just return the existing token
      return accessToken;
    }

    try {
      const { createClient } = await import('@supabase/supabase-js');
      const { projectId, publicAnonKey } = await import('/utils/supabase/info');
      
      const supabase = createClient(
        `https://${projectId}.supabase.co`,
        publicAnonKey
      );

      const { data, error } = await supabase.auth.refreshSession({ refresh_token: refreshToken });

      if (error) {
        console.log('⚠️ Token refresh failed, but session will persist anyway');
        // Don't logout - just return existing token
        return accessToken;
      }

      if (data?.session?.access_token) {
        console.log('✅ Token refreshed successfully');
        const newAccessToken = data.session.access_token;
        const newRefreshToken = data.session.refresh_token;
        
        localStorage.setItem('accessToken', newAccessToken);
        if (newRefreshToken) {
          localStorage.setItem('refreshToken', newRefreshToken);
        }
        setAccessToken(newAccessToken);
        
        return newAccessToken;
      }

      // Don't logout - just return existing token
      return accessToken;
    } catch (error) {
      console.log('⚠️ Exception during token refresh, but session will persist anyway');
      // Don't logout - just return existing token
      return accessToken;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        login,
        logout,
        isAuthenticated,
        updateUser,
        refreshAccessToken,
        isAuthReady,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    // During hot module reloading, this can be called before provider is ready
    // Log the error but provide a more graceful fallback
    console.error('useAuth called outside of AuthProvider - this may be due to hot module reloading');
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}