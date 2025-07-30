import React from 'react';
import { 
  CubeIcon, 
  MapPinIcon, 
  CalendarIcon,
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
  PencilIcon,
  TagIcon,
  BuildingOfficeIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';

const InventoryView = ({ item, onClose, onEdit }) => {
  const { hasAnyRole } = useAuth();

  const getStatusBadge = (status) => {
    const statusClasses = {
      available: 'badge-success',
      in_use: 'badge-info',
      maintenance: 'badge-warning',
      retired: 'badge-error'
    };
    return statusClasses[status] || 'badge-info';
  };

  const getConditionBadge = (condition) => {
    const conditionClasses = {
      new: 'badge-success',
      good: 'badge-info',
      fair: 'badge-warning',
      poor: 'badge-error',
      damaged: 'badge-error'
    };
    return conditionClasses[condition] || 'badge-info';
  };

  const getStockStatus = () => {
    if (item.quantity <= item.minThreshold) {
      return {
        text: 'Low Stock',
        class: 'text-red-600 bg-red-100'
      };
    }
    return {
      text: 'In Stock',
      class: 'text-green-600 bg-green-100'
    };
  };

  const isExpired = item.expiryDate && new Date(item.expiryDate) < new Date();
  const isExpiringSoon = item.expiryDate && 
    new Date(item.expiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const stockStatus = getStockStatus();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center">
          <CubeIcon className="h-8 w-8 text-primary-600 mr-3" />
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{item.itemName}</h2>
            <p className="text-gray-600 capitalize">{item.category}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <span className={`badge ${getStatusBadge(item.status)}`}>
            {item.status.replace('_', ' ')}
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

      {/* Alerts */}
      {(item.quantity <= item.minThreshold || isExpired || isExpiringSoon) && (
        <div className="space-y-2">
          {item.quantity <= item.minThreshold && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
              <ExclamationTriangleIcon className="h-5 w-5 mr-2" />
              <span>Low stock alert: Only {item.quantity} {item.unit} remaining</span>
            </div>
          )}
          
          {isExpired && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
              <ExclamationTriangleIcon className="h-5 w-5 mr-2" />
              <span>Item has expired on {new Date(item.expiryDate).toLocaleDateString()}</span>
            </div>
          )}
          
          {!isExpired && isExpiringSoon && (
            <div className="bg-orange-50 border border-orange-200 text-orange-700 px-4 py-3 rounded-lg flex items-center">
              <ExclamationTriangleIcon className="h-5 w-5 mr-2" />
              <span>Item expires soon on {new Date(item.expiryDate).toLocaleDateString()}</span>
            </div>
          )}
        </div>
      )}

      {/* Basic Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center mb-2">
            <TagIcon className="h-5 w-5 text-blue-600 mr-2" />
            <h3 className="text-sm font-medium text-gray-700">Category</h3>
          </div>
          <p className="text-lg font-semibold text-gray-900 capitalize">{item.category}</p>
          {item.subCategory && (
            <p className="text-sm text-gray-600">{item.subCategory}</p>
          )}
        </div>

        <div className="card">
          <div className="flex items-center mb-2">
            <CubeIcon className="h-5 w-5 text-green-600 mr-2" />
            <h3 className="text-sm font-medium text-gray-700">Stock</h3>
          </div>
          <p className="text-lg font-semibold text-gray-900">
            {item.quantity} {item.unit}
          </p>
          <span className={`inline-block text-xs px-2 py-1 rounded-full ${stockStatus.class}`}>
            {stockStatus.text}
          </span>
        </div>

        <div className="card">
          <div className="flex items-center mb-2">
            <ExclamationTriangleIcon className="h-5 w-5 text-orange-600 mr-2" />
            <h3 className="text-sm font-medium text-gray-700">Min Threshold</h3>
          </div>
          <p className="text-lg font-semibold text-gray-900">{item.minThreshold} {item.unit}</p>
        </div>

        {item.location && (
          <div className="card">
            <div className="flex items-center mb-2">
              <MapPinIcon className="h-5 w-5 text-purple-600 mr-2" />
              <h3 className="text-sm font-medium text-gray-700">Location</h3>
            </div>
            <p className="text-lg font-semibold text-gray-900">{item.location}</p>
          </div>
        )}

        <div className="card">
          <div className="flex items-center mb-2">
            <div className="h-5 w-5 bg-blue-600 rounded mr-2" />
            <h3 className="text-sm font-medium text-gray-700">Condition</h3>
          </div>
          <span className={`badge ${getConditionBadge(item.condition)}`}>
            {item.condition}
          </span>
        </div>

        {item.cost && (
          <div className="card">
            <div className="flex items-center mb-2">
              <CurrencyDollarIcon className="h-5 w-5 text-green-600 mr-2" />
              <h3 className="text-sm font-medium text-gray-700">Cost</h3>
            </div>
            <p className="text-lg font-semibold text-gray-900">${parseFloat(item.cost).toFixed(2)}</p>
          </div>
        )}
      </div>

      {/* Product Details */}
      {(item.brand || item.model || item.serialNumber || item.barcode) && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Product Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {item.brand && (
              <div>
                <h4 className="text-sm font-medium text-gray-700">Brand</h4>
                <p className="text-gray-900">{item.brand}</p>
              </div>
            )}
            
            {item.model && (
              <div>
                <h4 className="text-sm font-medium text-gray-700">Model</h4>
                <p className="text-gray-900">{item.model}</p>
              </div>
            )}
            
            {item.serialNumber && (
              <div>
                <h4 className="text-sm font-medium text-gray-700">Serial Number</h4>
                <p className="text-gray-900 font-mono">{item.serialNumber}</p>
              </div>
            )}
            
            {item.barcode && (
              <div>
                <h4 className="text-sm font-medium text-gray-700">Barcode</h4>
                <p className="text-gray-900 font-mono">{item.barcode}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Purchase Information */}
      {(item.purchaseDate || item.expiryDate || item.supplier) && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Purchase Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {item.purchaseDate && (
              <div>
                <div className="flex items-center mb-2">
                  <CalendarIcon className="h-5 w-5 text-gray-600 mr-2" />
                  <h4 className="text-sm font-medium text-gray-700">Purchase Date</h4>
                </div>
                <p className="text-gray-900">
                  {new Date(item.purchaseDate).toLocaleDateString()}
                </p>
              </div>
            )}
            
            {item.expiryDate && (
              <div>
                <div className="flex items-center mb-2">
                  <CalendarIcon className="h-5 w-5 text-gray-600 mr-2" />
                  <h4 className="text-sm font-medium text-gray-700">Expiry Date</h4>
                </div>
                <p className={`font-medium ${
                  isExpired ? 'text-red-600' : 
                  isExpiringSoon ? 'text-orange-600' : 'text-gray-900'
                }`}>
                  {new Date(item.expiryDate).toLocaleDateString()}
                  {isExpired && <span className="text-sm block">Expired</span>}
                  {!isExpired && isExpiringSoon && <span className="text-sm block">Expires Soon</span>}
                </p>
              </div>
            )}
            
            {item.supplier && (
              <div>
                <div className="flex items-center mb-2">
                  <BuildingOfficeIcon className="h-5 w-5 text-gray-600 mr-2" />
                  <h4 className="text-sm font-medium text-gray-700">Supplier</h4>
                </div>
                <p className="text-gray-900">{item.supplier}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Notes */}
      {item.notes && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Notes</h3>
          <p className="text-gray-700 whitespace-pre-wrap">{item.notes}</p>
        </div>
      )}

      {/* Creation Info */}
      <div className="card bg-gray-50">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
          <div>
            <span className="font-medium">Created by:</span>{' '}
            {item.creator ? `${item.creator.firstName} ${item.creator.lastName}` : 'Unknown'}
          </div>
          <div>
            <span className="font-medium">Created on:</span>{' '}
            {new Date(item.createdAt).toLocaleDateString()}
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

export default InventoryView;
