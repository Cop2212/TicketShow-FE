export interface RoleItem {
  id: string;
  code: string;
  name: string;
  description?: string;
  isSystem: boolean;
  userCount: number;
  permissionCount: number;
}

export interface PermissionItem {
  id: string;
  code: string;
  name: string;
  description?: string;
}

export interface ModulePermissions {
  module: string;
  permissions: PermissionItem[];
}

export interface MenuItem {
  id: string;
  title: string;
  routePath: string;
  icon: string;
  parentId?: string;
  sortOrder: number;
  permissionCode?: string;
  isActive: boolean;
}

export interface AdminUserItem {
  id: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  isActive: boolean;
  createdAt: string;
  roleNames: string[];
  roleIds: string[];
}

export interface DashboardRecentEvent {
  id: string;
  title: string;
  slug: string;
  venueName: string;
  startTime: string;
  status: number;
  totalSeats: number;
  soldSeats: number;
  revenue: number;
}

export interface DashboardRecentOrder {
  orderId: string;
  orderCode: string;
  customerName: string;
  customerEmail: string;
  totalAmount: number;
  paymentStatus: string;
  createdAt: string;
  ticketCount: number;
}

export interface DashboardStats {
  totalEvents: number;
  publishedEvents: number;
  totalSeats: number;
  totalTicketsSold: number;
  totalRevenue: number;
  overallCheckInRate: number;
  totalCheckedInTickets: number;
  recentEvents: DashboardRecentEvent[];
  recentOrders: DashboardRecentOrder[];
}
