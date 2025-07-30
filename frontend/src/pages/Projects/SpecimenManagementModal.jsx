import React, { useState } from 'react';
import { projectsAPI } from '../../services/api';
import { BeakerIcon, TrashIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '../../components/LoadingSpinner';
import SpecimenAssignmentModal from './SpecimenAssignmentModal';

const SpecimenManagementModal = ({ project, onClose, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [error, setError] = useState('');

  const handleRemoveSpecimen = async (specimen) => {
    if (!window.confirm(`Are you sure you want to remove specimen "${specimen.specimenId}" from this project?`)) {
      return;
    }

    try {
      setLoading(true);
      await projectsAPI.removeSpecimen(project.id, specimen.id);
      onUpdate();
      setError('');
    } catch (error) {
      console.error('Error removing specimen:', error);
      setError(error.response?.data?.message || 'Failed to remove specimen');
    } finally {
      setLoading(false);
    }
  };

  const getUsageTypeBadge = (usageType) => {
    const colors = {
      primary: 'bg-blue-100 text-blue-800',
      secondary: 'bg-green-100 text-green-800',
      control: 'bg-yellow-100 text-yellow-800',
      reference: 'bg-purple-100 text-purple-800',
      backup: 'bg-gray-100 text-gray-800'
    };
    return colors[usageType] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Manage Project Specimens</h3>
          <p className="text-sm text-gray-600 mt-1">{project.title}</p>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          <div className="flex justify-between items-center mb-6">
            <h4 className="text-md font-medium text-gray-900">
              Associated Specimens ({project.specimens?.length || 0})
            </h4>
            <button
              onClick={() => setShowAssignmentModal(true)}
              className="btn-primary text-sm"
              disabled={loading}
            >
              Assign Specimen
            </button>
          </div>

          {!project.specimens || project.specimens.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <BeakerIcon className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p>No specimens assigned to this project</p>
              <button
                onClick={() => setShowAssignmentModal(true)}
                className="btn-primary mt-3"
              >
                Assign First Specimen
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {project.specimens.map((specimen) => (
                <div
                  key={specimen.id}
                  className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h5 className="font-medium text-gray-900">{specimen.specimenId}</h5>
                        <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded capitalize">
                          {specimen.type}
                        </span>
                        {specimen.ProjectSpecimen?.usageType && (
                          <span className={`text-xs px-2 py-1 rounded ${getUsageTypeBadge(specimen.ProjectSpecimen.usageType)}`}>
                            {specimen.ProjectSpecimen.usageType}
                          </span>
                        )}
                      </div>
                      
                      <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                        <div>
                          <span className="font-medium">Available:</span> {specimen.quantity} {specimen.unit}
                        </div>
                        {specimen.ProjectSpecimen?.quantityUsed && (
                          <div>
                            <span className="font-medium">Used:</span> {specimen.ProjectSpecimen.quantityUsed}
                          </div>
                        )}
                        <div>
                          <span className="font-medium">Assigned:</span>{' '}
                          {specimen.ProjectSpecimen?.dateAssigned 
                            ? new Date(specimen.ProjectSpecimen.dateAssigned).toLocaleDateString()
                            : 'N/A'
                          }
                        </div>
                      </div>

                      {specimen.ProjectSpecimen?.notes && (
                        <div className="mt-2">
                          <span className="text-sm font-medium text-gray-700">Notes:</span>
                          <p className="text-sm text-gray-600 mt-1">{specimen.ProjectSpecimen.notes}</p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleRemoveSpecimen(specimen)}
                        className="text-red-600 hover:text-red-900 p-2"
                        title="Remove from project"
                        disabled={loading}
                      >
                        {loading ? (
                          <LoadingSpinner size="sm" />
                        ) : (
                          <TrashIcon className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="btn-secondary"
            disabled={loading}
          >
            Close
          </button>
        </div>
      </div>

      {/* Assignment Modal */}
      {showAssignmentModal && (
        <SpecimenAssignmentModal
          project={project}
          onClose={() => setShowAssignmentModal(false)}
          onAssign={() => {
            setShowAssignmentModal(false);
            onUpdate();
          }}
        />
      )}
    </div>
  );
};

export default SpecimenManagementModal;
