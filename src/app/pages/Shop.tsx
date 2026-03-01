import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { Heart, ShoppingCart, Star, ChevronDown } from 'lucide-react';
import { apiCall } from '../../lib/supabase';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { ProductCard } from '../components/ProductCard';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  images?: string[];
  stock: number;
  status: string;
}

interface Category {
  id: string;
  name: string;
  image: string;
  order: number;
}

export default function Shop() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadProducts();
    loadCategories();
    if (isAuthenticated) {
      loadFavorites();
    }
  }, [isAuthenticated]);

  async function loadProducts() {
    try {
      console.log('🛒 [Shop] Loading products - User authenticated:', isAuthenticated);
      const data = await apiCall('/products');
      console.log('🛒 [Shop] Products loaded from API:', data.length);
      
      // Filter only active products (exclude archived)
      const activeProducts = data.filter((p: Product) => p.status !== 'archived');
      console.log('🛒 [Shop] Active products after filtering:', activeProducts.length);
      console.log('🛒 [Shop] Product details:', activeProducts.map((p: Product) => ({ 
        id: p.id, 
        name: p.name, 
        category: p.category,
        status: p.status,
        price: p.price,
        stock: p.stock
      })));
      
      setProducts(activeProducts);
      
      if (activeProducts.length > 0) {
        console.log('✅ [Shop] Products successfully loaded and visible to all users (logged in or not)');
      } else {
        console.log('ℹ️ [Shop] No active products found. Products may be archived or not yet created.');
      }
    } catch (error) {
      // If products endpoint fails (e.g., no products yet), just show empty state
      console.error('❌ [Shop] Error loading products:', error);
      console.log('ℹ️ [Shop] This is normal if no products have been added yet');
      setProducts([]);
      setError('Failed to load products. Please try again later.');
    } finally {
      setLoading(false);
    }
  }

  async function loadCategories() {
    // Use the same hardcoded categories as Admin Products for consistency
    // This ensures all category options are available regardless of Category Management
    setCategories([
      'All',
      'E-Liquids',
      'Bongs & Water Pipes',
      'Grinders',
      'Vaporizers & Portable Devices',
      'Hemp & Rolling Papers',
      'Lighters & Torches',
      'Storage Containers',
      'Ashtrays',
      'Rolling Tray',
      'Gifts and Cards',
    ]);
  }

  async function loadFavorites() {
    try {
      // Only try to load favorites if the user is authenticated
      if (!isAuthenticated) {
        console.log('ℹ️ [Shop] User not authenticated, skipping favorites load');
        return;
      }
      
      const data = await apiCall('/favorites');
      setFavorites(data.map((p: Product) => p.id));
      console.log('✅ Favorites loaded successfully:', data.length);
    } catch (error) {
      // Check if session expired
      if ((error as Error).message?.includes('Session expired') || (error as Error).message?.includes('Authentication failed')) {
        console.log('🔓 Session expired - favorites require valid authentication');
        setFavorites([]); // Clear favorites
        return;
      }
      
      // Handle timeout errors
      if ((error as Error).message?.includes('timeout')) {
        console.log('⏱️ Favorites request timed out - will retry on next page load');
        setFavorites([]); // Clear favorites for now
        toast.error('Loading favorites is taking longer than expected. Please try refreshing.', {
          duration: 5000,
        });
        return;
      }
      
      // Silently fail if not authenticated or network error - favorites will just be empty
      console.log('Favorites not loaded:', (error as Error).message);
      if ((error as Error).message?.includes('Failed to fetch')) {
        console.log('⚠️ Network error - Edge Function may not be deployed');
      }
      setFavorites([]); // Ensure favorites is always an array
    }
  }

  async function toggleFavorite(productId: string) {
    if (!isAuthenticated) {
      toast.error('Please log in to save favorites', {
        action: {
          label: 'Login',
          onClick: () => navigate('/customer/login')
        }
      });
      return;
    }

    try {
      const isFavorite = favorites.includes(productId);
      if (isFavorite) {
        await apiCall(`/favorites/${productId}`, { method: 'DELETE' });
        setFavorites(favorites.filter(id => id !== productId));
        toast.success('Removed from favorites');
      } else {
        await apiCall('/favorites', {
          method: 'POST',
          body: JSON.stringify({ productId })
        });
        setFavorites([...favorites, productId]);
        
        // Show helpful tip on first favorite
        if (favorites.length === 0) {
          toast.success('Added to favorites! 💝', {
            description: 'We\'ll remind you about liked items during checkout!',
            duration: 5000
          });
        } else {
          toast.success('Added to favorites');
        }
      }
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
      
      console.error('Toggle favorite error:', error);
      console.error('Error stack:', (error as Error).stack);
      toast.error('Failed to update favorites');
    }
  }

  function handleAddToCart(product: Product) {
    addToCart({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.images?.[0],
    });
    toast.success('Added to cart');
  }

  const filteredProducts = selectedCategory === 'All'
    ? products
    : products.filter(p => p.category === selectedCategory);

  console.log('Selected Category:', selectedCategory);
  console.log('Total Products:', products.length);
  console.log('Filtered Products:', filteredProducts.length);
  console.log('Products:', products.map(p => ({ name: p.name, category: p.category })));

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F2EFEA] flex items-center justify-center">
        <div className="text-[#C8A97E] text-xl">Loading products...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2EFEA] py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-[#2B2B2B] mb-4">
            Shop All Products
          </h1>
          <p className="text-[#1E3A34]">
            Browse our complete collection of premium smoking accessories
          </p>
        </div>

        {/* Category Filter Dropdown */}
        <div className="mb-8 max-w-xs">
          <label className="block text-[#2B2B2B] font-semibold mb-2">
            Filter by Category
          </label>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full bg-white border-[#1E3A34]/30 text-[#2B2B2B] hover:border-[#C8A97E]">
              <SelectValue placeholder="Select a category" />
            </SelectTrigger>
            <SelectContent className="bg-white border-[#1E3A34]/30 max-h-[400px] overflow-y-auto">
              {categories.map((category) => (
                <SelectItem 
                  key={category} 
                  value={category}
                  className="text-[#2B2B2B] hover:bg-[#C8A97E]/10 focus:bg-[#C8A97E]/20 cursor-pointer"
                >
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Products Grid */}
        {products.length === 0 ? (
          <div className="text-center py-20">
            <div className="bg-white rounded-lg p-12 border border-[#7C9A87] max-w-md mx-auto">
              <ShoppingCart className="w-16 h-16 text-[#1E3A34] mx-auto mb-4" />
              <h3 className="text-[#2B2B2B] text-2xl font-bold mb-2">No Products Available</h3>
              <p className="text-[#1E3A34] mb-4">
                Our shop is being set up with amazing products. Check back soon!
              </p>
              
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              )}
              
              <div className="space-y-3">
                <p className="text-[#1E3A34] text-sm">
                  Admin users can add products through the{' '}
                  <Link to="/ps-secure-admin-2026" className="text-[#C8A97E] underline hover:text-[#a88b68]">
                    Admin Panel
                  </Link>
                </p>
                
                <p className="text-[#7C9A87] text-xs">
                  Troubleshooting? Visit the{' '}
                  <Link to="/debug-shop" className="text-[#C8A97E] underline hover:text-[#a88b68]">
                    Debug Page
                  </Link>
                  {' '}to test your connection
                </p>
              </div>
            </div>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-[#1E3A34] text-lg">No products found in this category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isFavorite={favorites.includes(product.id)}
                onToggleFavorite={() => toggleFavorite(product.id)}
                onAddToCart={() => handleAddToCart(product)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}