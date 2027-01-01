import { Routes } from '@angular/router';
import { SitePage } from './public/site-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: SitePage },
  { path: 'admin', loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES) },
  { path: '**', redirectTo: '' },
];
