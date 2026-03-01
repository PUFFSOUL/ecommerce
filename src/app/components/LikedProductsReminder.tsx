import { useState } from 'react';
import { Heart, X, ShoppingCart, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { toast } from 'sonner';

interface Product {
  id: string;
  name: string;
  price: number;
  images?: string[];
  stock: number;
}

interface LikedProductsReminderProps {
  likedProducts: Product[];
  onAddToCart: (product: Product) => void;
  onDismiss: () => void;
  show: boolean;
}

export function LikedProductsReminder({ 
  likedProducts, 
  onAddToCart, 
  onDismiss,
  show 
}: LikedProductsReminderProps) {
  const [addedProducts, setAddedProducts] = useState<string[]>([]);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  if (!show || likedProducts.length === 0) return null;

  function handleAddToCart(product: Product) {
    onAddToCart(product);
    setAddedProducts([...addedProducts, product.id]);
    toast.success(`Added ${product.name} to cart! 🎉`);
  }

  function handleDismiss() {
    if (dontShowAgain) {
      localStorage.setItem('puff_hide_liked_reminder', 'true');
      toast.info('You can re-enable this reminder in your dashboard settings');
    }
    onDismiss();
  }

  return (
    <AnimatePresence>
      {show && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
            onClick={handleDismiss}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-2xl max-h-[80vh] overflow-hidden bg-gradient-to-br from-[#0F2E23] to-[#1E3A34] rounded-2xl shadow-2xl z-50 border-2 border-[#E3C77A]/30"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#E3C77A] to-[#C8A97E] px-6 py-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="bg-white/20 p-2 rounded-full">
                  <Heart className="w-6 h-6 text-white fill-white animate-pulse" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-[#0F2E23] flex items-center space-x-2">
                    <span>Don't Forget Your Favorites!</span>
                    <Sparkles className="w-5 h-5 animate-bounce" />
                  </h2>
                  <p className="text-sm text-[#0F2E23]/80">
                    You have {likedProducts.length} liked {likedProducts.length === 1 ? 'item' : 'items'} not in your cart
                  </p>
                </div>
              </div>
              <button
                onClick={handleDismiss}
                className="p-2 hover:bg-white/20 rounded-full transition"
                aria-label="Close"
              >
                <X className="w-6 h-6 text-[#0F2E23]" />
              </button>
            </div>

            {/* Products List */}
            <div className="p-6 overflow-y-auto max-h-[50vh]">
              <div className="space-y-4">
                {likedProducts.map((product) => {
                  const isAdded = addedProducts.includes(product.id);
                  const outOfStock = product.stock === 0;

                  return (
                    <motion.div
                      key={product.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`flex items-center space-x-4 p-4 rounded-lg border-2 transition ${
                        isAdded
                          ? 'bg-green-500/10 border-green-500/50'
                          : 'bg-[#121212]/50 border-[#7C9A87]/30 hover:border-[#E3C77A]/50'
                      }`}
                    >
                      {/* Product Image */}
                      <div className="relative">
                        <ImageWithFallback
                          src={product.images?.[0] || 'https://images.unsplash.com/photo-1605570381616-4d1dc384e9e8?w=200'}
                          alt={product.name}
                          className="w-20 h-20 object-cover rounded-lg"
                        />
                        {isAdded && (
                          <div className="absolute inset-0 bg-green-500/50 rounded-lg flex items-center justify-center">
                            <ShoppingCart className="w-8 h-8 text-white" />
                          </div>
                        )}
                      </div>

                      {/* Product Info */}
                      <div className="flex-1">
                        <h3 className="text-[#F4F4F4] font-semibold text-lg">{product.name}</h3>
                        <p className="text-[#E3C77A] font-bold text-xl">
                          KSH {product.price.toLocaleString()}
                        </p>
                        {outOfStock && (
                          <p className="text-red-400 text-sm mt-1">Out of stock</p>
                        )}
                        {isAdded && (
                          <p className="text-green-400 text-sm mt-1 flex items-center space-x-1">
                            <ShoppingCart className="w-4 h-4" />
                            <span>Added to cart!</span>
                          </p>
                        )}
                      </div>

                      {/* Add Button */}
                      <button
                        onClick={() => handleAddToCart(product)}
                        disabled={isAdded || outOfStock}
                        className={`px-6 py-3 rounded-lg font-semibold transition flex items-center space-x-2 ${
                          isAdded
                            ? 'bg-green-500 text-white cursor-not-allowed'
                            : outOfStock
                            ? 'bg-gray-500 text-gray-300 cursor-not-allowed'
                            : 'bg-[#E3C77A] text-[#0F2E23] hover:bg-[#c4a95d] hover:scale-105'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <ShoppingCart className="w-5 h-5" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="w-5 h-5" />
                            <span>{outOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
                          </>
                        )}
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="bg-[#121212]/50 px-6 py-4 border-t border-[#7C9A87]/30">
              <div className="flex items-center justify-between">
                <label className="flex items-center space-x-2 text-[#F4F4F4] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dontShowAgain}
                    onChange={(e) => setDontShowAgain(e.target.checked)}
                    className="w-4 h-4 bg-[#121212] border-[#7C9A87] text-[#E3C77A] rounded focus:ring-[#E3C77A]"
                  />
                  <span className="text-sm">Don't show this reminder again</span>
                </label>

                <button
                  onClick={handleDismiss}
                  className="bg-[#7C9A87] text-[#0F2E23] px-6 py-2 rounded-lg font-semibold hover:bg-[#6a8575] transition"
                >
                  Continue to Checkout
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
