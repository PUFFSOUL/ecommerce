import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { LogIn, AlertCircle, User, ChevronDown, X } from 'lucide-react';
import { apiCall } from '../../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';

interface SavedAccount {
  email: string;
  name?: string;
  lastLogin: string;
}

export default function CustomerLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [creatingTest, setCreatingTest] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string>('');
  const [rememberMe, setRememberMe] = useState(true); // Default to true
  const [showSavedAccounts, setShowSavedAccounts] = useState(false);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);
  const { login } = useAuth();
  const navigate = useNavigate();

  // Load saved accounts on component mount
  useEffect(() => {
    loadSavedAccounts();
  }, []);

  // Show helpful toast on first visit if no saved accounts
  useEffect(() => {
    if (savedAccounts.length === 0 && !localStorage.getItem('puff_login_tip_shown')) {
      toast.info('💡 Tip: Enable "Remember Me" for quick login next time!', { duration: 5000 });
      localStorage.setItem('puff_login_tip_shown', 'true');
    }
  }, [savedAccounts]);

  function loadSavedAccounts() {
    const saved = localStorage.getItem('puff_saved_accounts');
    if (saved) {
      try {
        const accounts: SavedAccount[] = JSON.parse(saved);
        setSavedAccounts(accounts);
        
        // Auto-populate with most recent account
        if (accounts.length > 0 && !email) {
          const mostRecent = accounts[0];
          setEmail(mostRecent.email);
          setRememberMe(true);
        }
      } catch (e) {
        console.error('Error loading saved accounts:', e);
      }
    }
  }

  function saveAccountToList(email: string, name?: string) {
    if (!rememberMe) return;

    // Load existing saved accounts
    const saved = localStorage.getItem('puff_saved_accounts');
    let accounts: SavedAccount[] = [];
    
    if (saved) {
      try {
        accounts = JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing saved accounts:', e);
      }
    }

    // Remove this email if it already exists (we'll re-add it at the top)
    accounts = accounts.filter(acc => acc.email !== email);

    // Add to the beginning of the list
    accounts.unshift({
      email,
      name,
      lastLogin: new Date().toISOString()
    });

    // Keep only the 5 most recent accounts
    accounts = accounts.slice(0, 5);

    // Save back to localStorage
    localStorage.setItem('puff_saved_accounts', JSON.stringify(accounts));
    setSavedAccounts(accounts);
    
    console.log('💾 Saved account to list:', email);
  }

  function selectSavedAccount(account: SavedAccount) {
    setEmail(account.email);
    setShowSavedAccounts(false);
    setRememberMe(true);
    toast.success(`Selected ${account.email}`);
  }

  function removeSavedAccount(emailToRemove: string, e: React.MouseEvent) {
    e.stopPropagation();
    
    const updatedAccounts = savedAccounts.filter(acc => acc.email !== emailToRemove);
    localStorage.setItem('puff_saved_accounts', JSON.stringify(updatedAccounts));
    setSavedAccounts(updatedAccounts);
    
    toast.success('Account removed from saved list');
  }

  async function createTestAccount() {
    setCreatingTest(true);
    setDebugInfo('');

    try {
      console.log('🧪 Creating test account...');
      setDebugInfo('Creating test account...');

      // First, try to create the account
      const signupResponse = await apiCall('/customer/signup', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Test User',
          email: 'test@puffsoul.com',
          password: 'testpass123',
        }),
      });

      console.log('Signup response:', signupResponse);
      setDebugInfo('Test account created! You can now log in.');
      toast.success('Test account created! Email: test@puffsoul.com, Password: testpass123');
      
      // Auto-fill the form
      setEmail('test@puffsoul.com');
      setPassword('testpass123');
    } catch (error: any) {
      console.error('Test account creation error:', error);
      
      // If account already exists, that's fine - just auto-fill the form
      if (error.message?.includes('already exists') || error.message?.includes('already been registered')) {
        setDebugInfo('ℹ️ Test account already exists. Credentials auto-filled - ready to login!');
        toast.success('Test account already exists! You can log in now.');
        setEmail('test@puffsoul.com');
        setPassword('testpass123');
      } else {
        setDebugInfo(`ERROR creating test account: ${error.message}`);
        toast.error('Failed to create test account: ' + error.message);
      }
    } finally {
      setCreatingTest(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setDebugInfo('');

    try {
      console.log('🔐 Attempting customer login for:', email);
      setDebugInfo('Step 1: Sending login request to server...');
      
      const startTime = Date.now();
      const data = await apiCall('/customer/signin', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const endTime = Date.now();
      const elapsed = endTime - startTime;

      console.log('✅ Login response received in', elapsed, 'ms');
      console.log('Response data:', data);
      setDebugInfo(`Step 2: Response received from server (${elapsed}ms)`);

      // Validate response structure
      if (!data) {
        console.error('❌ No data in response');
        setDebugInfo('ERROR: No data received from server');
        throw new Error('No response from server');
      }

      if (!data.accessToken) {
        console.error('❌ No access token in response:', data);
        setDebugInfo('ERROR: No access token in response');
        throw new Error('Invalid server response: missing access token');
      }

      if (!data.user) {
        console.error('❌ No user data in response:', data);
        setDebugInfo('ERROR: No user data in response');
        throw new Error('Invalid server response: missing user data');
      }

      console.log('✅ Login successful, storing credentials...');
      console.log('Refresh token received:', !!data.refreshToken);
      setDebugInfo('Step 3: Storing credentials...');
      
      // Store credentials including refresh token
      login(data.accessToken, data.user, data.refreshToken);
      
      // Save account to remembered list if "Remember Me" is checked
      if (rememberMe) {
        saveAccountToList(email, data.user.name);
      }
      
      // Immediately verify what was stored
      console.log('🔍 Verifying storage immediately after login:');
      const storedToken = localStorage.getItem('accessToken');
      const storedRefreshToken = localStorage.getItem('refreshToken');
      const storedUser = localStorage.getItem('user');
      console.log('  Stored token exists?', !!storedToken);
      console.log('  Stored refresh token exists?', !!storedRefreshToken);
      console.log('  Stored token (first 50 chars):', storedToken ? storedToken.substring(0, 50) + '...' : 'null');
      console.log('  Stored token is JWT?', storedToken ? storedToken.startsWith('eyJ') : false);
      console.log('  Stored user:', storedUser);
      console.log('  Token matches what we received?', storedToken === data.accessToken);
      
      setDebugInfo('Step 4: Redirecting to dashboard...');
      toast.success('Welcome back!', {
        description: 'Your session has been saved. You\'ll be automatically logged in next time!',
        duration: 3000,
      });
      
      console.log('🚀 Navigating to dashboard immediately...');
      navigate('/customer/dashboard');
    } catch (error: any) {
      console.error('❌ Login error details:', {
        message: error.message,
        name: error.name,
        stack: error.stack,
      });
      
      // Provide helpful error messages
      let errorMessage = error.message || 'Login failed. Please try again.';
      let debugMessage = `ERROR: ${error.message}`;
      
      if (error.message.includes('timeout')) {
        errorMessage = 'Login is taking too long. Please check your connection and try again.';
        debugMessage = 'ERROR: Request timeout. Server is not responding in time.';
      } else if (error.message.includes('Invalid login credentials') || error.message.includes('Invalid email or password')) {
        errorMessage = 'Account not found. Please sign up first or create a test account.';
        debugMessage = 'ERROR: Account does not exist. Click "Create Test Account" or sign up.';
      } else if (error.message.includes('Network error') || error.message.includes('Failed to fetch')) {
        errorMessage = 'Network error. Please check your internet connection.';
        debugMessage = 'ERROR: Cannot reach server. Check internet connection.';
      }
      
      setDebugInfo(debugMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#121212] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-[#0F2E23] rounded-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-[#F4F4F4] mb-2">Welcome Back</h1>
          <p className="text-[#7C9A87]">Sign in to your Puff Soul account</p>
          
          {/* Quick Test Account Info */}
          <div className="mt-4 p-3 bg-[#121212]/50 rounded border border-[#7C9A87]/20">
            <p className="text-xs text-[#7C9A87] mb-1">Testing? Create an account first or use:</p>
            <p className="text-xs text-[#E3C77A] font-mono">test@puffsoul.com / testpass123</p>
          </div>
        </div>

        {/* Saved Accounts Dropdown */}
        {savedAccounts.length > 0 && (
          <div className="mb-6 relative">
            <button
              type="button"
              onClick={() => setShowSavedAccounts(!showSavedAccounts)}
              className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 hover:border-[#E3C77A] transition flex items-center justify-between group animate-pulse-slow"
            >
              <div className="flex items-center space-x-2">
                <User className="w-5 h-5 text-[#7C9A87] group-hover:text-[#E3C77A] transition" />
                <span className="text-sm">
                  {savedAccounts.length} saved account{savedAccounts.length !== 1 ? 's' : ''} - Quick Login
                </span>
              </div>
              <ChevronDown className={`w-5 h-5 transition-transform ${showSavedAccounts ? 'rotate-180' : ''}`} />
            </button>

            {showSavedAccounts && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-[#121212] border border-[#7C9A87]/30 rounded-lg overflow-hidden shadow-xl z-10 max-h-64 overflow-y-auto">
                {savedAccounts.map((account, index) => (
                  <div
                    key={index}
                    onClick={() => selectSavedAccount(account)}
                    className="px-4 py-3 hover:bg-[#0F2E23] transition cursor-pointer border-b border-[#7C9A87]/20 last:border-b-0 flex items-center justify-between group"
                  >
                    <div className="flex-1">
                      <div className="text-[#F4F4F4] text-sm font-semibold">{account.email}</div>
                      {account.name && (
                        <div className="text-[#7C9A87] text-xs">{account.name}</div>
                      )}
                      <div className="text-[#7C9A87] text-xs">
                        Last login: {new Date(account.lastLogin).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      onClick={(e) => removeSavedAccount(account.email, e)}
                      className="opacity-0 group-hover:opacity-100 transition p-2 hover:bg-red-500/20 rounded ml-2"
                      title="Remove from saved accounts"
                    >
                      <X className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-[#F4F4F4] mb-2">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
              placeholder="your@email.com"
            />
          </div>

          <div>
            <label className="block text-[#F4F4F4] mb-2">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
              placeholder="••••••••"
            />
          </div>

          {/* Remember Me Checkbox */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="rememberMe"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 bg-[#121212] border-[#7C9A87] text-[#E3C77A] rounded focus:ring-[#E3C77A]"
            />
            <label htmlFor="rememberMe" className="ml-2 text-sm text-[#F4F4F4] cursor-pointer">
              Remember me for faster login
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#E3C77A] text-[#0F2E23] py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            <LogIn className="w-5 h-5" />
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        {/* Create Test Account Button */}
        <div className="mt-4">
          <button
            type="button"
            onClick={createTestAccount}
            disabled={creatingTest}
            className="w-full bg-[#7C9A87] text-[#0F2E23] py-2 rounded-lg font-semibold hover:bg-[#6a8575] transition disabled:opacity-50 text-sm"
          >
            {creatingTest ? 'Creating Test Account...' : '🧪 Create & Auto-Login Test Account'}
          </button>
          <p className="text-xs text-[#7C9A87] mt-2 text-center">
            This will create test@puffsoul.com and fill the form
          </p>
        </div>

        <p className="text-center text-[#7C9A87] mt-6">
          Don't have an account?{' '}
          <Link to="/customer/signup" className="text-[#E3C77A] hover:underline">
            Sign up
          </Link>
        </p>

        {/* Debug Info Panel */}
        {debugInfo && (
          <div className={`mt-4 p-4 rounded-lg border ${
            debugInfo.startsWith('ERROR') 
              ? 'bg-red-900/20 border-red-500/50' 
              : 'bg-blue-900/20 border-blue-500/50'
          }`}>
            <div className="flex items-start gap-2">
              <AlertCircle className={`w-5 h-5 mt-0.5 ${
                debugInfo.startsWith('ERROR') ? 'text-red-400' : 'text-blue-400'
              }`} />
              <div>
                <p className={`text-sm font-semibold ${
                  debugInfo.startsWith('ERROR') ? 'text-red-300' : 'text-blue-300'
                }`}>
                  {debugInfo.startsWith('ERROR') ? 'Error Details' : 'Debug Info'}
                </p>
                <p className="text-sm text-[#F4F4F4] mt-1 font-mono">
                  {debugInfo}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}