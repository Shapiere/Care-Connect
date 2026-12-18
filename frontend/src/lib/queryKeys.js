/**
 * Kunci TanStack Query terpusat agar seluruh halaman & modal saling
 * menyinkronkan cache lewat prefix invalidation yang konsisten.
 */
export const queryKeys = {
  projectsAll: ['projects'],
  projects: (params = {}) => ['projects', params],
  projectDetail: (id) => ['project', id],
  donors: (projectId) => ['project', projectId, 'donors'],
  volunteers: (projectId) => ['project', projectId, 'volunteers'],
  myVolunteers: ['volunteers', 'me'],
  stats: ['stats'],
  myDonations: ['donations', 'me'],
  myProjects: ['projects', 'me'],
  notifications: ['notifications'],
  unreadCount: ['notifications', 'unread-count'],
  adminStats: ['admin', 'stats'],
  adminProjectsAll: ['admin', 'projects'],
  adminProjects: (params = {}) => ['admin', 'projects', params],
  adminDonationsAll: ['admin', 'donations'],
  adminDonations: (params = {}) => ['admin', 'donations', params],
  adminVolunteersAll: ['admin', 'volunteers'],
  adminVolunteers: (params = {}) => ['admin', 'volunteers', params],
};
