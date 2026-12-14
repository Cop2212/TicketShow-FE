import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NavigationService } from '../services/navigation.service';
import { UserRole } from '../models';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });
};

export const roleGuard = (allowedRoles: UserRole[]): CanActivateFn => {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    const userRole = authService.userRole();
    if (userRole && allowedRoles.includes(userRole)) {
      return true;
    }

    return router.createUrlTree(['/']);
  };
};

export const permissionGuard = (allowedRoles: UserRole[], requiredPermission?: string): CanActivateFn => {
  return () => {
    const authService = inject(AuthService);
    const navigationService = inject(NavigationService);
    const router = inject(Router);

    const userRole = authService.userRole();
    return navigationService.ensureLoaded(userRole).pipe(
      map(loaded => {
        if (loaded) {
          if (requiredPermission) {
            return navigationService.hasPermission(requiredPermission)
              ? true
              : router.createUrlTree(['/']);
          }
          if (navigationService.permissions().length > 0 || (userRole != null && allowedRoles.includes(userRole))) {
            return true;
          }
          return router.createUrlTree(['/']);
        }

        if (userRole && allowedRoles.includes(userRole)) {
          return true;
        }
        return router.createUrlTree(['/']);
      })
    );
  };
};

export const adminDashboardGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const navigationService = inject(NavigationService);
  const router = inject(Router);

  const userRole = authService.userRole();
  return navigationService.ensureLoaded(userRole).pipe(
    map(loaded => {
      if (loaded) {
        if (navigationService.hasPermission('dashboard.view')) {
          return true;
        }
        if (navigationService.hasPermission('checkin.scan')) {
          return router.createUrlTree(['/admin/scanner']);
        }
        const firstMenu = navigationService.menus()[0];
        if (firstMenu?.routePath && firstMenu.routePath !== '/admin') {
          return router.createUrlTree([firstMenu.routePath]);
        }
        return router.createUrlTree(['/']);
      }

      if (userRole === UserRole.Staff) {
        return router.createUrlTree(['/admin/scanner']);
      }
      if (userRole && [UserRole.Admin, UserRole.Organizer, UserRole.VenueOwner].includes(userRole)) {
        return true;
      }

      return router.createUrlTree(['/']);
    })
  );
};
