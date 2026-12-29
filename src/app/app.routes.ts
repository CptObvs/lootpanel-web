import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth/auth.guard';
import type { PageName } from './core/page-title';
import { t } from './shared/i18n/i18n';

const named = (pageName: PageName) => ({ pageName });

export const routes: Routes = [
  { path: '', redirectTo: 'bots', pathMatch: 'full' },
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
    path: 'request-access',
    data: { ...named(() => t().auth.requests.access.title), type: 'access' },
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/request.component').then((m) => m.RequestComponent),
  },
  {
    path: 'forgot-password',
    data: { ...named(() => t().auth.requests.password.title), type: 'password' },
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/request.component').then((m) => m.RequestComponent),
  },
  {
    path: '',
    loadComponent: () => import('./layout/layout.component').then((m) => m.LayoutComponent),
    canActivate: [authGuard],
    children: [
      {
        path: 'bots',
        data: named(() => t().nav.bots),
        loadComponent: () => import('./features/bots/bots.component').then((m) => m.BotsComponent),
      },
      // Addresses of earlier versions
      { path: 'twitch', redirectTo: 'bots' },
      { path: 'games-claimer', redirectTo: 'bots' },
      { path: 'dashboard', redirectTo: 'bots' },
      { path: 'leaderboard', redirectTo: 'community' },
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
