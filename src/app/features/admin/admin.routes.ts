import { Routes } from '@angular/router';
import { adminDashboardGuard, permissionGuard } from '../../core/guards/auth.guard';
import { UserRole } from '../../core/models';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    canActivate: [adminDashboardGuard],
    loadComponent: () => import('./dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent)
  },
  {
    path: 'events',
    canActivate: [permissionGuard([UserRole.Admin, UserRole.Organizer], 'events.view')],
    loadComponent: () => import('./events/admin-events.component').then(m => m.AdminEventsComponent)
  },
  {
    path: 'events/create',
    canActivate: [permissionGuard([UserRole.Admin, UserRole.Organizer], 'events.create')],
    loadComponent: () => import('./events/admin-create-event.component').then(m => m.AdminCreateEventComponent)
  },
  {
    path: 'venues',
    canActivate: [permissionGuard([UserRole.Admin, UserRole.Organizer, UserRole.VenueOwner], 'venues.view')],
    loadComponent: () => import('./venues/admin-venues.component').then(m => m.AdminVenuesComponent)
  },
  {
    path: 'venue-bookings',
    canActivate: [permissionGuard([UserRole.Admin, UserRole.Organizer, UserRole.VenueOwner], 'venue_bookings.view')],
    loadComponent: () => import('./venue-bookings/admin-venue-bookings.component').then(m => m.AdminVenueBookingsComponent)
  },
  {
    path: 'orders',
    canActivate: [permissionGuard([UserRole.Admin, UserRole.Organizer], 'orders.view')],
    loadComponent: () => import('./orders/admin-orders.component').then(m => m.AdminOrdersComponent)
  },
  {
    path: 'scanner',
    canActivate: [permissionGuard([UserRole.Admin, UserRole.Staff, UserRole.Organizer], 'checkin.scan')],
    loadComponent: () => import('../staff-scanner/staff-scanner.component').then(m => m.StaffScannerComponent)
  },
  {
    path: 'users',
    canActivate: [permissionGuard([UserRole.Admin], 'users.view')],
    loadComponent: () => import('./users/admin-users.component').then(m => m.AdminUsersComponent)
  },
  {
    path: 'roles',
    canActivate: [permissionGuard([UserRole.Admin], 'roles.view')],
    loadComponent: () => import('./roles/admin-roles.component').then(m => m.AdminRolesComponent)
  },
  {
    path: 'menus',
    canActivate: [permissionGuard([UserRole.Admin], 'menus.view')],
    loadComponent: () => import('./menus/admin-menus.component').then(m => m.AdminMenusComponent)
  }
];
