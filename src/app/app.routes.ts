import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'tabs',
    pathMatch: 'full',
  },
  {
    path: 'tabs',
    loadComponent: () => import('./tabs/tabs.page').then(m => m.TabsPage),
    children: [
      {
        path: 'home',
        loadComponent: () => import('./home/home.page').then(m => m.HomePage),
      },
      {
        path: 'voz',
        loadComponent: () => import('./voz/voz.page').then(m => m.VozPage),
      },
      {
        path: 'mapa',
        loadComponent: () => import('./mapa/mapa.page').then(m => m.MapaPage),
      },
      {
        path: 'tiempo',
        loadComponent: () => import('./tiempo/tiempo.page').then(m => m.TiempoPage),
      },
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full',
      },
    ],
  },
];
