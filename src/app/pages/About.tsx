import { useState } from 'react';
import { motion } from 'motion/react';
import { Target, Heart, Globe, Zap, Check } from 'lucide-react';

const values = [
  {
    id: 'quality',
    title: 'Premium Quality',
    icon: Target,
    color: '#C8A97E',
    description: 'We meticulously curate every product in our collection, ensuring only the finest smoking accessories and natural products reach your hands. Our commitment to excellence means rigorous testing, careful selection, and partnerships with trusted suppliers who share our values.',
    features: ['Verified & Trusted', 'Lab Tested', 'Certified Suppliers', 'Quality Guaranteed'],
    stat: '100%',
    statLabel: 'Quality Tested'
  },
  {
    id: 'wellness',
    title: 'Wellness First',
    icon: Heart,
    color: '#7C9A87',
    description: 'Your wellbeing is at the heart of everything we do. We prioritize safe, clean products that enhance your experience while maintaining the highest standards of health and safety. Every item is carefully selected with your wellness in mind.',
    features: ['Health-Conscious Selection', 'Safe Materials', 'Expert Guidance', 'Transparent Sourcing'],
    stat: '100%',
    statLabel: 'Customer Satisfaction'
  },
  {
    id: 'community',
    title: 'Community Impact',
    icon: Globe,
    color: '#1E3A34',
    description: 'Puff Soul is more than a store—we\'re a community. We believe in giving back to the culture that inspires us, supporting local initiatives, and building connections with our customers. Your purchase helps us make a positive impact in Nairobi and beyond.',
    features: ['Local First', 'Community Events', 'Educational Resources', 'Sustainable Practices'],
    stat: '500+',
    statLabel: 'Happy Customers'
  },
  {
    id: 'reliable',
    title: 'Fast & Reliable',
    icon: Zap,
    color: '#C8A97E',
    description: 'Time matters. We offer same-day delivery across Nairobi County with discreet, secure packaging. Our efficient logistics and dedicated team ensure your order arrives quickly and safely, every single time.',
    features: ['Same-Day Delivery', 'Discreet Packaging', 'Order Tracking', '24/7 Support'],
    stat: '2hrs',
    statLabel: 'Average Delivery Time'
  }
];

export default function About() {
  const [activeTab, setActiveTab] = useState('quality');
  const activeValue = values.find(v => v.id === activeTab) || values[0];
  const ActiveIcon = activeValue.icon;

  return (
    <div className="min-h-screen bg-[#F2EFEA] py-12 sm:py-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div 
          className="text-center mb-8 sm:mb-12"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold text-[#2B2B2B] mb-4">
            About Puff Soul
          </h1>
          <p className="text-[#1E3A34] text-lg sm:text-xl max-w-2xl mx-auto px-4">
            Your premier destination for premium smoking accessories in Nairobi
          </p>
        </motion.div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap justify-center gap-2 sm:gap-4 mb-8 sm:mb-12 overflow-x-auto pb-2">
          {values.map((value) => {
            const Icon = value.icon;
            return (
              <motion.button
                key={value.id}
                onClick={() => setActiveTab(value.id)}
                className={`flex items-center space-x-2 px-4 sm:px-6 py-2 sm:py-3 rounded-full font-semibold transition-all whitespace-nowrap text-sm sm:text-base ${
                  activeTab === value.id
                    ? 'bg-[#1E3A34] text-[#F2EFEA] shadow-lg scale-105'
                    : 'bg-white text-[#1E3A34] hover:bg-[#1E3A34]/10'
                }`}
                whileHover={{ scale: activeTab === value.id ? 1.05 : 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="hidden sm:inline">{value.title}</span>
                <span className="sm:hidden">{value.title.split(' ')[0]}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Content Area */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white rounded-3xl p-8 md:p-12 shadow-lg border border-[#7C9A87]/20"
        >
          {/* Header with Icon */}
          <div className="flex items-center gap-4 mb-6">
            <div 
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ backgroundColor: activeValue.color }}
            >
              <ActiveIcon className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-4xl font-bold text-[#2B2B2B]">
              {activeValue.title}
            </h2>
          </div>

          {/* Description */}
          <p className="text-[#1E3A34] text-lg leading-relaxed mb-8">
            {activeValue.description}
          </p>

          {/* Features List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {activeValue.features.map((feature) => (
              <div key={feature} className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-[#C8A97E] flex items-center justify-center flex-shrink-0">
                  <Check className="w-4 h-4 text-white" />
                </div>
                <span className="text-[#2B2B2B] font-medium">{feature}</span>
              </div>
            ))}
          </div>

          {/* Stat Display */}
          <div 
            className="rounded-2xl p-8 text-center"
            style={{ backgroundColor: activeValue.color }}
          >
            <div className="text-6xl font-bold text-white mb-2">
              {activeValue.stat}
            </div>
            <div className="text-xl text-white/90">
              {activeValue.statLabel}
            </div>
          </div>
        </motion.div>

        {/* Company Story Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-12 bg-white rounded-3xl p-8 md:p-12 shadow-lg border border-[#7C9A87]/20"
        >
          <h2 className="text-3xl font-bold text-[#2B2B2B] mb-6">Our Story</h2>
          <div className="space-y-4 text-[#1E3A34] text-lg leading-relaxed">
            <p>
              Founded with a passion for quality and customer satisfaction, Puff Soul has become
              Nairobi's trusted source for premium smoking accessories. We've built our reputation
              on offering an extensive selection of E-Liquids, Bongs & Water Pipes, Grinders,
              Vaporizers, Rolling Papers, and much more.
            </p>
            <p>
              Our commitment to excellence extends beyond our products. We believe in rewarding our
              loyal customers, which is why we've created our exclusive loyalty points program.
              Every purchase brings you closer to exciting rewards and discounts.
            </p>
            <p>
              Join the Puff Soul community today and experience the difference that quality,
              care, and commitment make.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}