import React, { useEffect, useState } from 'react';
import { UsersIcon } from '@heroicons/react/24/outline';
import {
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
  KeyIcon,
  NoSymbolIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { usersAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import UserForm from './UserForm';
import ResetPasswordModal from './ResetPasswordModal';

const Users = () => {
  const { hasAnyRole } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({ role: '', status: '' });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [stats, setStats] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showResetPassword, setShowResetPassword] = useState(false);

  useEffect(() => {
    fetchUsers();
    fetchStats();
  }, [pagination.page, searchTerm, filters]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = { page: pagination.page, limit: pagination.limit, search: searchTerm, ...filters };
      const resp = await usersAPI.getUsers(params);
      setUsers(resp.data.data || resp.data.users || []);
      const p = resp.data.pagination || resp.data.meta || {};
      setPagination((prev) => ({
        ...prev,
        total: p.total || (resp.data.data ? resp.data.data.length : 0),
        totalPages: p.totalPages || p.pages || 1,
      }));
      setError(null);
    } catch (e) {
      console.error('Error fetching users', e);
      setError('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const resp = await usersAPI.getUserStats();
      setStats(resp.data?.data || resp.data || {});
    } catch (e) {
      // Non-blocking
      console.warn('Failed to fetch user stats');
    }
  };

  // Create flow disabled per request

  const handleEdit = (user) => {
    setSelectedUser(user);
    setShowForm(true);
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Delete user "${user.name}"? This action cannot be undone.`)) return;
    try {
      await usersAPI.deleteUser(user.id);
      await fetchUsers();
      await fetchStats();
    } catch (e) {
      const msg = e.response?.data?.message || 'Failed to delete user';
      alert(msg);
    }
  };

  const handleToggleStatus = async (user) => {
    try {
      await usersAPI.toggleUserStatus(user.id);
      await fetchUsers();
      await fetchStats();
    } catch (e) {
      const msg = e.response?.data?.message || 'Failed to toggle user status';
      alert(msg);
    }
  };

  const handleResetPassword = (user) => {
    setSelectedUser(user);
    setShowResetPassword(true);
  };

  const handleFormSubmit = async (data) => {
    try {
      if (selectedUser) {
        await usersAPI.updateUser(selectedUser.id, data);
      } else {
        await usersAPI.createUser(data);
      }
      setShowForm(false);
      await fetchUsers();
      await fetchStats();
    } catch (e) {
      throw e;
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({ role: '', status: '' });
    setSearchTerm('');
  };

  if (!hasAnyRole(['admin'])) {
    return (
      <div className="card">
        <p className="text-gray-700">You do not have permission to view this page.</p>
      </div>
    );
  }

  // Normalize stats to avoid rendering objects directly
  const byRoleObj = React.useMemo(() => {
    const source = stats?.byRole;
    if (!source) return {};
    if (Array.isArray(source)) {
      return source.reduce((acc, item) => {
        const key = item.role || item.name || item.key;
        const val = typeof item.count === 'number' ? item.count : Number(item.value) || 0;
        if (key) acc[key] = val;
        return acc;
      }, {});
    }
    return source; // assume already an object map
  }, [stats]);

  const byStatusObj = React.useMemo(() => {
    const source = stats?.byStatus;
    if (!source) return {};
    if (Array.isArray(source)) {
      return source.reduce((acc, item) => {
        const key = item.status || item.name || item.key;
        const val = typeof item.count === 'number' ? item.count : Number(item.value) || 0;
        if (key) acc[key] = val;
        return acc;
      }, {});
    }
    return source; // assume already an object map
  }, [stats]);

  const safeNum = (v, fallback = 0) => (typeof v === 'number' ? v : Number(v) || fallback);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <UsersIcon className="h-8 w-8 text-primary-600 mr-3" />
            User Management
          </h1>
          <p className="text-gray-600 mt-1">Manage users, roles, and permissions</p>
        </div>

      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="card">
            <div className="text-sm text-gray-500">Total Users</div>
            <div className="text-lg font-semibold">{safeNum(stats.total)}</div>
          </div>
          <div className="card">
            <div className="text-sm text-gray-500">Admins</div>
            <div className="text-lg font-semibold">{safeNum(byRoleObj.admin)}</div>
          </div>
          <div className="card">
            <div className="text-sm text-gray-500">Lab Workers</div>
            <div className="text-lg font-semibold">{safeNum(byRoleObj.labworker)}</div>
          </div>
          <div className="card">
            <div className="text-sm text-gray-500">Active</div>
            <div className="text-lg font-semibold">{safeNum(byStatusObj.active)}</div>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input pl-10"
            />
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <select
              value={filters.role}
              onChange={(e) => handleFilterChange('role', e.target.value)}
              className="form-input"
            >
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="labworker">Lab Worker</option>
              <option value="researcher">Researcher</option>
            </select>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="form-input"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            {(filters.role || filters.status || searchTerm) && (
              <button onClick={clearFilters} className="text-sm text-gray-600 hover:text-gray-900">Clear</button>
            )}
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>
      )}

      {/* Loading */}
      {loading && users.length === 0 ? (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" text="Loading users..." />
        </div>
      ) : (
        <div className="card p-0">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="table-header">Name</th>
                  <th className="table-header">Email</th>
                  <th className="table-header">Role</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="table-cell font-medium text-gray-900">{u.name}</td>
                    <td className="table-cell text-gray-700">{u.email}</td>
                    <td className="table-cell">
                      <span className="badge-info capitalize">{typeof u.role === 'string' ? u.role : (u.role?.name || u.role?.value || '')}</span>
                    </td>
                    <td className="table-cell">
                      <span className={`badge-${(typeof u.status === 'string' ? u.status : (u.status?.value || u.status?.status || 'inactive')) === 'active' ? 'success' : 'error'} capitalize`}>
                        {typeof u.status === 'string' ? u.status : (u.status?.value || u.status?.status || 'inactive')}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-2">
                        <button className="btn-icon" title="Edit" onClick={() => handleEdit(u)}>
                          <PencilIcon className="h-5 w-5" />
                        </button>
                        <button className="btn-icon" title={u.status === 'active' ? 'Deactivate' : 'Activate'} onClick={() => handleToggleStatus(u)}>
                          {u.status === 'active' ? (
                            <NoSymbolIcon className="h-5 w-5 text-orange-600" />
                          ) : (
                            <CheckCircleIcon className="h-5 w-5 text-green-600" />
                          )}
                        </button>
                        <button className="btn-icon" title="Reset Password" onClick={() => handleResetPassword(u)}>
                          <KeyIcon className="h-5 w-5" />
                        </button>
                        <button className="btn-icon text-red-600" title="Delete" onClick={() => handleDelete(u)}>
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between p-4">
            <div className="text-sm text-gray-600">
              Page {pagination.page} of {Math.max(1, pagination.totalPages)}
            </div>
            <div className="space-x-2">
              <button
                className="btn-secondary"
                onClick={() => setPagination((p) => ({ ...p, page: Math.max(1, p.page - 1) }))}
                disabled={pagination.page <= 1}
              >
                Previous
              </button>
              <button
                className="btn-secondary"
                onClick={() => setPagination((p) => ({ ...p, page: Math.min(p.totalPages || p.page + 1, (p.totalPages || 1)) }))}
                disabled={pagination.page >= (pagination.totalPages || 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal (create disabled) */}
      <Modal isOpen={showForm && !!selectedUser} onClose={() => setShowForm(false)} title={'Edit User'}>
        <UserForm
          user={selectedUser}
          onSubmit={handleFormSubmit}
          onCancel={() => setShowForm(false)}
        />
      </Modal>

      {/* Reset Password Modal */}
      <Modal isOpen={showResetPassword} onClose={() => setShowResetPassword(false)} title={`Reset Password: ${selectedUser?.name || ''}`}>
        <ResetPasswordModal
          userId={selectedUser?.id}
          onSubmit={async (payload) => {
            const body = {
              password: payload.password,
              newPassword: payload.password,
              requireChangeOnNextLogin: !!payload.requireChangeOnNextLogin,
            };
            await usersAPI.resetPassword(selectedUser.id, body);
            setShowResetPassword(false);
          }}
          onCancel={() => setShowResetPassword(false)}
        />
      </Modal>
    </div>
  );
};

export default Users;
