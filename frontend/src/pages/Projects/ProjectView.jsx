import React, { useState } from 'react';
import { 
  FolderIcon, 
  CalendarIcon,
  CurrencyDollarIcon,
  DocumentIcon,
  BeakerIcon,
  PencilIcon,
  UserIcon,
  TagIcon,
  BuildingOfficeIcon,
  ClockIcon,
  ArrowDownTrayIcon,
  TrashIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';
import { projectsAPI } from '../../services/api';

const ProjectView = ({ project, onClose, onEdit, onRefresh }) => {
  const { hasAnyRole, user } = useAuth();
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const getStatusBadge = (status) => {
    const statusClasses = {
      planning: 'badge-info',
      active: 'badge-success',
      completed: 'badge-success',
      suspended: 'badge-warning',
      cancelled: 'badge-error'
    };
    return statusClasses[status] || 'badge-info';
  };

  const getPriorityBadge = (priority) => {
    const priorityClasses = {
      low: 'badge-info',
      medium: 'badge-warning',
      high: 'badge-error',
      urgent: 'badge-error'
    };
    return priorityClasses[priority] || 'badge-info';
  };

  const handleFileUpload = async (event) => {
    const files = event.target.files;
    if (!files.length) return;

    setUploadingFiles(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach(file => {
        formData.append('documents', file);
      });

      await projectsAPI.uploadDocuments(project.id, formData);
      alert('Files uploaded successfully!');
      onRefresh();
    } catch (error) {
      console.error('Error uploading files:', error);
      alert('Failed to upload files. Please try again.');
    } finally {
      setUploadingFiles(false);
    }
  };

  const downloadDocument = (docItem) => {
    const downloadUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/projects/${project.id}/documents/${docItem.filename}`;
    const link = window.document.createElement('a');
    link.href = downloadUrl;
    link.download = docItem.originalName;
    link.click();
  };

  const deleteDocument = async (docItem) => {
    if (!window.confirm(`Are you sure you want to delete "${docItem.originalName}"?`)) {
      return;
    }

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/projects/${project.id}/documents/${docItem.filename}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        }
      );

      if (response.ok) {
        alert('Document deleted successfully!');
        onRefresh();
      } else {
        throw new Error('Failed to delete document');
      }
    } catch (error) {
      console.error('Error deleting document:', error);
      alert('Failed to delete document. Please try again.');
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (mimetype) => {
    const type = (mimetype || '').toLowerCase();
    if (type.includes('pdf')) return '📄';
    if (type.includes('word') || type.includes('msword') || type.includes('document')) return '📝';
    if (type.includes('sheet') || type.includes('spreadsheet') || type.includes('excel') || type.includes('csv')) return '📊';
    return '📁';
  };

  const canManageProject = () => {
    return project.createdBy === user?.id || hasAnyRole(['admin', 'labworker']);
  };

  const projectDuration = () => {
    if (!project.endDate) return 'Ongoing';
    const start = new Date(project.startDate);
    const end = new Date(project.endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 30) return `${diffDays} days`;
    if (diffDays < 365) return `${Math.round(diffDays / 30)} months`;
    return `${Math.round(diffDays / 365)} years`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center">
          <FolderIcon className="h-8 w-8 text-primary-600 mr-3" />
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{project.title}</h2>
            <p className="text-gray-600">{project.projectCode}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <span className={`badge ${getStatusBadge(project.status)}`}>
            {project.status}
          </span>
          <span className={`badge ${getPriorityBadge(project.priority)}`}>
            {project.priority} priority
          </span>
          {hasAnyRole(['admin', 'labworker', 'researcher']) && canManageProject() && (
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

      {/* Project Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center mb-2">
            <UserIcon className="h-5 w-5 text-blue-600 mr-2" />
            <h3 className="text-sm font-medium text-gray-700">Principal Investigator</h3>
          </div>
          <p className="text-lg font-semibold text-gray-900">{project.principalInvestigator}</p>
        </div>

        {project.department && (
          <div className="card">
            <div className="flex items-center mb-2">
              <BuildingOfficeIcon className="h-5 w-5 text-green-600 mr-2" />
              <h3 className="text-sm font-medium text-gray-700">Department</h3>
            </div>
            <p className="text-lg font-semibold text-gray-900">{project.department}</p>
          </div>
        )}

        <div className="card">
          <div className="flex items-center mb-2">
            <ClockIcon className="h-5 w-5 text-purple-600 mr-2" />
            <h3 className="text-sm font-medium text-gray-700">Duration</h3>
          </div>
          <p className="text-lg font-semibold text-gray-900">{projectDuration()}</p>
        </div>

        <div className="card">
          <div className="flex items-center mb-2">
            <CalendarIcon className="h-5 w-5 text-orange-600 mr-2" />
            <h3 className="text-sm font-medium text-gray-700">Start Date</h3>
          </div>
          <p className="text-lg font-semibold text-gray-900">
            {new Date(project.startDate).toLocaleDateString()}
          </p>
        </div>

        {project.endDate && (
          <div className="card">
            <div className="flex items-center mb-2">
              <CalendarIcon className="h-5 w-5 text-red-600 mr-2" />
              <h3 className="text-sm font-medium text-gray-700">End Date</h3>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {new Date(project.endDate).toLocaleDateString()}
            </p>
          </div>
        )}

        {project.budget && (
          <div className="card">
            <div className="flex items-center mb-2">
              <CurrencyDollarIcon className="h-5 w-5 text-green-600 mr-2" />
              <h3 className="text-sm font-medium text-gray-700">Budget</h3>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              ${parseFloat(project.budget).toLocaleString()}
            </p>
          </div>
        )}
      </div>

      {/* Funding */}
      {project.funding && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Funding Source</h3>
          <p className="text-gray-700">{project.funding}</p>
        </div>
      )}

      {/* Description */}
      {project.description && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Description</h3>
          <p className="text-gray-700 whitespace-pre-wrap">{project.description}</p>
        </div>
      )}

      {/* Tags */}
      {project.tags && project.tags.length > 0 && (
        <div className="card">
          <div className="flex items-center mb-3">
            <TagIcon className="h-5 w-5 text-gray-600 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">Tags</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {project.tags.map((tag, index) => (
              <span
                key={index}
                className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-800"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Documents */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <DocumentIcon className="h-5 w-5 text-gray-600 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">Documents</h3>
            {project.documents && (
              <span className="ml-2 text-sm text-gray-500">({project.documents.length})</span>
            )}
          </div>
          
          {hasAnyRole(['admin', 'labworker', 'researcher']) && canManageProject() && (
            <div>
              <input
                type="file"
                id="file-upload"
                multiple
                accept=".pdf,.doc,.docx,.csv,.xls,.xlsx"
                onChange={handleFileUpload}
                className="hidden"
                disabled={uploadingFiles}
              />
              <label
                htmlFor="file-upload"
                className={`btn-secondary cursor-pointer inline-flex items-center ${uploadingFiles ? 'opacity-50' : ''}`}
              >
                {uploadingFiles ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600 mr-2"></div>
                    Uploading...
                  </>
                ) : (
                  <>
                    <DocumentIcon className="h-4 w-4 mr-2" />
                    Upload Files
                  </>
                )}
              </label>
            </div>
          )}
        </div>

        {project.documents && project.documents.length > 0 ? (
          <div className="space-y-3">
            {project.documents.map((doc, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <span className="text-2xl mr-3">{getFileIcon(doc.mimetype)}</span>
                  <div>
                    <p className="font-medium text-gray-900">{doc.originalName}</p>
                    <p className="text-sm text-gray-500">
                      {formatFileSize(doc.size)} • Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => downloadDocument(doc)}
                    className="text-blue-600 hover:text-blue-900"
                    title="Download"
                  >
                    <ArrowDownTrayIcon className="h-5 w-5" />
                  </button>
                  {canManageProject() && (
                    <button
                      onClick={() => deleteDocument(doc)}
                      className="text-red-600 hover:text-red-900"
                      title="Delete"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <DocumentIcon className="h-12 w-12 mx-auto mb-3 text-gray-300" />
            <p>No documents uploaded yet</p>
            <p className="text-sm">Supported formats: PDF, Word documents, CSV, Excel files</p>
          </div>
        )}
      </div>

      {/* Specimens */}
      {project.specimens && project.specimens.length > 0 && (
        <div className="card">
          <div className="flex items-center mb-4">
            <BeakerIcon className="h-5 w-5 text-gray-600 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">
              Associated Specimens ({project.specimens.length})
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {project.specimens.map((specimen) => (
              <div key={specimen.id} className="border border-gray-200 rounded-lg p-3">
                <div className="flex justify-between items-start mb-2">
                  <p className="font-medium text-gray-900">{specimen.specimenId}</p>
                  <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">
                    {specimen.type}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  {specimen.quantity} {specimen.unit}
                </p>
                {specimen.ProjectSpecimen && (
                  <div className="mt-2 text-xs text-gray-500">
                    <p>Usage: {specimen.ProjectSpecimen.usageType}</p>
                    {specimen.ProjectSpecimen.quantityUsed && (
                      <p>Used: {specimen.ProjectSpecimen.quantityUsed}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Creation Info */}
      <div className="card bg-gray-50">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
          <div>
            <span className="font-medium">Created by:</span>{' '}
            {project.creator ? `${project.creator.firstName} ${project.creator.lastName}` : 'Unknown'}
          </div>
          <div>
            <span className="font-medium">Created on:</span>{' '}
            {new Date(project.createdAt).toLocaleDateString()}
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

export default ProjectView;
