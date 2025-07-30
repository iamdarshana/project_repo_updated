import React from 'react';
import {
  ArchiveBoxIcon,
  MapPinIcon,
  FireIcon,
  CubeIcon,
  CalendarIcon,
  ClockIcon,
  PencilIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';

const StorageView = ({ storage, onClose, onEdit }) => {
  const { hasAnyRole } = useAuth();

  const getStatusBadge = (status) => {
    const statusClasses = {
      active: 'badge-success',
      maintenance: 'badge-warning',
      inactive: 'badge-error'
    };
    return statusClasses[status] || 'badge-info';
  };

  const getUtilizationColor = (percentage) => {
    if (percentage >= 90) return 'text-red-600 bg-red-100';
    if (percentage >= 75) return 'text-orange-600 bg-orange-100';
    if (percentage >= 50) return 'text-yellow-600 bg-yellow-100';
    return 'text-green-600 bg-green-100';
  };

  const utilizationPercentage = storage.capacity > 0 
    ? Math.round((storage.currentOccupancy / storage.capacity) * 100) 
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center">
          <ArchiveBoxIcon className="h-8 w-8 text-primary-600 mr-3" />
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{storage.name}</h2>
            <p className="text-gray-600 capitalize">{storage.type.replace('_', ' ')}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <span className={`badge ${getStatusBadge(storage.status)}`}>
            {storage.status}
          </span>
          {hasAnyRole(['admin', 'labworker']) && (
            <button
              onClick={onEdit}
              className="btn-secondary flex items-center text-sm"
            >
              <PencilIcon className="h-4 w-4 mr-1" />
              Edit
            </button>
          )}
        </div>
      </div>

      {/* Basic Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center mb-2">
            <MapPinIcon className="h-5 w-5 text-blue-600 mr-2" />
            <h3 className="text-sm font-medium text-gray-700">Location</h3>
          </div>
          <p className="text-lg font-semibold text-gray-900">{storage.location}</p>
        </div>

        {storage.temperature && (
          <div className="card">
            <div className="flex items-center mb-2">
              <FireIcon className="h-5 w-5 text-red-600 mr-2" />
              <h3 className="text-sm font-medium text-gray-700">Temperature</h3>
            </div>
            <p className="text-lg font-semibold text-gray-900">{storage.temperature}°C</p>
          </div>
        )}

        <div className="card">
          <div className="flex items-center mb-2">
            <CubeIcon className="h-5 w-5 text-green-600 mr-2" />
            <h3 className="text-sm font-medium text-gray-700">Compartments</h3>
          </div>
          <p className="text-lg font-semibold text-gray-900">{storage.compartments}</p>
        </div>
      </div>

      {/* Capacity Information */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Capacity & Utilization</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">{storage.capacity}</p>
            <p className="text-sm text-gray-600">Total Capacity</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">{storage.currentOccupancy}</p>
            <p className="text-sm text-gray-600">Current Occupancy</p>
          </div>
          <div className="text-center">
            <p className={`text-2xl font-bold px-3 py-1 rounded-full ${getUtilizationColor(utilizationPercentage)}`}>
              {utilizationPercentage}%
            </p>
            <p className="text-sm text-gray-600">Utilization</p>
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="mt-4">
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div 
              className={`h-3 rounded-full transition-all duration-300 ${
                utilizationPercentage >= 90 ? 'bg-red-500' :
                utilizationPercentage >= 75 ? 'bg-orange-500' :
                utilizationPercentage >= 50 ? 'bg-yellow-500' : 'bg-green-500'
              }`}
              style={{ width: `${utilizationPercentage}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-600 mt-1">
            <span>0</span>
            <span>{storage.capacity}</span>
          </div>
        </div>
      </div>

      {/* Maintenance Information */}
      {(storage.lastMaintenanceDate || storage.nextMaintenanceDate) && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Maintenance Schedule</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {storage.lastMaintenanceDate && (
              <div>
                <div className="flex items-center mb-2">
                  <CalendarIcon className="h-5 w-5 text-gray-600 mr-2" />
                  <h4 className="text-sm font-medium text-gray-700">Last Maintenance</h4>
                </div>
                <p className="text-gray-900">
                  {new Date(storage.lastMaintenanceDate).toLocaleDateString()}
                </p>
              </div>
            )}
            
            {storage.nextMaintenanceDate && (
              <div>
                <div className="flex items-center mb-2">
                  <ClockIcon className="h-5 w-5 text-gray-600 mr-2" />
                  <h4 className="text-sm font-medium text-gray-700">Next Maintenance</h4>
                </div>
                <p className={`font-medium ${
                  new Date(storage.nextMaintenanceDate) < new Date() 
                    ? 'text-red-600' 
                    : 'text-gray-900'
                }`}>
                  {new Date(storage.nextMaintenanceDate).toLocaleDateString()}
                  {new Date(storage.nextMaintenanceDate) < new Date() && (
                    <span className="text-sm text-red-600 block">Overdue</span>
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Barcode */}
      {storage.barcode && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Barcode</h3>
          <p className="text-gray-900 font-mono text-lg">{storage.barcode}</p>
        </div>
      )}

      {/* Description */}
      {storage.description && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Description</h3>
          <p className="text-gray-700 whitespace-pre-wrap">{storage.description}</p>
        </div>
      )}

      {/* Specimens */}
      {storage.specimens && storage.specimens.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Stored Specimens ({storage.specimens.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {storage.specimens.slice(0, 6).map((specimen) => (
              <div key={specimen.id} className="border border-gray-200 rounded-lg p-3">
                <p className="font-medium text-gray-900">{specimen.specimenId}</p>
                <p className="text-sm text-gray-600 capitalize">{specimen.type}</p>
                {specimen.status && (
                  <span className="inline-block mt-1 text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">
                    {specimen.status}
                  </span>
                )}
              </div>
            ))}
          </div>
          {storage.specimens.length > 6 && (
            <p className="text-sm text-gray-600 mt-3">
              ...and {storage.specimens.length - 6} more specimens
            </p>
          )}
        </div>
      )}

      {/* Creation Info */}
      <div className="card bg-gray-50">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
          <div>
            <span className="font-medium">Created by:</span>{' '}
            {storage.creator ? `${storage.creator.firstName} ${storage.creator.lastName}` : 'Unknown'}
          </div>
          <div>
            <span className="font-medium">Created on:</span>{' '}
            {new Date(storage.createdAt).toLocaleDateString()}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end space-x-4 pt-6 border-t">
        <button onClick={onClose} className="btn-secondary">
          Close
        </button>
      </div>
    </div>
  );
};

export default StorageView;
