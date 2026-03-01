import { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { Lock, Shield, Sparkles, Activity } from 'lucide-react';
import { API_BASE_URL } from '../../../lib/supabase';
import { publicAnonKey } from '/utils/supabase/info';
import { toast } from 'sonner';
import { motion } from 'motion/react';

export default function AdminLogin() {
  const [masterPassword, setMasterPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showEmailLogin, setShowEmailLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  async function testConnection() {
    try {
      console.log('Testing API connection...');
      console.log('API Base URL:', API_BASE_URL);
      
      const response = await fetch(`${API_BASE_URL}/health`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });
      const data = await response.json();
      
      console.log('Health check response:', data);
      
      if (data.status === 'ok') {
        toast.success('✅ Server connection successful!');
      } else {
        toast.error('❌ Server responded but with unexpected status');
      }
    } catch (error) {
      console.error('Connection test failed:', error);
      toast.error('❌ Cannot connect to server: ' + error);
    }
  }

  async function handleMasterPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      console.log('=== MASTER PASSWORD LOGIN ATTEMPT ===');
      console.log('Password entered:', masterPassword);
      console.log('API URL:', `${API_BASE_URL}/admin/master-login`);
      
      // Direct fetch call for better debugging
      const response = await fetch(`${API_BASE_URL}/admin/master-login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({ masterPassword })
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));
      
      const responseText = await response.text();
      console.log('Raw response text:', responseText);
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error('Failed to parse response as JSON:', parseError);
        throw new Error('Server returned invalid JSON: ' + responseText);
      }

      console.log('Parsed response data:', data);

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Login failed');
      }

      if (!data.accessToken) {
        throw new Error('No access token received from server');
      }

      console.log('Login successful! Access token:', data.accessToken.substring(0, 20) + '...');

      // Store in localStorage
      localStorage.setItem('adminAccessToken', data.accessToken);
      localStorage.setItem('adminUser', JSON.stringify(data.user));
      
      // Verify storage worked
      const storedToken = localStorage.getItem('adminAccessToken');
      const storedUser = localStorage.getItem('adminUser');
      console.log('Verification - Token stored:', !!storedToken);
      console.log('Verification - User stored:', !!storedUser);
      console.log('Verification - Token value:', storedToken?.substring(0, 30) + '...');
      
      // Test the session immediately by calling the debug endpoint
      try {
        const debugResponse = await fetch(`${API_BASE_URL}/debug/check-session`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`
          },
          body: JSON.stringify({ token: data.accessToken })
        });
        const debugData = await debugResponse.json();
        console.log('🔍 Session verification response:', debugData);
        
        if (!debugData.sessionExists) {
          console.error('⚠️ WARNING: Session was not found immediately after login!');
          console.error('This indicates a KV store issue');
          toast.error('Warning: Authentication session may be unstable');
        } else {
          console.log('✅ Session verified successfully in KV store');
        }
      } catch (debugError) {
        console.error('Debug check failed:', debugError);
      }
      
      toast.success('Welcome, Master Admin! 🎉');
      
      // Wait a bit longer to ensure localStorage is committed
      setTimeout(() => {
        console.log('Navigating to /ps-admin-panel...');
        navigate('/ps-admin-panel');
      }, 800);
      
    } catch (error: any) {
      console.error('=== MASTER PASSWORD LOGIN FAILED ===');
      console.error('Error:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      toast.error(error.message || 'Invalid master password');
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/admin/signin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      localStorage.setItem('adminAccessToken', data.accessToken);
      localStorage.setItem('adminUser', JSON.stringify(data.user));
      toast.success('Welcome back, Admin!');
      navigate('/ps-admin-panel');
    } catch (error: any) {
      toast.error(error.message || 'Login failed');
      console.error('Admin login error:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1E3A34] via-[#2B2B2B] to-[#1E3A34] flex items-center justify-center px-4 relative overflow-hidden">
      {/* Animated Background Elements */}
      <motion.div
        className="absolute top-20 left-10 w-72 h-72 bg-[#C8A97E]/10 rounded-full blur-3xl"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{ duration: 8, repeat: Infinity }}
      />
      <motion.div
        className="absolute bottom-20 right-10 w-96 h-96 bg-[#7C9A87]/10 rounded-full blur-3xl"
        animate={{
          scale: [1.2, 1, 1.2],
          opacity: [0.2, 0.4, 0.2],
        }}
        transition={{ duration: 10, repeat: Infinity }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="max-w-md w-full bg-white/95 backdrop-blur-lg rounded-2xl p-8 shadow-2xl relative z-10"
      >
        <motion.div
          className="text-center mb-8"
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
          >
            <Shield className="w-16 h-16 text-[#C8A97E] mx-auto mb-4" />
          </motion.div>
          <h1 className="text-3xl font-bold text-[#2B2B2B] mb-2">Admin Portal</h1>
          <p className="text-[#1E3A34]">Puff Soul Management System</p>
        </motion.div>

        {!showEmailLogin ? (
          <form onSubmit={handleMasterPasswordSubmit} className="space-y-6">
            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <label className="block text-[#2B2B2B] font-semibold mb-2">
                Master Password
              </label>
              <input
                type="password"
                required
                value={masterPassword}
                onChange={(e) => setMasterPassword(e.target.value)}
                className="w-full bg-white text-[#2B2B2B] px-4 py-3 rounded-lg border-2 border-[#1E3A34]/30 focus:border-[#C8A97E] outline-none transition-all"
                placeholder="Enter master password"
              />
            </motion.div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full bg-gradient-to-r from-[#C8A97E] to-[#a88b68] text-white py-3 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              <Lock className="w-5 h-5" />
              <span>{loading ? 'Authenticating...' : 'Access Admin Panel'}</span>
            </motion.button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowEmailLogin(true)}
                className="text-[#1E3A34] text-sm hover:text-[#C8A97E] transition underline"
              >
                Login with Email & Password
              </button>
            </div>

            <div className="pt-4 border-t border-[#1E3A34]/20">
              <button
                type="button"
                onClick={testConnection}
                className="w-full text-[#7C9A87] text-sm hover:text-[#C8A97E] transition flex items-center justify-center space-x-2"
              >
                <Activity className="w-4 h-4" />
                <span>Test Server Connection</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleEmailSubmit} className="space-y-6">
            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <label className="block text-[#2B2B2B] font-semibold mb-2">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white text-[#2B2B2B] px-4 py-3 rounded-lg border-2 border-[#1E3A34]/30 focus:border-[#C8A97E] outline-none transition-all"
                placeholder="admin@puffsoul.com"
              />
            </motion.div>

            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <label className="block text-[#2B2B2B] font-semibold mb-2">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white text-[#2B2B2B] px-4 py-3 rounded-lg border-2 border-[#1E3A34]/30 focus:border-[#C8A97E] outline-none transition-all"
                placeholder="••••••••"
              />
            </motion.div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full bg-gradient-to-r from-[#C8A97E] to-[#a88b68] text-white py-3 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              <Lock className="w-5 h-5" />
              <span>{loading ? 'Signing in...' : 'Sign In as Admin'}</span>
            </motion.button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowEmailLogin(false)}
                className="text-[#1E3A34] text-sm hover:text-[#C8A97E] transition underline"
              >
                ← Back to Master Password
              </button>
            </div>
          </form>
        )}

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center text-[#1E3A34] text-sm mt-6"
        >
          🔒 Access restricted to authorized personnel only
        </motion.p>
      </motion.div>
    </div>
  );
}