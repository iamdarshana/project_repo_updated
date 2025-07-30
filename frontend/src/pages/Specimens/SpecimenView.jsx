import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { PencilIcon } from '@heroicons/react/24/outline';

const SpecimenView = ({ specimen, onClose, onEdit }) => {
  const { hasAnyRole } = useAuth();

  const getStatusBadge = (status) => {
    const statusClasses = {
      available: 'badge-success',
      in_use: 'badge-info',
      depleted: 'badge-warning',
      contaminated: 'badge-error'
    };
    return statusClasses[status] || 'badge-info';
  };

  const getQualityBadge = (quality) => {
    const qualityClasses = {
      excellent: 'badge-success',
      good: 'badge-info',
      fair: 'badge-warning',
      poor: 'badge-error'
    };
    return qualityClasses[quality] || 'badge-info';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-lg font-medium text-gray-900">{specimen.specimenId}</h3>
          <p className="text-sm text-gray-600 capitalize">{specimen.type} specimen</p>
        </div>
        
        {hasAnyRole(['admin', 'labworker', 'researcher']) && (
          <button
            onClick={onEdit}
            className="btn-secondary flex items-center"
          >
            <PencilIcon className="h-4 w-4 mr-2" />
            Edit
          </button>
        )}
      </div>

      {/* Basic Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900 border-b pb-2">Basic Information</h4>
          
          <div>
            <label className="text-sm font-medium text-gray-700">Specimen ID</label>
            <p className="text-gray-900">{specimen.specimenId}</p>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Type</label>
            <p className="text-gray-900 capitalize">{specimen.type}</p>
          </div>

          {specimen.subType && (
            <div>
              <label className="text-sm font-medium text-gray-700">Sub Type</label>
              <p className="text-gray-900">{specimen.subType}</p>
            </div>
          )}

          <div>
            <label className="text-sm font-medium text-gray-700">Quantity</label>
            <p className="text-gray-900">{specimen.quantity} {specimen.unit}</p>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Quality</label>
            <div>
              <span className={`badge ${getQualityBadge(specimen.quality)}`}>
                {specimen.quality}
              </span>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Status</label>
            <div>
              <span className={`badge ${getStatusBadge(specimen.status)}`}>
                {specimen.status.replace('_', ' ')}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="font-medium text-gray-900 border-b pb-2">Collection Details</h4>
          
          <div>
            <label className="text-sm font-medium text-gray-700">Collection Date</label>
            <p className="text-gray-900">
              {new Date(specimen.collectionDate).toLocaleDateString()}
            </p>
          </div>

          {specimen.collectionTime && (
            <div>
              <label className="text-sm font-medium text-gray-700">Collection Time</label>
              <p className="text-gray-900">{specimen.collectionTime}</p>
            </div>
          )}

          {specimen.donorId && (
            <div>
              <label className="text-sm font-medium text-gray-700">Donor ID</label>
              <p className="text-gray-900">{specimen.donorId}</p>
            </div>
          )}

          {specimen.temperature && (
            <div>
              <label className="text-sm font-medium text-gray-700">Temperature</label>
              <p className="text-gray-900">{specimen.temperature}°C</p>
            </div>
          )}

          {specimen.ph && (
            <div>
              <label className="text-sm font-medium text-gray-700">pH</label>
              <p className="text-gray-900">{specimen.ph}</p>
            </div>
          )}

          <div>
            <label className="text-sm font-medium text-gray-700">Created</label>
            <p className="text-gray-900">
              {new Date(specimen.createdAt).toLocaleDateString()} by{' '}
              {specimen.creator ? 
                `${specimen.creator.firstName} ${specimen.creator.lastName}` : 
                'Unknown'
              }
            </p>
          </div>
        </div>
      </div>

      {/* Storage Information */}
      {specimen.storage && (
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900 border-b pb-2">Storage Information</h4>
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-medium text-gray-900">{specimen.storage.name}</p>
                <p className="text-sm text-gray-600">{specimen.storage.location}</p>
              </div>
              <span className="text-xs text-gray-500">Storage Location</span>
            </div>
          </div>
        </div>
      )}

      {/* Notes */}
      {specimen.notes && (
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900 border-b pb-2">Notes</h4>
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-gray-700 whitespace-pre-wrap">{specimen.notes}</p>
          </div>
        </div>
      )}

      {/* Projects */}
      {specimen.projects && specimen.projects.length > 0 && (
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900 border-b pb-2">Associated Projects</h4>
          <div className="space-y-2">
            {specimen.projects.map((project) => (
              <div key={project.id} className="bg-gray-50 p-3 rounded-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-gray-900">{project.title}</p>
                    <p className="text-sm text-gray-600">{project.projectCode}</p>
                  </div>
                  <div className="text-right text-xs text-gray-500">
                    <p>Usage: {project.ProjectSpecimen?.usageType}</p>
                    {project.ProjectSpecimen?.quantityUsed && (
                      <p>Qty: {project.ProjectSpecimen.quantityUsed}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end pt-6 border-t">
        <button
          onClick={onClose}
          className="btn-secondary"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default SpecimenView;
