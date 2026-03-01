import { useState } from 'react';
import { X, MapPin } from 'lucide-react';

interface RegionSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRegion: (county: string, subcounty: string, ward: string) => void;
}

// Kenya regions data - Nairobi and surrounding delivery areas
const deliveryRegions = {
  'Nairobi': {
    'Westlands': ['Kitisuru', 'Parklands/Highridge', 'Karura', 'Kangemi', 'Mountain View'],
    'Dagoretti North': ['Kilimani', 'Kawangware', 'Gatina', 'Kileleshwa', 'Kabiro'],
    'Dagoretti South': ['Mutuini', 'Ngando', 'Riruta', 'Uthiru/Ruthimitu', 'Waithaka'],
    'Langata': ['Karen', 'Nairobi West', 'Mugumo-ini', 'South C', 'Nyayo Highrise'],
    'Kibra': ['Laini Saba', 'Lindi', 'Makina', 'Woodley/Kenyatta Golf Course', 'Sarang\'ombe'],
    'Roysambu': ['Githurai', 'Kahawa West', 'Zimmerman', 'Roysambu', 'Kahawa'],
    'Kasarani': ['Clay City', 'Mwiki', 'Njamba', 'Njiru', 'Ruai'],
    'Ruaraka': ['Baba Dogo', 'Utalii', 'Mathare North', 'Lucky Summer', 'Korogocho'],
    'Embakasi South': ['Imara Daima', 'Kwa Njenga', 'Kwa Reuben', 'Pipeline', 'Kware'],
    'Embakasi North': ['Kariobangi North', 'Dandora Area I', 'Dandora Area II', 'Dandora Area III', 'Dandora Area IV'],
    'Embakasi Central': ['Kayole North', 'Kayole Central', 'Kayole South', 'Komarock', 'Matopeni/Spring Valley'],
    'Embakasi East': ['Upper Savannah', 'Lower Savannah', 'Embakasi', 'Utawala', 'Mihang\'o'],
    'Embakasi West': ['Umoja I', 'Umoja II', 'Mowlem', 'Kariobangi South'],
    'Makadara': ['Maringo/Hamza', 'Viwandani', 'Harambee', 'Makongeni'],
    'Kamukunji': ['Pumwani', 'Eastleigh North', 'Eastleigh South', 'Airbase', 'California'],
    'Starehe': ['Nairobi Central', 'Ngara', 'Pangani', 'Ziwani/Kariokor', 'Landimawe', 'Nairobi South'],
    'Mathare': ['Hospital', 'Mabatini', 'Huruma', 'Ngei', 'Mlango Kubwa', 'Kiamaiko']
  },
  'Kiambu': {
    'Thika Town': ['Township', 'Kamenu', 'Hospital', 'Gatuanyaga', 'Ngoliba'],
    'Ruiru': ['Biashara', 'Gatongora', 'Kahawa Sukari', 'Kahawa Wendani', 'Kiuu', 'Mwiki', 'Mwihoko'],
    'Juja': ['Juja', 'Witeithie', 'Theta', 'Kalimoni', 'Murera'],
    'Kiambu Town': ['Township', 'Riabai', 'Ndumberi', 'Tinganga'],
    'Kikuyu': ['Kikuyu', 'Kinoo', 'Nachu', 'Sigona', 'Karai'],
    'Limuru': ['Bibirioni', 'Limuru Central', 'Limuru East', 'Ndeiya', 'Ngecha Tigoni']
  },
  'Machakos': {
    'Athi River': ['Athi River', 'Kinanie', 'Syokimau/Mulolongo'],
    'Mlolongo': ['Mlolongo', 'Syokimau', 'Gateway']
  }
};

export default function RegionSelector({ isOpen, onClose, onSelectRegion }: RegionSelectorProps) {
  const [selectedTab, setSelectedTab] = useState<'county' | 'subcounty' | 'ward'>('county');
  const [selectedCounty, setSelectedCounty] = useState<string>('');
  const [selectedSubcounty, setSelectedSubcounty] = useState<string>('');
  const [selectedWard, setSelectedWard] = useState<string>('');

  if (!isOpen) return null;

  const counties = Object.keys(deliveryRegions);
  const subcounties = selectedCounty 
    ? Object.keys(deliveryRegions[selectedCounty as keyof typeof deliveryRegions]) 
    : [];
  const wards = selectedCounty && selectedSubcounty 
    ? deliveryRegions[selectedCounty as keyof typeof deliveryRegions][selectedSubcounty] || []
    : [];

  function handleCountySelect(county: string) {
    setSelectedCounty(county);
    setSelectedSubcounty('');
    setSelectedWard('');
    setSelectedTab('subcounty');
  }

  function handleSubcountySelect(subcounty: string) {
    setSelectedSubcounty(subcounty);
    setSelectedWard('');
    setSelectedTab('ward');
  }

  function handleWardSelect(ward: string) {
    setSelectedWard(ward);
    onSelectRegion(selectedCounty, selectedSubcounty, ward);
    onClose();
    // Reset for next time
    setSelectedCounty('');
    setSelectedSubcounty('');
    setSelectedWard('');
    setSelectedTab('county');
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-center p-0 md:p-4">
      <div className="bg-white w-full md:max-w-lg md:rounded-2xl rounded-t-2xl max-h-[85vh] md:max-h-[80vh] flex flex-col animate-slide-up">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#2B2B2B]">Select Region</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 py-3 border-b border-gray-200 flex gap-6">
          {/* County tab */}
          <button
            onClick={() => setSelectedTab('county')}
            className={`pb-2 px-1 text-sm font-medium transition-all relative ${
              selectedTab === 'county'
                ? 'text-[#1E3A34]'
                : 'text-gray-500'
            }`}
          >
            County
            {selectedTab === 'county' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#7C9A87]" />
            )}
          </button>
          
          {/* Subcounty tab - shows selected subcounty name or "Subcounty" */}
          <button
            onClick={() => selectedCounty && setSelectedTab('subcounty')}
            disabled={!selectedCounty}
            className={`pb-2 px-1 text-sm font-medium transition-all relative ${
              selectedTab === 'subcounty'
                ? 'text-[#1E3A34]'
                : selectedCounty ? 'text-gray-500' : 'text-gray-300 cursor-not-allowed'
            }`}
          >
            {selectedSubcounty || 'Subcounty'}
            {selectedTab === 'subcounty' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#7C9A87]" />
            )}
          </button>
          
          {/* Ward tab */}
          <button
            onClick={() => selectedSubcounty && setSelectedTab('ward')}
            disabled={!selectedSubcounty}
            className={`pb-2 px-1 text-sm font-medium transition-all relative ${
              selectedTab === 'ward'
                ? 'text-[#1E3A34]'
                : selectedSubcounty ? 'text-gray-500' : 'text-gray-300 cursor-not-allowed'
            }`}
          >
            Ward
            {selectedTab === 'ward' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#7C9A87]" />
            )}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar-light">
          {selectedTab === 'county' && (
            <div className="p-4">
              {counties.map((county) => (
                <button
                  key={county}
                  onClick={() => handleCountySelect(county)}
                  className={`w-full text-left px-4 py-3 rounded-lg mb-2 transition-all ${
                    selectedCounty === county
                      ? 'bg-[#7C9A87]/20 text-[#1E3A34] font-medium'
                      : 'hover:bg-gray-50 text-[#2B2B2B]'
                  }`}
                >
                  {county}
                </button>
              ))}
            </div>
          )}

          {selectedTab === 'subcounty' && (
            <div className="p-4">
              {subcounties.map((subcounty) => (
                <button
                  key={subcounty}
                  onClick={() => handleSubcountySelect(subcounty)}
                  className={`w-full text-left px-4 py-3 rounded-lg mb-2 transition-all ${
                    selectedSubcounty === subcounty
                      ? 'bg-[#7C9A87]/20 text-[#1E3A34] font-medium'
                      : 'hover:bg-gray-50 text-[#2B2B2B]'
                  }`}
                >
                  {subcounty}
                </button>
              ))}
            </div>
          )}

          {selectedTab === 'ward' && (
            <div className="p-4">
              {wards.map((ward) => (
                <button
                  key={ward}
                  onClick={() => handleWardSelect(ward)}
                  className="w-full text-left px-4 py-3 rounded-lg mb-2 hover:bg-gray-50 text-[#2B2B2B] transition-all"
                >
                  {ward}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selection Summary */}
        {(selectedCounty || selectedSubcounty || selectedWard) && (
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
            <p className="text-xs text-gray-500 mb-1">Current Selection:</p>
            <p className="text-sm font-medium text-[#1E3A34]">
              {['Nairobi', selectedCounty, selectedSubcounty, selectedWard].filter(Boolean).join(' > ')}
            </p>
          </div>
        )}
      </div>

      <style>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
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