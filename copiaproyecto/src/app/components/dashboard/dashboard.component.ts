import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { GimnasioService } from '../../services/gimnasio.service';
import { Socio, Cuota } from '../../../electron.d';
import { ThemeService } from '../../services/theme.service';

interface SocioConEstado {
  socio: Socio;
  ultimaCuota: Cuota | null;
  fechaVencimiento: Date | null;
  estado: 'vencido' | 'por_vencer';
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  sociosConProblemas: SocioConEstado[] = [];
  cargando: boolean = true;
  totalSocios: number = 0;
  
  constructor(
    private gimnasioService: GimnasioService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private themeService: ThemeService
  ) {}

  async ngOnInit() {
    await this.cargarDatos();
  }

  async cargarDatos() {
    this.cargando = true;
    const socios = await this.gimnasioService.getSocios();
    const todasLasCuotas = await this.gimnasioService.getAllCuotas();
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const en3Dias = new Date(hoy);
    en3Dias.setDate(hoy.getDate() + 3);
    this.totalSocios = socios.length;

    const resultado: SocioConEstado[] = [];

    for (const socio of socios) {
      const cuotasSocio = todasLasCuotas
        .filter(c => c.socio_id === socio.id)
        .sort((a, b) => new Date(b.fecha_pago).getTime() - new Date(a.fecha_pago).getTime());

      const ultimaCuota = cuotasSocio[0] || null;

      if (!ultimaCuota) {
        resultado.push({ socio, ultimaCuota: null, fechaVencimiento: null, estado: 'vencido' });
        continue;
      }

      const fechaVencimiento = new Date(ultimaCuota.fecha_pago + 'T00:00:00');
      fechaVencimiento.setMonth(fechaVencimiento.getMonth() + 1);

      if (fechaVencimiento < hoy) {
        resultado.push({ socio, ultimaCuota, fechaVencimiento, estado: 'vencido' });
      } else if (fechaVencimiento <= en3Dias) {
        resultado.push({ socio, ultimaCuota, fechaVencimiento, estado: 'por_vencer' });
      }
    }

    this.sociosConProblemas = resultado.sort((a, b) => {
      if (a.estado === 'vencido' && b.estado !== 'vencido') return -1;
      if (a.estado !== 'vencido' && b.estado === 'vencido') return 1;
      return 0;
    });

    this.cargando = false;
    this.themeService.sociosConProblemas.set(resultado.length);
    this.cdr.detectChanges();
  }

  formatearFecha(fecha: Date | null): string {
    if (!fecha) return '-';
    return `${String(fecha.getDate()).padStart(2, '0')}/${String(fecha.getMonth() + 1).padStart(2, '0')}/${fecha.getFullYear()}`;
  }

  enviarWhatsApp(item: SocioConEstado) {
    let mensaje: string;

    if (item.estado === 'vencido') {
      mensaje = encodeURIComponent(
        `Hola ${item.socio.nombre}, te recordamos que tu cuota en el gimnasio está VENCIDA. Por favor acercate a renovarla para seguir disfrutando de nuestros servicios. ¡Te esperamos!`
      );
    } else {
      mensaje = encodeURIComponent(
        `Hola ${item.socio.nombre}, te recordamos que tu cuota en el gimnasio está próxima a vencer. Por favor acercate a renovarla antes de que expire. ¡Gracias!`
      );
    }

    const url = `https://wa.me/54${item.socio.telefono}?text=${mensaje}`;
    window.electronAPI.openExternal(url);
  }

  verCuotas(id: number) {
    this.router.navigate(['/cuotas', id]);
  }

  irASocios() {
    this.router.navigate(['/socios']);
  }
}