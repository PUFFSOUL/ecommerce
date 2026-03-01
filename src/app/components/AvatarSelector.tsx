import { Check } from 'lucide-react';
import { motion } from 'motion/react';

// Available avatar icons - can be managed by admin
export const AVATAR_ICONS = [
  { id: 'leaf', emoji: '🍃', name: 'Leaf' },
  { id: 'fire', emoji: '🔥', name: 'Fire' },
  { id: 'cloud', emoji: '☁️', name: 'Cloud' },
  { id: 'star', emoji: '⭐', name: 'Star' },
  { id: 'herb', emoji: '🌿', name: 'Herb' },
  { id: 'sparkle', emoji: '✨', name: 'Sparkle' },
  { id: 'moon', emoji: '🌙', name: 'Moon' },
  { id: 'sun', emoji: '☀️', name: 'Sun' },
  { id: 'flower', emoji: '🌸', name: 'Flower' },
  { id: 'tree', emoji: '🌳', name: 'Tree' },
  { id: 'rainbow', emoji: '🌈', name: 'Rainbow' },
  { id: 'lightning', emoji: '⚡', name: 'Lightning' },
];

interface AvatarSelectorProps {
  selected: string;
  onSelect: (iconId: string) => void;
  size?: 'sm' | 'md' | 'lg';
}

export function AvatarSelector({ selected, onSelect, size = 'md' }: AvatarSelectorProps) {
  const sizeClasses = {
    sm: 'w-10 h-10 text-xl',
    md: 'w-14 h-14 text-2xl',
    lg: 'w-20 h-20 text-4xl',
  };

  return (
    <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
      {AVATAR_ICONS.map((icon, index) => (
        <motion.button
          key={icon.id}
          type="button"
          onClick={() => onSelect(icon.id)}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: index * 0.05 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          className={`${sizeClasses[size]} rounded-full flex items-center justify-center transition-all relative ${
            selected === icon.id
              ? 'bg-gradient-to-br from-[#C8A97E] to-[#a88b68] shadow-lg ring-4 ring-[#C8A97E]/30'
              : 'bg-[#7C9A87] hover:bg-[#C8A97E]/20'
          }`}
          title={icon.name}
        >
          <span>{icon.emoji}</span>
          {selected === icon.id && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-1 -right-1 bg-[#1E3A34] rounded-full p-1"
            >
              <Check className="w-3 h-3 text-white" />
            </motion.div>
          )}
        </motion.button>
      ))}
    </div>
  );
}

// Component to display selected avatar
interface AvatarDisplayProps {
  iconId?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function AvatarDisplay({ iconId = 'leaf', size = 'md', className = '' }: AvatarDisplayProps) {
  const icon = AVATAR_ICONS.find(i => i.id === iconId) || AVATAR_ICONS[0];
  
  const sizeClasses = {
    xs: 'w-6 h-6 text-sm',
    sm: 'w-8 h-8 text-lg',
    md: 'w-12 h-12 text-2xl',
    lg: 'w-16 h-16 text-3xl',
    xl: 'w-24 h-24 text-5xl',
  };

  return (
    <div
      className={`${sizeClasses[size]} rounded-full bg-gradient-to-br from-[#C8A97E] to-[#a88b68] flex items-center justify-center shadow-md ${className}`}
      title={icon.name}
    >
      <span>{icon.emoji}</span>
    </div>
  );
}