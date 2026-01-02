import { Routes } from '@angular/router';
import { authGuard } from './sevices/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path:'',
    canActivate:[authGuard],
    loadComponent:()=>import('./pages/upload-excel/upload-excel').then(m=>m.UploadExcelComponent),
  },{
    path:'**',
    loadComponent:()=>import('./pages/nopagefound/nopagefound').then(m=>m.Nopagefound)
  }
];
