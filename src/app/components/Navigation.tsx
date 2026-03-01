import { Link } from 'react-router';
import { ShoppingCart, User, Heart, Menu, X } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useState, useEffect } from 'react';
import { AvatarDisplay } from './AvatarSelector';

export default function Navigation() {
  const { itemCount } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Safely get auth context with fallback
  let isAuthenticated = false;
  let user = null;
  
  try {
    const auth = useAuth();
    isAuthenticated = auth.isAuthenticated;
    user = auth.user;
  } catch (error) {
    // During hot reload, AuthProvider might not be ready yet
    console.warn('Navigation: AuthProvider not ready, using fallback values');
    // Try to get values from localStorage as fallback
    try {
      const storedToken = localStorage.getItem('accessToken');
      const storedUser = localStorage.getItem('user');
      isAuthenticated = !!storedToken;
      user = storedUser ? JSON.parse(storedUser) : null;
    } catch (e) {
      // If localStorage fails, just use default values
    }
  }

  return (
    <nav className="sticky top-0 z-50 bg-[#1E3A34] text-[#F2EFEA] shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="text-2xl font-bold text-[#C8A97E]">Puff Soul</div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/shop" className="hover:text-[#C8A97E] transition">Shop</Link>
            <Link to="/about" className="hover:text-[#C8A97E] transition">About</Link>
            <Link to="/blogs" className="hover:text-[#C8A97E] transition">Chronicle</Link>
            <Link to="/contact" className="hover:text-[#C8A97E] transition">Contact</Link>
          </div>

          {/* Right Side Icons */}
          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <Link
                to="/customer/dashboard"
                className="flex items-center space-x-2 hover:scale-105 transition-transform"
              >
                <AvatarDisplay iconId={user?.avatar} size="sm" />
                <span className="hidden sm:inline text-sm font-medium">{user?.name}</span>
              </Link>
            ) : (
              <Link
                to="/customer/login"
                className="flex items-center space-x-1 hover:text-[#C8A97E] transition"
              >
                <User className="w-5 h-5" />
                <span className="hidden sm:inline text-sm">Login</span>
              </Link>
            )}

            <Link to="/checkout" className="relative hover:text-[#C8A97E] transition">
              <ShoppingCart className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-[#C8A97E] text-[#2B2B2B] rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">
                  {itemCount}
                </span>
              )}
            </Link>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#1E3A34] border-t border-[#7C9A87]">
          <div className="px-4 py-4 space-y-3">
            <Link
              to="/"
              className="block hover:text-[#C8A97E] transition"
              onClick={() => setMobileMenuOpen(false)}
            >
              Home
            </Link>
            <Link
              to="/shop"
              className="block hover:text-[#C8A97E] transition"
              onClick={() => setMobileMenuOpen(false)}
            >
              Shop
            </Link>
            <Link
              to="/about"
              className="block hover:text-[#C8A97E] transition"
              onClick={() => setMobileMenuOpen(false)}
            >
              About
            </Link>
            <Link
              to="/blogs"
              className="block hover:text-[#C8A97E] transition"
              onClick={() => setMobileMenuOpen(false)}
            >
              Chronicle
            </Link>
            <Link
              to="/contact"
              className="block hover:text-[#C8A97E] transition"
              onClick={() => setMobileMenuOpen(false)}
            >
              Contact
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}