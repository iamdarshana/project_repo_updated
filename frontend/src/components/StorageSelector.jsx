import React, { useState, useEffect } from 'react';
import { storageAPI } from '../services/api';
import { ArchiveBoxIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';

const StorageSelector = ({ value, onChange, showCapacity = true, filterActive = true }) => {
  const [storageOptions, setStorageOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    fetchStorageOptions();
  }, [filterActive]);

  const fetchStorageOptions = async () => {
    try {
      setLoading(true);
      const params = {
        limit: 100,
        ...(filterActive && { status: 'active' })
      };
      const response = await storageAPI.getStorages(params);
      setStorageOptions(response.data.data);
    } catch (error) {
      console.error('Error fetching storage options:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredOptions = storageOptions.filter(storage =>
    storage.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    storage.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedStorage = storageOptions.find(storage => storage.id === parseInt(value));

  const getUtilizationColor = (current, capacity) => {
    const percentage = capacity > 0 ? (current / capacity) * 100 : 0;
    if (percentage >= 90) return 'text-red-600';
    if (percentage >= 75) return 'text-orange-600';
    if (percentage >= 50) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getUtilizationPercentage = (current, capacity) => {
    return capacity > 0 ? Math.round((current / capacity) * 100) : 0;
  };

  return (
    <div className="relative">
      <div
        className="form-input cursor-pointer flex items-center justify-between"
        onClick={() => setShowDropdown(!showDropdown)}
      >
        <div className="flex items-center">
          <ArchiveBoxIcon className="h-5 w-5 text-gray-400 mr-2" />
          {selectedStorage ? (
            <div>
              <span className="text-gray-900">{selectedStorage.name}</span>
              <span className="text-sm text-gray-500 ml-2">- {selectedStorage.location}</span>
              {showCapacity && (
                <span className={`text-xs ml-2 ${getUtilizationColor(selectedStorage.currentOccupancy, selectedStorage.capacity)}`}>
                  ({getUtilizationPercentage(selectedStorage.currentOccupancy, selectedStorage.capacity)}% full)
                </span>
              )}
            </div>
          ) : (
            <span className="text-gray-500">Select storage location...</span>
          )}
        </div>
        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {showDropdown && (
        <div className="absolute z-10 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none">
          <div className="sticky top-0 bg-white p-2 border-b">
            <div className="relative">
              <MagnifyingGlassIcon className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search storage..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
          </div>

          <div
            className="px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer border-b"
            onClick={() => {
              onChange('');
              setShowDropdown(false);
            }}
          >
            <span className="text-gray-500">No storage location</span>
          </div>

          {loading ? (
            <div className="px-3 py-2 text-sm text-gray-500">Loading...</div>
          ) : filteredOptions.length === 0 ? (
            <div className="px-3 py-2 text-sm text-gray-500">
              {searchTerm ? 'No storage units found' : 'No storage units available'}
            </div>
          ) : (
            filteredOptions.map((storage) => {
              const utilization = getUtilizationPercentage(storage.currentOccupancy, storage.capacity);
              const isNearFull = utilization >= 90;
              
              return (
                <div
                  key={storage.id}
                  className={`px-3 py-2 cursor-pointer hover:bg-gray-100 ${
                    storage.id === parseInt(value) ? 'bg-primary-50 text-primary-700' : 'text-gray-700'
                  } ${isNearFull ? 'opacity-50' : ''}`}
                  onClick={() => {
                    onChange(storage.id.toString());
                    setShowDropdown(false);
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium">{storage.name}</div>
                      <div className="text-xs text-gray-500 flex items-center">
                        <span>{storage.location}</span>
                        <span className="mx-1">•</span>
                        <span className="capitalize">{storage.type.replace('_', ' ')}</span>
                        {storage.temperature && (
                          <>
                            <span className="mx-1">•</span>
                            <span>{storage.temperature}°C</span>
                          </>
                        )}
                      </div>
                    </div>
                    {showCapacity && (
                      <div className="text-right">
                        <div className={`text-xs font-medium ${getUtilizationColor(storage.currentOccupancy, storage.capacity)}`}>
                          {storage.currentOccupancy}/{storage.capacity}
                        </div>
                        <div className={`text-xs ${getUtilizationColor(storage.currentOccupancy, storage.capacity)}`}>
                          {utilization}%
                        </div>
                        {isNearFull && (
                          <div className="text-xs text-red-600 font-medium">Nearly Full</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Click outside to close */}
      {showDropdown && (
        <div
          className="fixed inset-0 z-0"
          onClick={() => setShowDropdown(false)}
        />
      )}
    </div>
  );
};

export default StorageSelector;
