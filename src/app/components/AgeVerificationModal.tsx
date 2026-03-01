import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Leaf, Sparkles } from 'lucide-react';

// Leaf component for floating animation
function FloatingLeaf({ delay, duration, startX, startY }: { delay: number; duration: number; startX: number; startY: number }) {
  return (
    <motion.div
      className="absolute text-[#7C9A87]/30"
      style={{ left: `${startX}%`, top: `${startY}%` }}
      animate={{
        y: [0, -200, -400],
        x: [0, Math.random() * 100 - 50, Math.random() * 100 - 50],
        rotate: [0, 360, 720],
        opacity: [0, 0.6, 0],
      }}
      transition={{
        duration,
        repeat: Infinity,
        delay,
        ease: "easeInOut"
      }}
    >
      <Leaf className="w-6 h-6" />
    </motion.div>
  );
}

export function AgeVerificationModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isHoveringEnter, setIsHoveringEnter] = useState(false);

  useEffect(() => {
    // Check if user has already verified their age
    const hasVerified = localStorage.getItem('ageVerified');
    if (!hasVerified) {
      setIsOpen(true);
      // Prevent scrolling when modal is open
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  function handleVerify(isOfAge: boolean) {
    if (isOfAge) {
      localStorage.setItem('ageVerified', 'true');
      setIsOpen(false);
      document.body.style.overflow = 'unset';
    } else {
      // Redirect away
      window.location.href = 'https://www.google.com';
    }
  }

  // Generate floating leaves
  const leaves = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    delay: Math.random() * 5,
    duration: 8 + Math.random() * 4,
    startX: Math.random() * 100,
    startY: Math.random() * 100 + 50, // Start from bottom half
  }));

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Dark Green Background */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0d1f1a] via-[#1E3A34] to-[#0d1f1a]" />

          {/* Floating Leaves */}
          {leaves.map((leaf) => (
            <FloatingLeaf
              key={leaf.id}
              delay={leaf.delay}
              duration={leaf.duration}
              startX={leaf.startX}
              startY={leaf.startY}
            />
          ))}

          {/* Dotted Circle Background Pattern */}
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
          >
            {/* Outer dotted circle */}
            <motion.div
              className="absolute w-[500px] h-[500px] rounded-full border-2 border-dashed border-[#7C9A87]/20"
              animate={{ rotate: 360 }}
              transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
            />
            {/* Middle dotted circle */}
            <motion.div
              className="absolute w-[400px] h-[400px] rounded-full border-2 border-dashed border-[#7C9A87]/30"
              animate={{ rotate: -360 }}
              transition={{ duration: 45, repeat: Infinity, ease: "linear" }}
            />
          </motion.div>

          {/* Main Content Card */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: "spring", duration: 0.8, bounce: 0.3 }}
            className="relative z-10 flex flex-col items-center max-w-lg w-full"
          >
            {/* Top Leaf Icon in Circle */}
            <motion.div
              className="mb-6"
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              <div className="w-20 h-20 rounded-full bg-[#C8A97E]/20 backdrop-blur-sm border-2 border-[#C8A97E]/40 flex items-center justify-center">
                <Leaf className="w-10 h-10 text-[#C8A97E]" />
              </div>
            </motion.div>

            {/* Main Circle with 21+ */}
            <motion.div
              className="relative w-64 h-64 rounded-full bg-gradient-to-br from-[#7C9A87]/30 to-[#1E3A34]/50 backdrop-blur-md border border-[#7C9A87]/40 flex flex-col items-center justify-center mb-8 shadow-2xl"
              animate={{
                boxShadow: [
                  '0 0 40px 10px rgba(124, 154, 135, 0.2)',
                  '0 0 60px 20px rgba(124, 154, 135, 0.3)',
                  '0 0 40px 10px rgba(124, 154, 135, 0.2)',
                ]
              }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              {/* Small orbiting dots */}
              <motion.div
                className="absolute w-3 h-3 bg-[#C8A97E] rounded-full"
                style={{ top: '10%', left: '50%', marginLeft: '-6px' }}
                animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <motion.div
                className="absolute w-3 h-3 bg-[#7C9A87] rounded-full"
                style={{ bottom: '10%', left: '50%', marginLeft: '-6px' }}
                animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity, delay: 1 }}
              />

              <motion.div
                className="text-8xl font-bold text-white mb-2"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                21
              </motion.div>
              <div className="text-3xl font-bold text-white/90">+</div>
            </motion.div>

            {/* Age Verification Text */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-center mb-8"
            >
              <h2 className="text-3xl font-bold text-white mb-3">
                Age Verification
              </h2>
              <p className="text-[#C8A97E] text-lg">
                Confirm you're 21+ to explore premium cannabis accessories
              </p>
            </motion.div>

            {/* Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="w-full space-y-4 px-8"
            >
              {/* Enter Button */}
              <motion.button
                onMouseEnter={() => setIsHoveringEnter(true)}
                onMouseLeave={() => setIsHoveringEnter(false)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleVerify(true)}
                className="relative w-full py-4 px-8 rounded-full bg-gradient-to-r from-[#C8A97E] to-[#7C9A87] text-white font-bold text-lg overflow-hidden shadow-xl"
              >
                {/* Shimmer effect */}
                {isHoveringEnter && (
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ duration: 0.6, repeat: Infinity }}
                  />
                )}
                <span className="relative z-10 flex items-center justify-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  I'm 21 or Older - Enter
                  <Sparkles className="w-5 h-5" />
                </span>
              </motion.button>

              {/* Under 21 Button */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleVerify(false)}
                className="w-full py-4 px-8 rounded-full bg-transparent border-2 border-[#7C9A87]/50 text-[#7C9A87] font-bold text-lg hover:bg-[#7C9A87]/10 transition-all"
              >
                I'm Under 21
              </motion.button>
            </motion.div>

            {/* Legal Notice */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="flex items-center gap-2 text-[#7C9A87]/60 text-sm text-center mt-6 px-8"
            >
              <Sparkles className="w-4 h-4 flex-shrink-0" />
              <p>Premium Quality • Legal Age Required</p>
              <Sparkles className="w-4 h-4 flex-shrink-0" />
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}