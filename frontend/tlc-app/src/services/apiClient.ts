/**
 * API Client with offline sync support
 *
 * BACKEND INTEGRATION REQUIREMENTS:
 *
 * 1. ADD VERSIONING TO ALL MODELS:
 *    - All POST responses should return: { data: {..., version: 1} }
 *    - All GET responses should return: { data: {..., version: 1} }
 *    - All PUT responses should return: { data: {..., version: 2} }
 *
 * 2. ENDPOINT: POST /api/sync/bulk (NEW)
 *    - Accepts array of create/update/delete operations
 *    - Handles conflicts server-side
 *    - Returns results with serverIds and versions
 *
 * 3. HEADERS EXPECTED:
 *    - X-Device-Id: Unique device identifier (auto-sent)
 *    - Authorization: Bearer token (auto-sent)
 *
 * 4. EXISTING ENDPOINTS UPDATE:
 *    - /attendance/tlc - Add version to response
 *    - /teachers - Add version to response
 *    - /tlcgroups - Add version to response
 *    - All others - Add version field
 *
 * TODO:
 * - Update all POST/GET/PUT endpoints to return version
 * - Create POST /api/sync/bulk endpoint
 * - Add SyncAuditLog model for tracking
 * - Test with frontend sync service
 */
import axios from 'axios';
import type { AxiosInstance } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// ApiError interface no longer needed - axios AxiosError is used instead

class ApiClient {
  private instance: AxiosInstance;

  constructor() {
    this.instance = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add token to requests if available
    this.instance.interceptors.request.use((config: any) => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle response errors
    this.instance.interceptors.response.use(
      (response: any) => response,
      (error: any) => {
        if (error.response?.status === 401) {
          // Unauthorized - redirect to login
          localStorage.removeItem('accessToken');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Master Data APIs
  getDistricts = () => this.instance.get('/districts');
  getDistrictById = (id: number) => this.instance.get(`/districts/${id}`);
  createDistrict = (data: any) => this.instance.post('/districts', data);
  updateDistrict = (id: number, data: any) => this.instance.put(`/districts/${id}`, data);
  deleteDistrict = (id: number) => this.instance.delete(`/districts/${id}`);

  getBlocks = (districtId?: number) =>
    this.instance.get('/blocks', { params: { districtId } });
  createBlock = (data: any) => this.instance.post('/blocks', data);

  getCoaches = (districtId?: number, blockId?: number) =>
    this.instance.get('/coaches', { params: { districtId, blockId } });
  createCoach = (data: any) => this.instance.post('/coaches', data);

  getTeachers = () => this.instance.get('/teachers');
  getTeachersByGroup = (groupId: number) =>
    this.instance.get(`/teachers?groupId=${groupId}`);
  createTeacher = (data: unknown) => this.instance.post('/teachers', data);

  getTLCGroups = () => this.instance.get('/tlcgroups');
  getTLCGroupById = (id: number) => this.instance.get(`/tlcgroups/${id}`);
  createTLCGroup = (data: any) => this.instance.post('/tlcgroups', data);

  getTLCMembers = (groupId: number) =>
    this.instance.get(`/tlcgroups/${groupId}/members`);

  // Bulk Upload APIs
  uploadCoaches = (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return this.instance.post('/upload/coaches', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  };

  uploadTeachers = (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return this.instance.post('/upload/teachers', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  };

  uploadTLCGroups = (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return this.instance.post('/upload/tlcgroups', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  };

  uploadTeacherLeaders = (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return this.instance.post('/upload/teacherleaders', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  };

  uploadTLCAndMasterclass = (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return this.instance.post('/upload/tlcandmasterclass', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  };

  // Attendance APIs
  recordTLCAttendance = (data: any) =>
    this.instance.post('/attendance/tlc', data);

  recordMasterclassAttendance = (data: any) =>
    this.instance.post('/attendance/masterclass', data);

  // TLC & Masterclass Events
  getTLCAndMasterclasses = (params?: { type?: string; status?: string; districtId?: number; blockId?: number; tlcGroupId?: number; year?: number }) =>
    this.instance.get('/tlcandmasterclass', { params });

  createTLCAndMasterclass = (data: unknown) =>
    this.instance.post('/tlcandmasterclass', data);

  updateTLCAndMasterclass = (id: number, data: unknown) =>
    this.instance.put(`/tlcandmasterclass/${id}`, data);

  // Analytics APIs
  getDashboardKpis = (districtId?: number, blockId?: number) =>
    this.instance.get('/analytics/dashboard', {
      params: { districtId, blockId }
    });

  getYearEndSummary = (districtId?: number, blockId?: number, year?: number) =>
    this.instance.get('/analytics/yearend-summary', {
      params: { districtId, blockId, year },
    });

  getTLCGroupReport = (tlcGroupId: number) =>
    this.instance.get(`/analytics/tlcgroup/${tlcGroupId}`);

  getLongitudinalAnalysis = (districtId?: number, blockId?: number) =>
    this.instance.get('/analytics/longitudinal', {
      params: { districtId, blockId },
    });

  // User Management APIs
  getUsers = () => this.instance.get('/users');
  createUser = (data: unknown) => this.instance.post('/users', data);
  updateUser = (id: number, data: unknown) => this.instance.put(`/users/${id}`, data);
  activateUser   = (id: number) => this.instance.patch(`/users/${id}/activate`);
  deactivateUser = (id: number) => this.instance.patch(`/users/${id}/deactivate`);

  // Generic CRUD APIs for sync operations
  get = (endpoint: string, config?: any) => this.instance.get(endpoint, config);
  post = (endpoint: string, data?: any, config?: any) => this.instance.post(endpoint, data, config);
  put = (endpoint: string, data?: any, config?: any) => this.instance.put(endpoint, data, config);
  patch = (endpoint: string, data?: any, config?: any) => this.instance.patch(endpoint, data, config);
  delete = (endpoint: string, config?: any) => this.instance.delete(endpoint, config);

  // Enhanced sync-specific APIs
  getRecord = (entityType: string, id: number) =>
    this.instance.get(`/${entityType}/${id}`);

  updateRecord = (entityType: string, id: number, data: any) =>
    this.instance.put(`/${entityType}/${id}`, data);

  deleteRecord = (entityType: string, id: number) =>
    this.instance.delete(`/${entityType}/${id}`);

  createTLC = (data: any) =>
    this.instance.post('/tlcandmasterclass', data);
}

export default new ApiClient();
