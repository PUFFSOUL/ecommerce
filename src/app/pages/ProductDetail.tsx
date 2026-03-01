import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router';
import { Heart, ShoppingCart, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { apiCall } from '../../lib/supabase';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { motion, AnimatePresence } from 'motion/react';

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isFavorite, setIsFavorite] = useState(false);
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    loadProduct();
  }, [id]);

  async function loadProduct() {
    try {
      const data = await apiCall(`/products/${id}`);
      setProduct(data);
    } catch (error) {
      toast.error('Failed to load product');
      console.error('Load product error:', error);
    } finally {
      setLoading(false);
    }
  }

  function handleAddToCart() {
    if (!product) return;
    
    for (let i = 0; i < quantity; i++) {
      addToCart({
        productId: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0],
      });
    }
    toast.success(`Added ${quantity} item(s) to cart`);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#121212] flex items-center justify-center">
        <div className="text-[#E3C77A] text-xl">Loading product...</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#121212] flex items-center justify-center">
        <div className="text-center">
          <p className="text-[#F4F4F4] text-xl mb-4">Product not found</p>
          <Link to="/shop" className="text-[#E3C77A] hover:underline">
            Return to shop
          </Link>
        </div>
      </div>
    );
  }

  const images = product.images && product.images.length > 0 
    ? product.images 
    : ['https://images.unsplash.com/photo-1605570381616-4d1dc384e9e8?w=800'];

  const nextImage = () => {
    setSelectedImage((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setSelectedImage((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <div className="min-h-screen bg-[#121212] py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Back Button */}
        <Link
          to="/shop"
          className="inline-flex items-center space-x-2 text-[#7C9A87] hover:text-[#E3C77A] mb-8 transition"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Shop</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Product Images */}
          <div>
            {/* Main Image with Navigation */}
            <div className="mb-4 rounded-lg overflow-hidden relative group">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedImage}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <ImageWithFallback
                    src={images[selectedImage]}
                    alt={product.name}
                    className="w-full h-64 sm:h-80 md:h-96 object-cover"
                  />
                </motion.div>
              </AnimatePresence>

              {/* Navigation Arrows - Only show if multiple images */}
              {images.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 sm:p-3 rounded-full transition-all duration-200 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 sm:p-3 rounded-full transition-all duration-200 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>

                  {/* Image Counter */}
                  <div className="absolute bottom-4 right-4 bg-black/70 text-white px-3 py-1 rounded-full text-xs sm:text-sm">
                    {selectedImage + 1} / {images.length}
                  </div>
                </>
              )}
            </div>

            {/* Thumbnail Grid - Only show if multiple images */}
            {images.length > 1 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {images.map((image: string, index: number) => (
                  <motion.button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`rounded overflow-hidden border-2 transition-all duration-200 ${
                      selectedImage === index
                        ? 'border-[#E3C77A] scale-95'
                        : 'border-transparent hover:border-[#7C9A87]'
                    }`}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <ImageWithFallback
                      src={image}
                      alt={`${product.name} ${index + 1}`}
                      className="w-full h-16 sm:h-20 object-cover"
                    />
                  </motion.button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div>
            <div className="flex items-start justify-between mb-4">
              <h1 className="text-4xl font-bold text-[#F4F4F4]">{product.name}</h1>
              <button className="p-2 hover:bg-[#7C9A87]/20 rounded-full transition">
                <Heart className="w-6 h-6 text-[#7C9A87]" />
              </button>
            </div>

            <p className="text-[#7C9A87] text-sm mb-4">{product.category}</p>

            <div className="text-3xl font-bold text-[#E3C77A] mb-6">
              KSH {product.price.toLocaleString()}
            </div>

            <p className="text-[#F4F4F4] mb-8 leading-relaxed">
              {product.description}
            </p>

            {/* Stock Status */}
            <div className="mb-6">
              {product.stock > 0 ? (
                <p className="text-[#7C9A87]">
                  <span className="font-semibold">In Stock:</span> {product.stock} units available
                </p>
              ) : (
                <p className="text-red-500 font-semibold">Out of Stock</p>
              )}
            </div>

            {/* Quantity Selector */}
            <div className="mb-6">
              <label className="block text-[#F4F4F4] mb-2">Quantity:</label>
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-10 h-10 bg-[#0F2E23] text-[#F4F4F4] rounded hover:bg-[#7C9A87] transition"
                >
                  -
                </button>
                <span className="text-[#F4F4F4] text-xl font-semibold w-12 text-center">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  className="w-10 h-10 bg-[#0F2E23] text-[#F4F4F4] rounded hover:bg-[#7C9A87] transition"
                >
                  +
                </button>
              </div>
            </div>

            {/* Add to Cart Button */}
            <button
              onClick={handleAddToCart}
              disabled={product.stock === 0}
              className="w-full bg-[#E3C77A] text-[#0F2E23] py-4 rounded-lg font-semibold text-lg hover:bg-[#c4a95d] transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              <ShoppingCart className="w-5 h-5" />
              <span>{product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}</span>
            </button>

            {/* Product Details */}
            <div className="mt-8 border-t border-[#7C9A87]/30 pt-6">
              <h3 className="text-[#F4F4F4] font-semibold mb-4">Product Details</h3>
              <dl className="space-y-2">
                <div className="flex">
                  <dt className="text-[#7C9A87] w-32">SKU:</dt>
                  <dd className="text-[#F4F4F4]">{product.sku}</dd>
                </div>
                <div className="flex">
                  <dt className="text-[#7C9A87] w-32">Category:</dt>
                  <dd className="text-[#F4F4F4]">{product.category}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}