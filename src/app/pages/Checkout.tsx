import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Trash2, Package, MapPin, ChevronRight } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { apiCall } from '../../lib/supabase';
import { toast } from 'sonner';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import RegionSelector from '../components/RegionSelector';
import { LikedProductsReminder } from '../components/LikedProductsReminder';

interface Product {
  id: string;
  name: string;
  price: number;
  images?: string[];
  stock: number;
}

export default function Checkout() {
  const { items, removeFromCart, updateQuantity, clearCart, total, addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [processing, setProcessing] = useState(false);
  const [showLikedReminder, setShowLikedReminder] = useState(false);
  const [showRegionSelector, setShowRegionSelector] = useState(false);
  const [likedProducts, setLikedProducts] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [shippingInfo, setShippingInfo] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    region: '', // Will store "County > Subcounty > Ward"
    city: '',
    postalCode: '',
  });

  // Load liked products and check for reminder on mount
  useEffect(() => {
    if (isAuthenticated) {
      loadLikedProductsReminder();
    }
  }, [isAuthenticated, items]);

  async function loadLikedProductsReminder() {
    try {
      // Check if user has disabled the reminder
      const hideReminder = localStorage.getItem('puff_hide_liked_reminder');
      if (hideReminder === 'true') {
        console.log('Liked products reminder disabled by user');
        return;
      }

      // Load all products
      const productsData = await apiCall('/products');
      setAllProducts(productsData);

      // Load user's favorites - only if authenticated
      if (!isAuthenticated) {
        console.log('User not authenticated, skipping favorites load');
        return;
      }
      
      const favoritesData = await apiCall('/favorites');
      console.log('✅ Favorites loaded successfully:', favoritesData.length);
      
      // Get IDs of products currently in cart
      const cartProductIds = items.map(item => item.productId);
      
      // Filter favorites to find those NOT in cart
      const likedNotInCart = favoritesData.filter((product: Product) => 
        !cartProductIds.includes(product.id) && product.stock > 0
      );

      console.log('Liked products not in cart:', likedNotInCart.length);
      
      if (likedNotInCart.length > 0) {
        setLikedProducts(likedNotInCart);
        // Show reminder after a brief delay for better UX
        setTimeout(() => setShowLikedReminder(true), 500);
      }
    } catch (error) {
      const errorMessage = (error as Error).message;
      console.error('Error loading liked products:', errorMessage);
      
      // Handle timeout errors specifically
      if (errorMessage?.includes('timeout')) {
        console.log('⏱️ Favorites request timed out - skipping liked products reminder');
      }
      
      // Silently fail - don't interrupt checkout flow
    }
  }

  function handleAddLikedToCart(product: Product) {
    addToCart({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.images?.[0],
    });
    
    // Remove from liked products list
    setLikedProducts(likedProducts.filter(p => p.id !== product.id));
    
    // Close modal if no more liked products
    if (likedProducts.length <= 1) {
      setShowLikedReminder(false);
    }
  }

  // Calculate shipping fee based on city
  const calculateShippingFee = (city: string): number => {
    // Shipping rates based on county
    const normalizedCity = city.toLowerCase().trim();
    
    // Nairobi County - 250 KSH
    if (normalizedCity.includes('nairobi')) {
      return 250;
    }
    
    // Kiambu County (Thika, Ruiru, Juja, etc.) - 350 KSH
    if (normalizedCity.includes('kiambu')) {
      return 350;
    }
    
    // Machakos County (Athi River, Mlolongo) - 400 KSH
    if (normalizedCity.includes('machakos')) {
      return 400;
    }
    
    // Default rate for other areas
    return 500;
  };

  const shippingFee = calculateShippingFee(shippingInfo.city);

  function handleRegionSelect(county: string, subcounty: string, ward: string) {
    const regionString = `${county} > ${subcounty} > ${ward}`;
    setShippingInfo({
      ...shippingInfo,
      region: regionString,
      city: county, // Set the county as the city for shipping calculation
    });
    setShowRegionSelector(false);
    toast.success(`Region selected: ${ward}, ${subcounty}`);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setProcessing(true);

    try {
      const orderData = {
        items: items.map(item => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        })),
        total,
        shippingFee,
        paymentMethod: 'mpesa',
        shippingAddress: shippingInfo,
      };

      const result = await apiCall('/orders', {
        method: 'POST',
        body: JSON.stringify(orderData),
      });

      toast.success('Order placed successfully!');
      clearCart();
      navigate('/customer/dashboard');
    } catch (error) {
      // Check if session expired
      if ((error as Error).message?.includes('Session expired') || (error as Error).message?.includes('Authentication failed')) {
        toast.error('Your session has expired. Please log in again.', {
          action: {
            label: 'Login',
            onClick: () => navigate('/customer/login')
          }
        });
        return;
      }
      
      toast.error('Failed to place order. Please try again.');
      console.error('Checkout error:', error);
    } finally {
      setProcessing(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[#121212] flex items-center justify-center px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[#F4F4F4] mb-4">Your cart is empty</h2>
          <button
            onClick={() => navigate('/shop')}
            className="bg-[#E3C77A] text-[#0F2E23] px-6 py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#121212] py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold text-[#F4F4F4] mb-8">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <div className="bg-[#0F2E23] rounded-lg p-6 mb-6">
              <h2 className="text-2xl font-semibold text-[#F4F4F4] mb-6">Your Cart</h2>
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center space-x-4 pb-4 border-b border-[#7C9A87]/30 last:border-b-0"
                  >
                    <ImageWithFallback
                      src={item.image || 'https://images.unsplash.com/photo-1605570381616-4d1dc384e9e8?w=200'}
                      alt={item.name}
                      className="w-20 h-20 object-cover rounded"
                    />
                    <div className="flex-1">
                      <h3 className="text-[#F4F4F4] font-semibold">{item.name}</h3>
                      <p className="text-[#E3C77A] font-bold">
                        KSH {item.price.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="w-8 h-8 bg-[#121212] text-[#F4F4F4] rounded hover:bg-[#7C9A87] transition"
                      >
                        -
                      </button>
                      <span className="text-[#F4F4F4] w-8 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        className="w-8 h-8 bg-[#121212] text-[#F4F4F4] rounded hover:bg-[#7C9A87] transition"
                      >
                        +
                      </button>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.productId)}
                      className="p-2 text-red-500 hover:bg-red-500/10 rounded transition"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Shipping Form */}
            <div className="bg-[#0F2E23] rounded-lg p-6">
              <h2 className="text-2xl font-semibold text-[#F4F4F4] mb-6">Shipping Information</h2>
              <form onSubmit={handleCheckout} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Full Name"
                    required
                    value={shippingInfo.name}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, name: e.target.value })}
                    className="bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    required
                    value={shippingInfo.email}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, email: e.target.value })}
                    className="bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                  />
                </div>
                <input
                  type="tel"
                  placeholder="Phone Number"
                  required
                  value={shippingInfo.phone}
                  onChange={(e) => setShippingInfo({ ...shippingInfo, phone: e.target.value })}
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                />
                
                {/* Region Selector Button */}
                <button
                  type="button"
                  onClick={() => setShowRegionSelector(true)}
                  className="w-full bg-[#121212] text-left text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 hover:border-[#E3C77A] outline-none transition-all flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-[#7C9A87] group-hover:text-[#E3C77A] transition-colors" />
                    <span className={shippingInfo.region ? 'text-[#F4F4F4]' : 'text-[#7C9A87]'}>
                      {shippingInfo.region || 'Select your region'}
                    </span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#7C9A87] group-hover:text-[#E3C77A] transition-colors" />
                </button>

                <input
                  type="text"
                  placeholder="Street Address / Building / Apartment"
                  required
                  value={shippingInfo.address}
                  onChange={(e) => setShippingInfo({ ...shippingInfo, address: e.target.value })}
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="City"
                    required
                    value={shippingInfo.city}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, city: e.target.value })}
                    className="bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Postal Code"
                    value={shippingInfo.postalCode}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, postalCode: e.target.value })}
                    className="bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                  />
                </div>
              </form>
            </div>
          </div>

          {/* Order Summary */}
          <div>
            <div className="bg-[#0F2E23] rounded-lg p-6 sticky top-20">
              <h2 className="text-2xl font-semibold text-[#F4F4F4] mb-6">Order Summary</h2>
              
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-[#7C9A87]">
                  <span>Subtotal</span>
                  <span>KSH {total.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-[#7C9A87]">
                  <span>Shipping</span>
                  <span>KSH {shippingFee.toLocaleString()}</span>
                </div>
                <div className="border-t border-[#7C9A87]/30 pt-3 flex justify-between text-[#F4F4F4] font-bold text-xl">
                  <span>Total</span>
                  <span className="text-[#E3C77A]">KSH {(total + shippingFee).toLocaleString()}</span>
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-[#121212] rounded-lg p-4 mb-6 border border-[#7C9A87]/30">
                <div className="flex items-center gap-3">
                  <Package className="w-5 h-5 text-[#E3C77A]" />
                  <div>
                    <p className="text-[#F4F4F4] font-semibold">Payment on Delivery</p>
                    <p className="text-[#7C9A87] text-sm">Pay when you receive your order</p>
                  </div>
                </div>
              </div>

              <button
                onClick={handleCheckout}
                disabled={processing}
                className="w-full bg-[#E3C77A] text-[#0F2E23] py-4 rounded-lg font-semibold hover:bg-[#c4a95d] transition disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                <Package className="w-5 h-5" />
                <span>{processing ? 'Processing...' : 'Place Order'}</span>
              </button>

              {isAuthenticated && (
                <p className="text-[#7C9A87] text-sm text-center mt-4">
                  You'll earn {Math.floor(total / 100)} loyalty points with this order!
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Liked Products Reminder */}
      {showLikedReminder && (
        <LikedProductsReminder
          likedProducts={likedProducts}
          onAddToCart={handleAddLikedToCart}
          onDismiss={() => setShowLikedReminder(false)}
          show={showLikedReminder}
        />
      )}

      {/* Region Selector Modal */}
      <RegionSelector
        isOpen={showRegionSelector}
        onClose={() => setShowRegionSelector(false)}
        onSelectRegion={handleRegionSelect}
      />
    </div>
  );
}