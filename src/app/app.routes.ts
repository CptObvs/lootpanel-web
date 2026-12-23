import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth/auth.guard';
import type { PageName } from './core/page-title';
import { t } from './shared/i18n/i18n';

const named = (pageName: PageName) => ({ pageName });

export const routes: Routes = [
  { path: '', redirectTo: 'twitch', pathMatch: 'full' },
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
    path: '',
    loadComponent: () => import('./layout/layout.component').then((m) => m.LayoutComponent),
    canActivate: [authGuard],
    children: [
      {
        path: 'twitch',
        data: named(() => t().nav.twitch),
        loadComponent: () =>
          import('./features/twitch/twitch.component').then((m) => m.TwitchComponent),
      },
      { path: 'dashboard', redirectTo: 'twitch' },
      {
        path: 'games-claimer',
        data: named(() => t().nav.games),
        loadComponent: () =>
          import('./features/games-claimer/games-claimer.component').then(
            (m) => m.GamesClaimerComponent,
          ),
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
