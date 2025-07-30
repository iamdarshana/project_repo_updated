import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { inventoryAPI, storageAPI } from '../services/api';
import {
  CubeIcon,
  ArchiveBoxIcon,
  ExclamationTriangleIcon,
  ArrowRightIcon,
  PlusIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from './LoadingSpinner';

const InventoryStorageOverview = () => {
  const [inventoryStats, setInventoryStats] = useState(null);
  const [storageStats, setStorageStats] = useState(null);
  const [lowStockItems, setLowStockItems] = useState([]);
  const [criticalStorages, setCriticalStorages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOverviewData();
  }, []);

  const fetchOverviewData = async () => {
    try {
      setLoading(true);
      const [inventoryResponse, storageResponse, lowStockResponse] = await Promise.all([
        inventoryAPI.getInventoryStats(),
        storageAPI.getStorageStats(),
        inventoryAPI.getLowStockItems()
      ]);

      setInventoryStats(inventoryResponse.data.data);
      setStorageStats(storageResponse.data.data);
      setLowStockItems(lowStockResponse.data.data.slice(0, 5)); // Top 5 low stock items

      // Get critical storage units (>90% utilization)
      const storageResponse2 = await storageAPI.getStorages({ limit: 50 });
      const critical = storageResponse2.data.data.filter(storage => {
        const utilization = storage.capacity > 0 ? (storage.currentOccupancy / storage.capacity) * 100 : 0;
        return utilization >= 90;
      }).slice(0, 3);
      setCriticalStorages(critical);
    } catch (error) {
      console.error('Error fetching overview data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="flex items-center justify-center h-32">
          <LoadingSpinner size="lg" text="Loading overview..." />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card bg-gradient-to-br from-primary-50 to-primary-100">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <CubeIcon className="h-8 w-8 text-primary-600" />
            </div>
            <div className="ml-4 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-primary-600 truncate">
                  Total Inventory
                </dt>
                <dd className="text-2xl font-bold text-primary-900">
                  {inventoryStats?.total || 0}
                </dd>
              </dl>
            </div>
          </div>
          <div className="mt-4">
            <Link
              to="/inventory"
              className="inline-flex items-center text-sm font-medium text-primary-600 hover:text-primary-500"
            >
              View all items
              <ArrowRightIcon className="ml-1 h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="card bg-gradient-to-br from-secondary-50 to-secondary-100">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <ArchiveBoxIcon className="h-8 w-8 text-secondary-600" />
            </div>
            <div className="ml-4 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-secondary-600 truncate">
                  Storage Units
                </dt>
                <dd className="text-2xl font-bold text-secondary-900">
                  {storageStats?.total || 0}
                </dd>
              </dl>
            </div>
          </div>
          <div className="mt-4">
            <Link
              to="/storage"
              className="inline-flex items-center text-sm font-medium text-secondary-600 hover:text-secondary-500"
            >
              View all units
              <ArrowRightIcon className="ml-1 h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="card bg-gradient-to-br from-red-50 to-red-100">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <ExclamationTriangleIcon className="h-8 w-8 text-red-600" />
            </div>
            <div className="ml-4 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-red-600 truncate">
                  Low Stock Items
                </dt>
                <dd className="text-2xl font-bold text-red-900">
                  {inventoryStats?.lowStock || 0}
                </dd>
              </dl>
            </div>
          </div>
          <div className="mt-4">
            <Link
              to="/inventory?lowStock=true"
              className="inline-flex items-center text-sm font-medium text-red-600 hover:text-red-500"
            >
              View low stock
              <ArrowRightIcon className="ml-1 h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="card bg-gradient-to-br from-orange-50 to-orange-100">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 bg-orange-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-sm">%</span>
              </div>
            </div>
            <div className="ml-4 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-orange-600 truncate">
                  Storage Usage
                </dt>
                <dd className="text-2xl font-bold text-orange-900">
                  {storageStats?.capacityUtilization?.percentage || 0}%
                </dd>
              </dl>
            </div>
          </div>
          <div className="mt-4">
            <Link
              to="/storage"
              className="inline-flex items-center text-sm font-medium text-orange-600 hover:text-orange-500"
            >
              View utilization
              <ArrowRightIcon className="ml-1 h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Alert */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Critical Stock Levels
            </h3>
            <Link
              to="/inventory"
              state={{ action: 'add-inventory' }}
              className="btn-primary flex items-center text-sm"
            >
              <PlusIcon className="h-4 w-4 mr-1" />
              Add Item
            </Link>
          </div>
          
          {lowStockItems.length > 0 ? (
            <div className="space-y-3">
              {lowStockItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                  <div className="flex-1">
                    <p className="font-medium text-red-900">{item.itemName}</p>
                    <p className="text-sm text-red-700">
                      Current: {item.quantity} {item.unit} | Min: {item.minThreshold} {item.unit}
                    </p>
                  </div>
                  <Link
                    to="/inventory"
                    className="text-red-600 hover:text-red-800"
                    title="View item"
                  >
                    <EyeIcon className="h-4 w-4" />
                  </Link>
                </div>
              ))}
              {inventoryStats?.lowStock > 5 && (
                <div className="text-center pt-2">
                  <Link
                    to="/inventory?lowStock=true"
                    className="text-sm text-red-600 hover:text-red-800"
                  >
                    View all {inventoryStats.lowStock} low stock items →
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-green-600 mb-2">
                <svg className="mx-auto h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-green-700 font-medium">All items well stocked!</p>
              <p className="text-green-600 text-sm">No items below minimum threshold</p>
            </div>
          )}
        </div>

        {/* Critical Storage */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Storage Capacity Alerts
            </h3>
            <Link
              to="/storage"
              state={{ action: 'add-storage' }}
              className="btn-primary flex items-center text-sm"
            >
              <PlusIcon className="h-4 w-4 mr-1" />
              Add Unit
            </Link>
          </div>
          
          {criticalStorages.length > 0 ? (
            <div className="space-y-3">
              {criticalStorages.map((storage) => {
                const utilization = storage.capacity > 0 ? Math.round((storage.currentOccupancy / storage.capacity) * 100) : 0;
                return (
                  <div key={storage.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-200">
                    <div className="flex-1">
                      <p className="font-medium text-orange-900">{storage.name}</p>
                      <p className="text-sm text-orange-700">
                        {storage.currentOccupancy}/{storage.capacity} ({utilization}% full)
                      </p>
                      <p className="text-xs text-orange-600">{storage.location}</p>
                    </div>
                    <Link
                      to="/storage"
                      className="text-orange-600 hover:text-orange-800"
                      title="View storage"
                    >
                      <EyeIcon className="h-4 w-4" />
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-green-600 mb-2">
                <svg className="mx-auto h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-green-700 font-medium">Storage capacity healthy!</p>
              <p className="text-green-600 text-sm">All units have adequate free space</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InventoryStorageOverview;
