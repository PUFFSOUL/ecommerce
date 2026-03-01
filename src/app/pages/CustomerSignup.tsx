import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { UserPlus } from 'lucide-react';
import { apiCall } from '../../lib/supabase';
import { toast } from 'sonner';

export default function CustomerSignup() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      console.log('📝 Attempting customer signup for:', formData.email);
      
      const response = await apiCall('/customer/signup', {
        method: 'POST',
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
        }),
      });

      console.log('✅ Signup response:', response);

      if (response.success) {
        toast.success('Account created successfully! Please sign in.');
        navigate('/customer/login');
      } else {
        throw new Error(response.error || 'Signup failed');
      }
    } catch (error: any) {
      console.error('❌ Signup error details:', {
        message: error.message,
        name: error.name,
        stack: error.stack,
      });
      
      // Handle specific error cases with helpful messages
      let errorMessage = error.message || 'Signup failed. Please try again.';
      
      if (error.message?.includes('already exists') || error.message?.includes('already been registered')) {
        errorMessage = 'An account with this email already exists. Please sign in instead.';
        // Show link to login page
        toast.error(errorMessage, {
          duration: 5000,
          action: {
            label: 'Go to Login',
            onClick: () => navigate('/customer/login')
          }
        });
      } else if (error.message?.includes('weak password') || error.message?.includes('Password is too weak')) {
        errorMessage = 'Password is too weak. Please use at least 6 characters with a mix of letters and numbers.';
        toast.error(errorMessage);
      } else if (error.message?.includes('invalid email')) {
        errorMessage = 'Please enter a valid email address.';
        toast.error(errorMessage);
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#121212] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-[#0F2E23] rounded-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-[#F4F4F4] mb-2">Join Puff Soul</h1>
          <p className="text-[#7C9A87]">Create an account and start earning loyalty points</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-[#F4F4F4] mb-2">Full Name</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
              placeholder="John Doe"
            />
          </div>

          <div>
            <label className="block text-[#F4F4F4] mb-2">Email</label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
              placeholder="your@email.com"
            />
          </div>

          <div>
            <label className="block text-[#F4F4F4] mb-2">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-[#F4F4F4] mb-2">Confirm Password</label>
            <input
              type="password"
              required
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#E3C77A] text-[#0F2E23] py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            <UserPlus className="w-5 h-5" />
            <span>{loading ? 'Creating account...' : 'Create Account'}</span>
          </button>
        </form>

        <p className="text-center text-[#7C9A87] mt-6">
          Already have an account?{' '}
          <Link to="/customer/login" className="text-[#E3C77A] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}