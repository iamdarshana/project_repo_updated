import React, { useState, useEffect } from 'react';
import { projectsAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import {
  FolderIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  FunnelIcon,
  BeakerIcon,
  DocumentIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import ProjectForm from './ProjectForm';
import ProjectView from './ProjectView';
import SpecimenAssignmentModal from './SpecimenAssignmentModal';
import SpecimenManagementModal from './SpecimenManagementModal';

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    priority: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });
  const [selectedProject, setSelectedProject] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showView, setShowView] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showSpecimenAssignment, setShowSpecimenAssignment] = useState(false);
  const [showSpecimenManagement, setShowSpecimenManagement] = useState(false);
  const [stats, setStats] = useState(null);

  const { hasAnyRole } = useAuth();

  useEffect(() => {
    fetchProjects();
    fetchStats();
  }, [pagination.page, searchTerm, filters]);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        ...filters
      };

      const response = await projectsAPI.getProjects(params);
      setProjects(response.data.data);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total,
        totalPages: response.data.pagination.totalPages
      }));
      setError(null);
    } catch (error) {
      console.error('Error fetching projects:', error);
      setError('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await projectsAPI.getProjectStats();
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching project stats:', error);
    }
  };

  const handleCreate = () => {
    setSelectedProject(null);
    setShowForm(true);
  };

  const handleEdit = (project) => {
    setSelectedProject(project);
    setShowForm(true);
  };

  const handleView = async (project) => {
    try {
      const response = await projectsAPI.getProject(project.id);
      setSelectedProject(response.data.data);
      setShowView(true);
    } catch (error) {
      console.error('Error fetching project details:', error);
      const status = error?.response?.status;
      let message = error?.response?.data?.message || error?.message || 'Failed to load project details';
      if (status === 403) message = 'You do not have permission to view this project.';
      if (status === 404) message = 'Project not found or no longer exists.';
      alert(`${message}${status ? ` (status ${status})` : ''} — showing limited details.`);
      // Fallback: open with available list item data so the user can still view basic info
      setSelectedProject(project);
      setShowView(true);
    }
  };

  const handleDelete = async (project) => {
    if (!window.confirm(`Are you sure you want to delete project "${project.title}"?`)) {
      return;
    }

    try {
      await projectsAPI.deleteProject(project.id);
      await fetchProjects();
      await fetchStats();
    } catch (error) {
      console.error('Error deleting project:', error);
      const message = error.response?.data?.message || 'Failed to delete project';
      alert(message);
    }
  };

  const handleAssignSpecimen = (project) => {
    setSelectedProject(project);
    setShowSpecimenAssignment(true);
  };

  const handleManageSpecimens = async (project) => {
    try {
      const response = await projectsAPI.getProject(project.id);
      setSelectedProject(response.data.data);
      setShowSpecimenManagement(true);
    } catch (error) {
      console.error('Error fetching project details:', error);
      const status = error?.response?.status;
      let message = error?.response?.data?.message || error?.message || 'Failed to load project details';
      if (status === 403) message = 'You do not have permission to manage specimens for this project.';
      if (status === 404) message = 'Project not found or no longer exists.';
      alert(`${message}${status ? ` (status ${status})` : ''}`);
    }
  };

  const handleFormSubmit = async (formData) => {
    try {
      if (selectedProject) {
        await projectsAPI.updateProject(selectedProject.id, formData);
      } else {
        await projectsAPI.createProject(formData);
      }
      setShowForm(false);
      await fetchProjects();
      await fetchStats();
    } catch (error) {
      console.error('Error saving project:', error);
      throw error;
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      status: '',
      priority: ''
    });
    setSearchTerm('');
  };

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

  const getDaysRemaining = (endDate) => {
    if (!endDate) return null;
    const today = new Date();
    const end = new Date(endDate);
    const diffTime = end - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return { days: Math.abs(diffDays), status: 'overdue' };
    if (diffDays <= 7) return { days: diffDays, status: 'urgent' };
    if (diffDays <= 30) return { days: diffDays, status: 'soon' };
    return { days: diffDays, status: 'normal' };
  };

  if (loading && projects.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading projects..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <FolderIcon className="h-8 w-8 text-primary-600 mr-3" />
            Project Management
          </h1>
          <p className="text-gray-600 mt-1">Manage research projects and document uploads</p>
        </div>
        
        {hasAnyRole(['admin', 'labworker', 'researcher']) && (
          <button
            onClick={handleCreate}
            className="btn-primary flex items-center"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            New Project
          </button>
        )}
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <FolderIcon className="h-8 w-8 text-primary-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Projects</dt>
                  <dd className="text-lg font-medium text-gray-900">{stats.total}</dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                  <span className="text-green-600 font-bold">A</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Active</dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.byStatus?.active || 0}
                  </dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 font-bold">P</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Planning</dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.byStatus?.planning || 0}
                  </dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ExclamationTriangleIcon className="h-8 w-8 text-red-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">High Priority</dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {(stats.byPriority?.high || 0) + (stats.byPriority?.urgent || 0)}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="btn-secondary flex items-center"
            >
              <FunnelIcon className="h-5 w-5 mr-2" />
              Filters
            </button>
            
            {(filters.status || filters.priority || searchTerm) && (
              <button
                onClick={clearFilters}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="form-input"
                >
                  <option value="">All Statuses</option>
                  <option value="planning">Planning</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="suspended">Suspended</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              
              <div>
                <label className="form-label">Priority</label>
                <select
                  value={filters.priority}
                  onChange={(e) => handleFilterChange('priority', e.target.value)}
                  className="form-input"
                >
                  <option value="">All Priorities</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Projects Table */}
      <div className="card p-0">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="table-header">Project</th>
                <th className="table-header">Principal Investigator</th>
                <th className="table-header">Status</th>
                <th className="table-header">Priority</th>
                <th className="table-header">Timeline</th>
                <th className="table-header">Resources</th>
                <th className="table-header">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {projects.map((project) => {
                const timelineInfo = getDaysRemaining(project.endDate);
                
                return (
                  <tr key={project.id} className="hover:bg-gray-50">
                    <td className="table-cell">
                      <div>
                        <p className="font-medium text-gray-900">{project.title}</p>
                        <p className="text-sm text-gray-600">{project.projectCode}</p>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div>
                        <p className="text-gray-900">{project.principalInvestigator}</p>
                        {project.department && (
                          <p className="text-sm text-gray-500">{project.department}</p>
                        )}
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${getStatusBadge(project.status)}`}>
                        {project.status}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${getPriorityBadge(project.priority)}`}>
                        {project.priority}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="text-sm">
                        <p className="text-gray-900">
                          {new Date(project.startDate).toLocaleDateString()}
                        </p>
                        {timelineInfo && (
                          <p className={`text-xs ${
                            timelineInfo.status === 'overdue' ? 'text-red-600' :
                            timelineInfo.status === 'urgent' ? 'text-orange-600' :
                            timelineInfo.status === 'soon' ? 'text-yellow-600' :
                            'text-gray-500'
                          }`}>
                            {timelineInfo.status === 'overdue' 
                              ? `${timelineInfo.days} days overdue`
                              : `${timelineInfo.days} days remaining`
                            }
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center space-x-3 text-sm text-gray-500">
                        <div className="flex items-center">
                          <BeakerIcon className="h-4 w-4 mr-1" />
                          <span>{project.specimens?.length || 0}</span>
                        </div>
                        <div className="flex items-center">
                          <DocumentIcon className="h-4 w-4 mr-1" />
                          <span>{project.documents?.length || 0}</span>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleView(project)}
                          className="text-blue-600 hover:text-blue-900"
                          title="View"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        
                        {hasAnyRole(['admin', 'labworker', 'researcher']) && (
                          <>
                            <button
                              onClick={() => handleManageSpecimens(project)}
                              className="text-purple-600 hover:text-purple-900"
                              title="Manage Specimens"
                            >
                              <BeakerIcon className="h-4 w-4" />
                            </button>

                            <button
                              onClick={() => handleEdit(project)}
                              className="text-green-600 hover:text-green-900"
                              title="Edit"
                            >
                              <PencilIcon className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        
                        {hasAnyRole(['admin', 'labworker']) && (
                          <button
                            onClick={() => handleDelete(project)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {projects.length === 0 && !loading && (
          <div className="text-center py-12">
            <FolderIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No projects found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || Object.values(filters).some(f => f) 
                ? 'Try adjusting your search or filters'
                : 'Get started by creating your first project'
              }
            </p>
            {hasAnyRole(['admin', 'labworker', 'researcher']) && (
              <button onClick={handleCreate} className="btn-primary">
                New Project
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
            {pagination.total} results
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              disabled={pagination.page === 1}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              disabled={pagination.page === pagination.totalPages}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {showForm && (
        <Modal
          isOpen={showForm}
          onClose={() => setShowForm(false)}
          title={selectedProject ? 'Edit Project' : 'Create New Project'}
        >
          <ProjectForm
            project={selectedProject}
            onSubmit={handleFormSubmit}
            onCancel={() => setShowForm(false)}
          />
        </Modal>
      )}

      {showView && selectedProject && (
        <Modal
          isOpen={showView}
          onClose={() => setShowView(false)}
          title="Project Details"
        >
          <ProjectView
            project={selectedProject}
            onClose={() => setShowView(false)}
            onEdit={() => {
              setShowView(false);
              handleEdit(selectedProject);
            }}
            onRefresh={() => handleView(selectedProject)}
          />
        </Modal>
      )}

      {showSpecimenAssignment && selectedProject && (
        <SpecimenAssignmentModal
          project={selectedProject}
          onClose={() => setShowSpecimenAssignment(false)}
          onAssign={() => {
            setShowSpecimenAssignment(false);
            handleView(selectedProject);
          }}
        />
      )}

      {showSpecimenManagement && selectedProject && (
        <SpecimenManagementModal
          project={selectedProject}
          onClose={() => setShowSpecimenManagement(false)}
          onUpdate={() => handleManageSpecimens(selectedProject)}
        />
      )}
    </div>
  );
};

export default Projects;
