import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Package, Heart, Award, LogOut, ShoppingBag } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiCall } from '../../lib/supabase';
import { toast } from 'sonner';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';

export default function CustomerDashboard() {
  const { user, logout, isAuthenticated, updateUser, isAuthReady } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'orders' | 'favorites' | 'loyalty'>('orders');
  const navigate = useNavigate();

  useEffect(() => {
    console.log('🔍 CustomerDashboard - Auth State Check:');
    console.log('  isAuthReady:', isAuthReady);
    console.log('  isAuthenticated:', isAuthenticated);
    console.log('  user:', user);
    console.log('  localStorage.accessToken exists:', !!localStorage.getItem('accessToken'));
    
    // Wait for auth to be ready before checking authentication
    if (!isAuthReady) {
      console.log('⏳ Waiting for auth to be ready...');
      return;
    }
    
    // Double check localStorage directly in case state hasn't updated yet
    const hasToken = !!localStorage.getItem('accessToken');
    const hasUser = !!localStorage.getItem('user');
    
    console.log('  Double-check: hasToken:', hasToken, 'hasUser:', hasUser);
    
    if (!isAuthenticated && !hasToken) {
      console.log('❌ Not authenticated, redirecting to login');
      navigate('/customer/login');
      return;
    }
    
    if (hasToken && !isAuthenticated) {
      console.log('⚠️ Token exists but isAuthenticated is false - React state may not be synced yet');
      console.log('⚠️ Allowing access anyway since localStorage has valid session');
    }
    
    console.log('✅ Authenticated, loading data...');
    loadData();
  }, [isAuthenticated, isAuthReady, navigate]);

  async function loadData() {
    try {
      console.log('📊 Loading dashboard data...');
      
      // Flag to track if session expired
      let sessionExpired = false;
      
      // Load data with better error handling - fail gracefully
      const [ordersData, favoritesData, profileData] = await Promise.all([
        apiCall('/orders/my').catch(err => {
          // Check if session expired
          if (err.message?.includes('Session expired') || err.message?.includes('Authentication failed')) {
            sessionExpired = true;
          } else {
            console.error('Load orders error:', err.message);
          }
          return [];
        }),
        apiCall('/favorites').catch(err => {
          // Check if session expired
          if (err.message?.includes('Session expired') || err.message?.includes('Authentication failed')) {
            sessionExpired = true;
          } else if (err.message?.includes('timeout')) {
            console.log('⏱️ Favorites request timed out - will show empty favorites');
          } else {
            console.error('Load favorites error:', err.message);
          }
          return [];
        }),
        apiCall('/customer/profile').catch(err => {
          // Check if session expired
          if (err.message?.includes('Session expired') || err.message?.includes('Authentication failed')) {
            sessionExpired = true;
          } else {
            console.error('Load profile error:', err.message);
          }
          return { loyaltyPoints: user?.loyaltyPoints || 0 };
        }),
      ]);
      
      // Check if session expired during any of the calls
      if (sessionExpired) {
        console.log('🔓 Session expired - redirecting to login');
        toast.error('Your session has expired. Please log in again.', {
          duration: 4000,
        });
        // Give toast time to show, then redirect
        setTimeout(() => {
          logout();
          navigate('/customer/login');
        }, 1000);
        return; // Stop processing
      }

      console.log('✅ Dashboard data loaded:', {
        ordersCount: ordersData.length,
        favoritesCount: favoritesData.length,
        loyaltyPoints: profileData.loyaltyPoints
      });

      setOrders(ordersData);
      setFavorites(favoritesData);
      
      // Update user with latest loyalty points
      if (profileData.loyaltyPoints !== user?.loyaltyPoints) {
        updateUser({ loyaltyPoints: profileData.loyaltyPoints });
      }
    } catch (error) {
      console.error('Load data error:', error);
      // Don't logout - just show error and keep session alive
      console.log('⚠️ Dashboard data load failed, but session will persist');
      
      if ((error as Error).message?.includes('Failed to fetch')) {
        toast.error('Connection error. Please ensure the Edge Function is deployed.', {
          duration: 5000,
        });
      } else {
        toast.error('Some data failed to load. Please refresh the page.');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/');
    toast.success('Logged out successfully');
  }

  function getOrderStatus(order: any) {
    const statuses = ['paid', 'processed', 'shipped', 'on_route', 'delivered'];
    const currentIndex = statuses.indexOf(order.status);
    
    const statusLabels = {
      paid: 'Paid',
      processed: 'Processed',
      shipped: 'Shipped',
      on_route: 'On Route',
      delivered: 'Delivered',
    };

    return {
      current: statusLabels[order.status as keyof typeof statusLabels] || order.status,
      progress: ((currentIndex + 1) / statuses.length) * 100,
    };
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F2EFEA] flex items-center justify-center">
        <div className="text-[#C8A97E] text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2EFEA] py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-[#1E3A34] rounded-lg p-4 sm:p-6 mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#F2EFEA] mb-2">
                Welcome back, {user?.name}!
              </h1>
              <p className="text-[#7C9A87] text-sm sm:text-base">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 text-[#7C9A87] hover:text-[#C8A97E] transition"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>

          {/* Loyalty Points */}
          <div className="mt-6 bg-white rounded-lg p-4 sm:p-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center space-x-3">
                <Award className="w-6 h-6 sm:w-8 sm:h-8 text-[#C8A97E]" />
                <div>
                  <p className="text-[#1E3A34] text-xs sm:text-sm">Loyalty Points</p>
                  <p className="text-[#2B2B2B] text-xl sm:text-2xl font-bold">{user?.loyaltyPoints || 0}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[#1E3A34] text-xs sm:text-sm">Points Value</p>
                <p className="text-[#C8A97E] text-lg sm:text-xl font-semibold">
                  KSH {((user?.loyaltyPoints || 0) * 10).toLocaleString()}
                </p>
              </div>
            </div>
            <p className="text-[#1E3A34] text-xs sm:text-sm mt-4">
              Earn 10 points for every KSH 1,000 spent. Use your points on your next purchase!
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-2 sm:space-x-4 mb-6 border-b border-[#7C9A87] overflow-x-auto">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-3 sm:px-4 py-3 font-semibold transition whitespace-nowrap text-sm sm:text-base ${
              activeTab === 'orders'
                ? 'text-[#C8A97E] border-b-2 border-[#C8A97E]'
                : 'text-[#1E3A34] hover:text-[#2B2B2B]'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Package className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>My Orders</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('favorites')}
            className={`px-3 sm:px-4 py-3 font-semibold transition whitespace-nowrap text-sm sm:text-base ${
              activeTab === 'favorites'
                ? 'text-[#C8A97E] border-b-2 border-[#C8A97E]'
                : 'text-[#1E3A34] hover:text-[#2B2B2B]'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>Saved Items</span>
            </div>
          </button>
        </div>

        {/* Content */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white rounded-lg p-12 text-center border border-[#D9EFE3]">
                <ShoppingBag className="w-16 h-16 text-[#2F6F4E] mx-auto mb-4" />
                <p className="text-[#2F6F4E] text-lg mb-4">No orders yet</p>
                <button
                  onClick={() => navigate('/shop')}
                  className="bg-[#C97B4A] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#a66238] transition"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              orders.map((order) => {
                const status = getOrderStatus(order);
                return (
                  <div key={order.id} className="bg-white rounded-lg p-6 border border-[#D9EFE3]">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="text-[#2F6F4E] text-sm">Order #{order.id.slice(-8)}</p>
                        <p className="text-[#3C4A3F] font-semibold">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[#C97B4A] font-bold text-xl">
                          KSH {order.total.toLocaleString()}
                        </p>
                        <p className="text-[#2F6F4E] text-sm">{order.items.length} items</p>
                        {order.shippingFee && (
                          <p className="text-[#2F6F4E] text-xs">+ KSH {order.shippingFee} shipping</p>
                        )}
                      </div>
                    </div>

                    {/* Order Status Progress */}
                    <div className="mb-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[#3C4A3F] font-semibold">{status.current}</span>
                        <span className="text-[#2F6F4E] text-sm">{status.progress.toFixed(0)}%</span>
                      </div>
                      <div className="w-full bg-[#D9EFE3] rounded-full h-2">
                        <div
                          className="bg-[#C97B4A] h-2 rounded-full transition-all duration-500"
                          style={{ width: `${status.progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Order Items */}
                    <div className="space-y-2">
                      {order.items.map((item: any, index: number) => (
                        <div key={index} className="flex items-center space-x-3 text-sm">
                          <span className="text-[#2F6F4E]">{item.quantity}x</span>
                          <span className="text-[#3C4A3F]">{item.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'favorites' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {favorites.length === 0 ? (
              <div className="col-span-full bg-white rounded-lg p-12 text-center border border-[#D9EFE3]">
                <Heart className="w-16 h-16 text-[#2F6F4E] mx-auto mb-4" />
                <p className="text-[#2F6F4E] text-lg">No saved items yet</p>
              </div>
            ) : (
              favorites.map((product) => (
                <div
                  key={product.id}
                  className="bg-white rounded-lg overflow-hidden border border-[#D9EFE3] hover:border-[#C97B4A] transition"
                >
                  <div className="relative h-48">
                    <ImageWithFallback
                      src={product.images?.[0] || 'https://images.unsplash.com/photo-1605570381616-4d1dc384e9e8?w=400'}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="text-[#3C4A3F] font-semibold mb-2">{product.name}</h3>
                    <p className="text-[#C97B4A] font-bold text-lg mb-3">
                      KSH {product.price.toLocaleString()}
                    </p>
                    <button
                      onClick={() => navigate(`/product/${product.id}`)}
                      className="w-full bg-[#C97B4A] text-white py-2 rounded-lg font-semibold hover:bg-[#a66238] transition"
                    >
                      View Product
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}