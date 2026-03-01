import { useState, useEffect, useRef } from 'react';
import { apiCall } from '../../lib/supabase';
import { Search, Loader2, X, MapPin, Navigation } from 'lucide-react';

interface AddressComponents {
  address: string;
  city: string;
  postalCode: string;
}

interface AddressAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onAddressSelect: (components: AddressComponents) => void;
  placeholder?: string;
  className?: string;
}

interface Prediction {
  description: string;
  place_id: string;
}

export default function AddressAutocomplete({
  value,
  onChange,
  onAddressSelect,
  placeholder,
  className
}: AddressAutocompleteProps) {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLoadingPredictions, setIsLoadingPredictions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
        setSelectedIndex(-1);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch predictions from server
  async function fetchPredictions(input: string) {
    if (!input || input.length < 3) {
      setPredictions([]);
      setShowDropdown(false);
      return;
    }

    setIsLoadingPredictions(true);
    console.log('🔍 Fetching Google Maps predictions for:', input);

    try {
      const data = await apiCall(`/maps/autocomplete?input=${encodeURIComponent(input)}`);
      console.log('📍 Google Maps response:', data);

      if (data.predictions && data.predictions.length > 0) {
        console.log(`✅ Found ${data.predictions.length} location suggestions`);
        setPredictions(data.predictions);
        setShowDropdown(true);
      } else if (data.status === 'ZERO_RESULTS') {
        console.log('⚠️ No locations found for:', input);
        setPredictions([]);
        setShowDropdown(false);
      } else if (data.error) {
        console.error('❌ Google Maps API error:', data.error);
        setPredictions([]);
        setShowDropdown(false);
      } else {
        setPredictions([]);
        setShowDropdown(false);
      }
    } catch (error) {
      console.error('❌ Error fetching predictions:', error);
      setPredictions([]);
      setShowDropdown(false);
    } finally {
      setIsLoadingPredictions(false);
    }
  }

  // Handle input change with debouncing
  function handleInputChange(newValue: string) {
    onChange(newValue);

    // Clear existing timer
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    // Show immediate feedback for short inputs
    if (newValue.length < 3) {
      setPredictions([]);
      setShowDropdown(false);
    }

    // Set new timer - reduced to 300ms for faster response
    debounceTimer.current = setTimeout(() => {
      fetchPredictions(newValue);
    }, 300);
  }

  // Handle prediction selection
  async function handleSelectPrediction(prediction: Prediction) {
    onChange(prediction.description);
    setShowDropdown(false);
    setPredictions([]);
    setSelectedIndex(-1);

    try {
      // Fetch place details from server
      const data = await apiCall(`/maps/place-details?place_id=${encodeURIComponent(prediction.place_id)}`);

      if (data.result) {
        let city = '';
        let postalCode = '';

        // Extract address components
        if (data.result.address_components) {
          for (const component of data.result.address_components) {
            const types = component.types;

            if (types.includes('locality') || types.includes('sublocality_level_1')) {
              city = component.long_name;
            }
            if (types.includes('administrative_area_level_1') && !city) {
              city = component.long_name;
            }
            if (types.includes('postal_code')) {
              postalCode = component.long_name;
            }
          }
        }

        onAddressSelect({
          address: prediction.description,
          city,
          postalCode
        });
      }
    } catch (error) {
      console.error('Error fetching place details:', error);
      // Still call onAddressSelect with basic info even if details fetch fails
      onAddressSelect({
        address: prediction.description,
        city: '',
        postalCode: ''
      });
    }
  }

  // Handle keyboard navigation
  function handleKeyDown(e: React.KeyboardEvent) {
    if (!showDropdown || predictions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < predictions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0) {
          handleSelectPrediction(predictions[selectedIndex]);
        }
        break;
      case 'Escape':
        setShowDropdown(false);
        setSelectedIndex(-1);
        break;
    }
  }

  // Clear input
  function handleClearInput() {
    onChange('');
    setPredictions([]);
    setShowDropdown(false);
    setSelectedIndex(-1);
  }

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        {/* Search icon */}
        <Search className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none transition-colors ${
          value.length >= 3 ? 'text-[#E3C77A]' : 'text-[#7C9A87]/60'
        }`} />
        
        <input
          type="text"
          value={value}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => {
            if (predictions.length > 0) {
              setShowDropdown(true);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || "Search location..."}
          className={`${className} pl-12 pr-12`}
          autoComplete="off"
        />
        
        {/* Clear/Loading icon */}
        <div className="absolute right-4 top-1/2 -translate-y-1/2">
          {isLoadingPredictions ? (
            <Loader2 className="w-5 h-5 text-[#E3C77A] animate-spin" />
          ) : value.length > 0 ? (
            <button
              type="button"
              onClick={handleClearInput}
              className="p-1 hover:bg-[#7C9A87]/20 rounded-full transition-colors"
            >
              <X className="w-4 h-4 text-[#7C9A87] hover:text-[#E3C77A]" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Clean dropdown matching the reference design */}
      {showDropdown && predictions.length > 0 && (
        <div className="absolute z-50 w-full mt-2 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden">
          {/* Results list */}
          <div className="max-h-80 overflow-y-auto custom-scrollbar-light">
            {predictions.map((prediction, index) => {
              const parts = prediction.description.split(',');
              const mainAddress = parts[0].trim();
              const subAddress = parts.slice(1).join(',').trim();
              
              return (
                <button
                  key={prediction.place_id}
                  type="button"
                  onClick={() => handleSelectPrediction(prediction)}
                  className={`
                    w-full text-left px-5 py-4 transition-all duration-150
                    border-b border-gray-100 last:border-b-0
                    hover:bg-gray-50
                    focus:outline-none focus:bg-gray-50
                    ${selectedIndex === index ? 'bg-gray-50' : ''}
                  `}
                >
                  <div className="flex items-start gap-0">
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-[#2B2B2B] text-base mb-1 leading-tight">
                        {mainAddress}
                      </div>
                      {subAddress && (
                        <div className="text-sm text-gray-600 leading-tight">
                          {subAddress}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          
          {/* Google attribution */}
          <div className="px-5 py-2.5 bg-gray-50 border-t border-gray-200 flex items-center justify-end">
            <span className="text-[10px] text-gray-500 mr-1">Powered by</span>
            <svg width="50" height="16" viewBox="0 0 50 16" fill="none">
              <path d="M19.8 8c0-.7-.1-1.3-.2-2h-4.4v1.5h2.5c-.1.6-.5 1.2-1 1.5v1.2h1.6c1-.9 1.5-2.2 1.5-3.7z" fill="#4285F4"/>
              <path d="M15.2 13.2c1.4 0 2.5-.5 3.4-1.3l-1.6-1.2c-.5.3-1 .5-1.8.5-1.4 0-2.5-1-2.9-2.2h-1.7v1.2c.8 1.7 2.5 2.7 4.6 2.7z" fill="#34A853"/>
              <path d="M12.3 9c-.1-.3-.1-.7-.1-1s.1-.7.1-1V5.8h-1.7c-.3.6-.5 1.3-.5 2s.2 1.4.5 2l1.7-1.3z" fill="#FBBC05"/>
              <path d="M15.2 5.8c.8 0 1.5.3 2 .8l1.5-1.5c-.9-.9-2.1-1.4-3.5-1.4-2.1 0-3.9 1.2-4.6 2.9l1.7 1.3c.4-1.2 1.5-2.1 2.9-2.1z" fill="#EA4335"/>
              <text x="21" y="11.5" fill="#5F6368" style={{ fontSize: '7px', fontFamily: 'Arial, sans-serif' }}>Google</text>
            </svg>
          </div>
        </div>
      )}

      {/* Empty state when typing but no results */}
      {showDropdown && !isLoadingPredictions && predictions.length === 0 && value.length >= 3 && (
        <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-xl p-8 text-center">
          <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-800 text-sm font-semibold mb-1">No locations found</p>
          <p className="text-gray-500 text-xs">Try a different search term</p>
        </div>
      )}

      <style>{`
        .custom-scrollbar-light::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar-light::-webkit-scrollbar-track {
          background: #f5f5f5;
        }
        .custom-scrollbar-light::-webkit-scrollbar-thumb {
          background: #d1d5db;
          border-radius: 3px;
        }
        .custom-scrollbar-light::-webkit-scrollbar-thumb:hover {
          background: #9ca3af;
        }
      `}</style>
    </div>
  );
}