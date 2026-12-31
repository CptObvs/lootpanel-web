import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth/auth.guard';
import { offlineGuard } from './core/auth/offline.guard';
import type { PageName } from './core/page-title';
import { t } from './shared/i18n/i18n';
import { startPage } from './shared/start-page';

const named = (pageName: PageName) => ({ pageName });

export const routes: Routes = [
  {
    path: '',
    redirectTo: async () => ((await offlineGuard()) ? 'community/mine' : startPage()),
    pathMatch: 'full',
  },
  {
    path: 'login',
    data: named(() => t().auth.login),
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    data: named(() => t().auth.register),
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'forgot-password',
    data: named(() => t().auth.forgotPassword.title),
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: '',
    loadComponent: () => import('./layout/layout.component').then((m) => m.LayoutComponent),
    canActivate: [authGuard],
    children: [
      // The only page that works without a connection
      {
        path: 'community/mine',
        data: named(() => t().mine.title),
        loadComponent: () => import('./features/mine/mine.component').then((m) => m.MineComponent),
      },
      {
        path: '**',
        data: named(() => t().offline.name),
        canMatch: [offlineGuard],
        loadComponent: () =>
          import('./features/offline/offline.component').then((m) => m.OfflineComponent),
      },
      {
        path: 'bots',
        data: named(() => t().nav.bots),
        loadComponent: () => import('./features/bots/bots.component').then((m) => m.BotsComponent),
      },
      {
        path: 'instances/:id',
        data: named(() => 'Bot'),
        loadComponent: () =>
          import('./features/instance-detail/instance-detail.component').then(
            (m) => m.InstanceDetailComponent,
          ),
      },
      {
        path: 'instances/:id/login',
        data: named(() => t().storeLogin.title),
        loadComponent: () =>
          import('./features/store-login/store-login.component').then((m) => m.StoreLoginComponent),
      },
      {
        path: 'community',
        data: named(() => t().nav.community),
        loadComponent: () =>
          import('./features/community/community.component').then((m) => m.CommunityComponent),
      },
      { path: 'community/games', redirectTo: 'community/casino' },
      {
        path: 'community/casino',
        data: named(() => t().casino.title),
        loadComponent: () =>
          import('./features/casino/casino.component').then((m) => m.CasinoComponent),
      },
      {
        path: 'community/shop',
        data: named(() => t().shop.title),
        loadComponent: () => import('./features/shop/shop.component').then((m) => m.ShopComponent),
      },
      {
        path: 'notifications',
        data: named(() => t().nav.notifications),
        loadComponent: () =>
          import('./features/notifications/notifications.component').then(
            (m) => m.NotificationsComponent,
          ),
      },
      { path: 'admin', redirectTo: 'admin/overview', pathMatch: 'full' },
      {
        path: 'admin/:tab',
        data: named(() => t().nav.admin),
        loadComponent: () =>
          import('./features/admin/admin.component').then((m) => m.AdminComponent),
        canActivate: [adminGuard],
      },
      {
        path: 'settings',
        data: named(() => t().nav.settings),
        loadComponent: () =>
          import('./features/settings/settings.component').then((m) => m.SettingsComponent),
      },
      {
        path: '**',
        data: named(() => t().notFound.title),
        loadComponent: () =>
          import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
