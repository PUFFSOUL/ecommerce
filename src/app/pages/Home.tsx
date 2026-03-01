import { Link } from 'react-router';
import { motion } from 'motion/react';
import { useState, useEffect } from 'react';
import { ArrowRight, Sparkles, Truck, Package, ShieldCheck } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { apiCall } from '../../lib/supabase';

interface Category {
  id: string;
  name: string;
  image: string;
  order: number;
}

// Star component for twinkling effect
function Star({ delay, size, top, left, layer }: { delay: number; size: number; top: string; left: string; layer: number }) {
  const opacity = layer === 1 ? 0.3 : layer === 2 ? 0.5 : 0.7;
  const blur = layer === 1 ? 'blur(1px)' : layer === 2 ? 'blur(0.5px)' : 'blur(0px)';
  
  return (
    <motion.div
      className="absolute rounded-full bg-white"
      style={{
        top,
        left,
        width: `${size}px`,
        height: `${size}px`,
        filter: blur,
      }}
      initial={{ opacity: 0 }}
      animate={{
        opacity: [opacity * 0.2, opacity, opacity * 0.3, opacity, opacity * 0.2],
        scale: [1, 1.2, 0.8, 1.2, 1],
      }}
      transition={{
        duration: 3 + Math.random() * 2,
        delay: delay,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    />
  );
}

// Generate random stars for different layers
function generateStars(count: number, layer: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `star-${layer}-${i}`,
    delay: Math.random() * 3,
    size: layer === 1 ? 1 + Math.random() * 2 : layer === 2 ? 2 + Math.random() * 2 : 2 + Math.random() * 3,
    top: `${Math.random() * 60}%`, // Keep stars in upper portion
    left: `${Math.random() * 100}%`,
    layer,
  }));
}

export default function Home() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [stars] = useState(() => [
    ...generateStars(30, 1), // Background layer - smallest, most blurred
    ...generateStars(20, 2), // Middle layer
    ...generateStars(15, 3), // Foreground layer - largest, sharpest
  ]);

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    try {
      const data = await apiCall('/categories');
      setCategories(data);
    } catch (error) {
      console.error('Failed to load categories:', error);
      // Fallback categories if none exist
      setCategories([
        { id: '1', name: 'E-Liquids', image: 'https://images.unsplash.com/photo-1644313375621-9aa7c35cacbb?w=800', order: 0 },
        { id: '2', name: 'Bongs & Water Pipes', image: 'https://images.unsplash.com/photo-1760134703597-b1af11ecd019?w=800', order: 1 },
        { id: '3', name: 'Grinders', image: 'https://images.unsplash.com/photo-1605570381616-4d1dc384e9e8?w=800', order: 2 },
        { id: '4', name: 'Vaporizers & Portable Devices', image: 'https://images.unsplash.com/photo-1644313375621-9aa7c35cacbb?w=800', order: 3 },
      ]);
    }
  }

  return (
    <div className="bg-[#F2EFEA]">
      {/* Hero Section - Cinematic with Better Gradient Blend */}
      <section className="relative h-screen overflow-hidden">
        {/* Background Image with Enhanced Overlay */}
        <div className="absolute inset-0">
          <ImageWithFallback
            src="https://images.unsplash.com/photo-1627769916472-3e8e3efa6dfb?w=1920"
            alt="Atmospheric smoke"
            className="w-full h-full object-cover"
          />
          {/* Seamless Multi-layer gradient blend - Green to Black to White */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#1E3A34] via-[#1E3A34]/85 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#2B2B2B]/60 via-40% to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent via-60% to-[#F2EFEA]" />
          <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-[#F2EFEA] via-[#F2EFEA]/80 to-transparent" />
          
          {/* Twinkling Stars - Multiple Layers for Depth */}
          <div className="absolute inset-0 pointer-events-none">
            {stars.map((star) => (
              <Star
                key={star.id}
                delay={star.delay}
                size={star.size}
                top={star.top}
                left={star.left}
                layer={star.layer}
              />
            ))}
          </div>
        </div>

        {/* Hero Content */}
        <div className="relative h-full flex items-center justify-center text-center px-4">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="mb-6 flex justify-center"
            >
              <motion.div
                animate={{ 
                  rotate: [0, 5, -5, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ 
                  repeat: Infinity, 
                  duration: 3,
                  ease: "easeInOut"
                }}
              >
                <Sparkles className="w-16 h-16 text-[#C8A97E]" />
              </motion.div>
            </motion.div>
            
            <motion.h1 
              className="text-5xl sm:text-6xl md:text-7xl lg:text-9xl font-bold text-[#F2EFEA] mb-6 tracking-tight px-4"
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              Puff <span className="text-[#C8A97E]">Soul</span>
            </motion.h1>
            
            <motion.p 
              className="text-lg sm:text-xl md:text-2xl lg:text-3xl text-[#C8A97E] mb-8 max-w-2xl mx-auto font-bold px-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              Elevate Your Experience with Premium Accessories
            </motion.p>
            
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.8 }}
            >
              <Link
                to="/shop"
                className="inline-flex items-center space-x-2 bg-[#C8A97E] text-white px-6 sm:px-8 md:px-10 py-3 sm:py-4 md:py-5 rounded-full font-bold text-base sm:text-lg hover:bg-[#a88b68] transition-all hover:scale-105 hover:shadow-2xl"
              >
                <span>Explore Collection</span>
                <motion.div
                  animate={{ x: [0, 5, 0] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                >
                  <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6" />
                </motion.div>
              </Link>
            </motion.div>
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          <div className="w-6 h-10 border-2 border-[#C8A97E] rounded-full flex items-start justify-center p-2">
            <motion.div
              className="w-1.5 h-1.5 bg-[#C8A97E] rounded-full"
              animate={{ y: [0, 12, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
            />
          </div>
        </motion.div>
      </section>

      {/* Featured Categories */}
      <section className="py-24 px-4 bg-gradient-to-b from-[#F2EFEA] to-white">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <motion.h2 
              className="text-5xl md:text-7xl font-bold text-[#2B2B2B] mb-6 tracking-tight"
              whileHover={{ scale: 1.02 }}
            >
              Shop by Category
            </motion.h2>
            <p className="text-[#1E3A34] text-xl font-medium">
              Discover our curated collection of premium accessories
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((category, index) => (
              <motion.div
                key={category.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.05, y: -5 }}
                onMouseEnter={() => setHoveredCategory(category.id)}
                onMouseLeave={() => setHoveredCategory(null)}
                className="group cursor-pointer"
              >
                <Link to="/shop">
                  <div className="relative h-80 rounded-2xl overflow-hidden shadow-lg">
                    <ImageWithFallback
                      src={category.image}
                      alt={category.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className={`absolute inset-0 bg-gradient-to-t from-[#1E3A34] via-[#1E3A34]/50 to-transparent transition-opacity duration-300 ${
                      hoveredCategory === category.id ? 'opacity-95' : 'opacity-80'
                    }`} />
                    <div className="absolute bottom-0 left-0 right-0 p-6">
                      <motion.h3 
                        className="text-[#F2EFEA] text-2xl font-bold mb-2"
                        animate={hoveredCategory === category.id ? { x: 5 } : { x: 0 }}
                      >
                        {category.name}
                      </motion.h3>
                      <motion.span 
                        className="text-[#C8A97E] flex items-center space-x-2 font-semibold"
                        animate={hoveredCategory === category.id ? { x: 5 } : { x: 0 }}
                      >
                        <span>Shop Now</span>
                        <motion.div
                          animate={hoveredCategory === category.id ? { x: 5 } : { x: 0 }}
                        >
                          <ArrowRight className="w-5 h-5" />
                        </motion.div>
                      </motion.span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-20 px-4 bg-[#7C9A87]">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold text-[#2B2B2B] mb-4">
              Why Choose PUFF SOUL?
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: Truck,
                title: 'Fast Delivery',
                description: 'Same-day delivery available across Nairobi County'
              },
              {
                icon: Package,
                title: 'Discreet Packaging',
                description: 'All orders shipped in unmarked, secure packaging'
              },
              {
                icon: ShieldCheck,
                title: 'Quality Guarantee',
                description: '30-day return policy on all products'
              },
            ].map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.05, y: -10 }}
                className="text-center p-8 rounded-2xl bg-white border-2 border-[#1E3A34]/30 hover:border-[#C8A97E] hover:shadow-2xl transition-all cursor-pointer"
              >
                <motion.div 
                  className="flex justify-center mb-4"
                  whileHover={{ rotate: 360 }}
                  transition={{ duration: 0.6 }}
                >
                  <feature.icon className="w-12 h-12 text-[#C8A97E]" />
                </motion.div>
                <h3 className="text-[#2B2B2B] text-2xl font-bold mb-4">
                  {feature.title}
                </h3>
                <p className="text-[#1E3A34] font-medium">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl md:text-5xl font-bold text-[#2B2B2B] mb-6">
              Join the Puff Soul Community
            </h2>
            <p className="text-[#1E3A34] text-lg mb-8">
              Sign up today and start earning loyalty points with every purchase
            </p>
            <Link
              to="/customer/signup"
              className="inline-flex items-center space-x-2 bg-[#1E3A34] text-[#F2EFEA] px-8 py-4 rounded-full font-semibold hover:bg-[#152d28] transition-all hover:scale-105"
            >
              <span>Create Account</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}