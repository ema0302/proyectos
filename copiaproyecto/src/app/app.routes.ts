import { Routes } from '@angular/router';
import { SociosComponent } from './components/socios/socios.component';
import { CuotasComponent } from './components/cuotas/cuotas.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { BalanceComponent } from './components/balance/balance.component';
import { AccesoComponent } from './components/acceso/acceso.component';

export const routes: Routes = [
  { path: '', redirectTo: 'socios', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'socios', component: SociosComponent },
  { path: 'cuotas/:id', component: CuotasComponent },
  { path: 'balance', component: BalanceComponent },
  { path: 'acceso', component: AccesoComponent },
];