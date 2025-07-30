import React, { useState } from 'react';
import { reportsAPI } from '../../services/api';
import {
  DocumentChartBarIcon,
  BeakerIcon,
  ArchiveBoxIcon,
  CubeIcon,
  FolderIcon,
  CalendarDaysIcon,
  FunnelIcon,
  ArrowDownTrayIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../../components/LoadingSpinner';

const Reports = () => {
  const [loading, setLoading] = useState({});
  const [filters, setFilters] = useState({
    specimens: {
      startDate: '',
      endDate: '',
      type: '',
      status: ''
    },
    storage: {
      type: '',
      status: ''
    },
    projects: {
      startDate: '',
      endDate: '',
      status: '',
      priority: ''
    },
    inventory: {
      category: '',
      status: '',
      lowStock: false
    }
  });
  const [showFilters, setShowFilters] = useState({
    specimens: false,
    storage: false,
    projects: false,
    inventory: false
  });

  const downloadReport = async (endpoint, format, reportType) => {
    const loadingKey = `${reportType}_${format}`;
    setLoading(prev => ({ ...prev, [loadingKey]: true }));
    
    try {
      // Build and sanitize params (omit empty strings/falsey flags)
      const rawParams = { format, ...filters[reportType] };
      const params = Object.fromEntries(
        Object.entries(rawParams)
          .filter(([key, val]) => {
            if (typeof val === 'boolean') return val; // only send true flags
            return val !== '' && val !== null && val !== undefined;
          })
      );

      // Optional: validate date range if both provided
      if (params.startDate && params.endDate) {
        const start = new Date(params.startDate);
        const end = new Date(params.endDate);
        if (!isNaN(start) && !isNaN(end) && end < start) {
          throw new Error('End date cannot be earlier than start date');
        }
      }
      
      const response = await endpoint(params);

      // If server returned an error as a JSON blob, surface it
      if (response?.data instanceof Blob) {
        const contentType = response.data.type;
        if (contentType && contentType.includes('application/json')) {
          const text = await response.data.text();
          try {
            const json = JSON.parse(text);
            throw new Error(json.message || 'Failed to generate report');
          } catch (_) {
            throw new Error('Failed to generate report');
          }
        }
      }

      // Determine filename
      const disposition = response.headers?.['content-disposition'] || response.headers?.get?.('content-disposition');
      let filenameFromHeader = '';
      if (disposition) {
        const match = /filename="?([^";]+)"?/i.exec(disposition);
        if (match && match[1]) filenameFromHeader = match[1];
      }
      const timestamp = new Date().toISOString().split('T')[0];
      const fallbackName = `${reportType}-report-${timestamp}.${format}`;
      const filename = filenameFromHeader || fallbackName;

      // Create download link from blob
      const blob = response.data instanceof Blob ? response.data : new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error(`Error downloading ${reportType} report:`, error);
      // Try to extract server error from blob if present
      let message = error?.message;
      const blob = error?.response?.data;
      if (!message && blob instanceof Blob) {
        try {
          const text = await blob.text();
          try {
            const json = JSON.parse(text);
            message = json.message || json.error || text || `Failed to download ${reportType} report.`;
          } catch {
            message = text || `Failed to download ${reportType} report.`;
          }
        } catch {
          message = `Failed to download ${reportType} report.`;
        }
      }
      if (!message) {
        message = error?.response?.data?.message || `Failed to download ${reportType} report.`;
      }
      alert(message);
    } finally {
      setLoading(prev => ({ ...prev, [loadingKey]: false }));
    }
  };

  const handleFilterChange = (reportType, key, value) => {
    setFilters(prev => ({
      ...prev,
      [reportType]: {
        ...prev[reportType],
        [key]: value
      }
    }));
  };

  const toggleFilters = (reportType) => {
    setShowFilters(prev => ({
      ...prev,
      [reportType]: !prev[reportType]
    }));
  };

  const clearFilters = (reportType) => {
    const defaultFilters = {
      specimens: { startDate: '', endDate: '', type: '', status: '' },
      storage: { type: '', status: '' },
      projects: { startDate: '', endDate: '', status: '', priority: '' },
      inventory: { category: '', status: '', lowStock: false }
    };
    
    setFilters(prev => ({
      ...prev,
      [reportType]: defaultFilters[reportType]
    }));
  };

  const hasActiveFilters = (reportType) => {
    const filter = filters[reportType];
    return Object.values(filter).some(value => value !== '' && value !== false);
  };

  const ReportCard = ({ 
    title, 
    description, 
    icon: Icon, 
    iconColor, 
    reportType, 
    endpoint,
    additionalInfo 
  }) => (
    <div className="card">
      <div className="flex items-start space-x-4">
        <div className={`flex-shrink-0 p-3 rounded-lg ${iconColor}`}>
          <Icon className="h-8 w-8 text-white" />
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
          <p className="text-gray-600 text-sm mb-4">{description}</p>
          
          {additionalInfo && (
            <div className="text-xs text-gray-500 mb-4">
              {additionalInfo}
            </div>
          )}
          
          <div className="space-y-3">
            {/* Filter Toggle */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => toggleFilters(reportType)}
                className="btn-secondary text-sm flex items-center"
              >
                <FunnelIcon className="h-4 w-4 mr-1" />
                Filters
                {hasActiveFilters(reportType) && (
                  <span className="ml-1 bg-blue-500 text-white text-xs rounded-full h-2 w-2"></span>
                )}
              </button>
              
              {hasActiveFilters(reportType) && (
                <button
                  onClick={() => clearFilters(reportType)}
                  className="text-xs text-gray-600 hover:text-gray-900"
                >
                  Clear filters
                </button>
              )}
            </div>
            
            {/* Filters Panel */}
            {showFilters[reportType] && (
              <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                {reportType === 'specimens' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="form-label text-xs">Start Date</label>
                      <input
                        type="date"
                        value={filters.specimens.startDate}
                        onChange={(e) => handleFilterChange('specimens', 'startDate', e.target.value)}
                        className="form-input text-sm"
                      />
                    </div>
                    <div>
                      <label className="form-label text-xs">End Date</label>
                      <input
                        type="date"
                        value={filters.specimens.endDate}
                        onChange={(e) => handleFilterChange('specimens', 'endDate', e.target.value)}
                        className="form-input text-sm"
                      />
                    </div>
                    <div>
                      <label className="form-label text-xs">Type</label>
                      <select
                        value={filters.specimens.type}
                        onChange={(e) => handleFilterChange('specimens', 'type', e.target.value)}
                        className="form-input text-sm"
                      >
                        <option value="">All Types</option>
                        <option value="blood">Blood</option>
                        <option value="tissue">Tissue</option>
                        <option value="urine">Urine</option>
                        <option value="saliva">Saliva</option>
                        <option value="dna">DNA</option>
                        <option value="rna">RNA</option>
                        <option value="serum">Serum</option>
                        <option value="plasma">Plasma</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="form-label text-xs">Status</label>
                      <select
                        value={filters.specimens.status}
                        onChange={(e) => handleFilterChange('specimens', 'status', e.target.value)}
                        className="form-input text-sm"
                      >
                        <option value="">All Statuses</option>
                        <option value="available">Available</option>
                        <option value="in_use">In Use</option>
                        <option value="depleted">Depleted</option>
                        <option value="contaminated">Contaminated</option>
                      </select>
                    </div>
                  </div>
                )}
                
                {reportType === 'storage' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="form-label text-xs">Type</label>
                      <select
                        value={filters.storage.type}
                        onChange={(e) => handleFilterChange('storage', 'type', e.target.value)}
                        className="form-input text-sm"
                      >
                        <option value="">All Types</option>
                        <option value="freezer">Freezer</option>
                        <option value="refrigerator">Refrigerator</option>
                        <option value="room_temperature">Room Temperature</option>
                        <option value="incubator">Incubator</option>
                        <option value="liquid_nitrogen">Liquid Nitrogen</option>
                      </select>
                    </div>
                    <div>
                      <label className="form-label text-xs">Status</label>
                      <select
                        value={filters.storage.status}
                        onChange={(e) => handleFilterChange('storage', 'status', e.target.value)}
                        className="form-input text-sm"
                      >
                        <option value="">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="maintenance">Maintenance</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                )}
                
                {reportType === 'projects' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="form-label text-xs">Start Date</label>
                      <input
                        type="date"
                        value={filters.projects.startDate}
                        onChange={(e) => handleFilterChange('projects', 'startDate', e.target.value)}
                        className="form-input text-sm"
                      />
                    </div>
                    <div>
                      <label className="form-label text-xs">End Date</label>
                      <input
                        type="date"
                        value={filters.projects.endDate}
                        onChange={(e) => handleFilterChange('projects', 'endDate', e.target.value)}
                        className="form-input text-sm"
                      />
                    </div>
                    <div>
                      <label className="form-label text-xs">Status</label>
                      <select
                        value={filters.projects.status}
                        onChange={(e) => handleFilterChange('projects', 'status', e.target.value)}
                        className="form-input text-sm"
                      >
                        <option value="">All Statuses</option>
                        <option value="planning">Planning</option>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                        <option value="on_hold">On Hold</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                    <div>
                      <label className="form-label text-xs">Priority</label>
                      <select
                        value={filters.projects.priority}
                        onChange={(e) => handleFilterChange('projects', 'priority', e.target.value)}
                        className="form-input text-sm"
                      >
                        <option value="">All Priorities</option>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                  </div>
                )}
                
                {reportType === 'inventory' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="form-label text-xs">Category</label>
                      <select
                        value={filters.inventory.category}
                        onChange={(e) => handleFilterChange('inventory', 'category', e.target.value)}
                        className="form-input text-sm"
                      >
                        <option value="">All Categories</option>
                        <option value="equipment">Equipment</option>
                        <option value="reagent">Reagent</option>
                        <option value="chemical">Chemical</option>
                        <option value="consumable">Consumable</option>
                        <option value="instrument">Instrument</option>
                        <option value="software">Software</option>
                      </select>
                    </div>
                    <div>
                      <label className="form-label text-xs">Status</label>
                      <select
                        value={filters.inventory.status}
                        onChange={(e) => handleFilterChange('inventory', 'status', e.target.value)}
                        className="form-input text-sm"
                      >
                        <option value="">All Statuses</option>
                        <option value="available">Available</option>
                        <option value="in_use">In Use</option>
                        <option value="maintenance">Maintenance</option>
                        <option value="retired">Retired</option>
                      </select>
                    </div>
                    <div className="flex items-center pt-6">
                      <input
                        type="checkbox"
                        id="lowStock"
                        checked={filters.inventory.lowStock}
                        onChange={(e) => handleFilterChange('inventory', 'lowStock', e.target.checked)}
                        className="form-checkbox h-4 w-4 text-primary-600"
                      />
                      <label htmlFor="lowStock" className="ml-2 text-sm text-gray-700">
                        Low stock only
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Download Button (CSV only) */}
            <div className="flex">
              <button
                onClick={() => downloadReport(endpoint, 'csv', reportType)}
                disabled={loading[`${reportType}_csv`]}
                className="btn-primary text-sm flex items-center w-full"
              >
                {loading[`${reportType}_csv`] ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  <ArrowDownTrayIcon className="h-4 w-4 mr-1" />
                )}
                Download CSV
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <DocumentChartBarIcon className="h-8 w-8 text-primary-600 mr-3" />
          Reports & Analytics
        </h1>
        <p className="text-gray-600 mt-1">Generate and download reports in CSV format</p>
      </div>

      {/* Quick Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start">
          <CalendarDaysIcon className="h-5 w-5 text-blue-600 mt-0.5 mr-3" />
          <div>
            <h3 className="text-sm font-medium text-blue-800 mb-1">Report Information</h3>
            <p className="text-sm text-blue-700">
              Reports include comprehensive data with filtering options. CSV files are perfect for data analysis and spreadsheet import.
            </p>
          </div>
        </div>
      </div>

      {/* Report Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ReportCard
          title="Specimens Report"
          description="Comprehensive report of all biological specimens including collection details, storage information, and quality metrics."
          icon={BeakerIcon}
          iconColor="bg-pink-500"
          reportType="specimens"
          endpoint={reportsAPI.generateSpecimensReport}
          additionalInfo="Includes specimen ID, type, quantity, quality, status, storage location, donor information, and collection data."
        />
        
        <ReportCard
          title="Storage Report"
          description="Detailed report of storage units, capacity utilization, maintenance schedules, and stored specimens."
          icon={ArchiveBoxIcon}
          iconColor="bg-blue-500"
          reportType="storage"
          endpoint={reportsAPI.generateStorageReport}
          additionalInfo="Includes storage name, type, location, capacity utilization, temperature, maintenance dates, and specimen counts."
        />
        
        <ReportCard
          title="Projects Report"
          description="Project overview report including status, timeline, budget, specimens, and team information."
          icon={FolderIcon}
          iconColor="bg-green-500"
          reportType="projects"
          endpoint={reportsAPI.generateProjectsReport}
          additionalInfo="Includes project code, title, principal investigator, status, priority, dates, budget, and associated specimens."
        />
        
        <ReportCard
          title="Inventory Report"
          description="Complete inventory report covering equipment, reagents, chemicals, stock levels, and low stock alerts."
          icon={CubeIcon}
          iconColor="bg-purple-500"
          reportType="inventory"
          endpoint={reportsAPI.generateInventoryReport}
          additionalInfo="Includes item name, category, brand, model, stock levels, location, condition, purchase/expiry dates, and costs."
        />
      </div>

      {/* Usage Guidelines */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Report Usage Guidelines</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">CSV Reports</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Complete data export with all available fields</li>
              <li>• Compatible with Excel, Google Sheets, and other tools</li>
              <li>• Best for data analysis and custom reporting</li>
              <li>• Includes maximum data without formatting constraints</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Filter Information */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-700 mb-2">Filter Options</h3>
        <p className="text-sm text-gray-600">
          Use filters to generate targeted reports. Date ranges, status filters, and category selections help you 
          create specific reports for different purposes like quarterly reviews, inventory audits, or project summaries.
        </p>
      </div>
    </div>
  );
};

export default Reports;
