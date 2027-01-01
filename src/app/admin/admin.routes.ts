import { Routes } from '@angular/router';
import { authGuard } from '../core/admin';

export const ADMIN_ROUTES: Routes = [
  { path: 'login', loadComponent: () => import('./login').then((m) => m.AdminLogin), title: 'Sign in · Admin' },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout').then((m) => m.AdminLayout),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./dashboard').then((m) => m.AdminDashboard), title: 'Dashboard · Admin' },
      { path: 'settings', loadComponent: () => import('./settings').then((m) => m.AdminSettings), title: 'Texts & links · Admin' },
      { path: 'cards', loadComponent: () => import('./cards').then((m) => m.AdminCards), title: 'Cards · Admin' },
      { path: 'projects', loadComponent: () => import('./projects').then((m) => m.AdminProjects), title: 'Projects · Admin' },
      { path: 'skills', loadComponent: () => import('./skills').then((m) => m.AdminSkills), title: 'Skills · Admin' },
      { path: 'experience', loadComponent: () => import('./experience').then((m) => m.AdminExperience), title: 'Experience · Admin' },
      { path: 'contact', loadComponent: () => import('./contact').then((m) => m.AdminContact), title: 'Contact · Admin' },
      { path: 'password', loadComponent: () => import('./password').then((m) => m.AdminPassword), title: 'Password · Admin' },
    ],
  },
  { path: '**', redirectTo: '' },
];
