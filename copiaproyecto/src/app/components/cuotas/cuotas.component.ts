import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { GimnasioService } from '../../services/gimnasio.service';
import { Socio, Cuota } from '../../../electron.d';

@Component({
  selector: 'app-cuotas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cuotas.component.html',
  styleUrl: './cuotas.component.css'
})
export class CuotasComponent implements OnInit {
  socio: Socio | null = null;
  cuotas: Cuota[] = [];
  modalVisible: boolean = false;
  modalMensaje: string = '';
  modalCallback: (() => void) | null = null;
  meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  nuevaCuota: Cuota = {
    socio_id: 0,
    mes: new Date().getMonth() + 1,
    anio: new Date().getFullYear(),
    monto: null as any,
    fecha_pago: new Date().toISOString().split('T')[0],
    estado: 'pagado'
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private gimnasioService: GimnasioService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.nuevaCuota.socio_id = id;
    const socios = await this.gimnasioService.getSocios();
    this.socio = socios.find(s => s.id === id) || null;
    await this.cargarCuotas(id);
  }

  async cargarCuotas(id: number) {
    const resultado = await this.gimnasioService.getCuotasBySocio(id);
    this.cuotas = resultado;
    this.cdr.detectChanges();
  }

  async agregarCuota() {
    if (!this.nuevaCuota.monto || this.nuevaCuota.monto <= 0) return;

    for (const cuota of this.cuotas) {
      await this.gimnasioService.deleteCuota(cuota.id!);
    }

    await this.gimnasioService.addCuota(this.nuevaCuota);
    
    this.nuevaCuota = {
      socio_id: this.nuevaCuota.socio_id,
      mes: new Date().getMonth() + 1,
      anio: new Date().getFullYear(),
      monto: null as any,
      fecha_pago: new Date().toISOString().split('T')[0],
      estado: 'pagado'
    };
    await this.cargarCuotas(this.nuevaCuota.socio_id);
  }

  getPeriodo(fechaPago: string): string {
    const inicio = new Date(fechaPago + 'T00:00:00');
    const fin = new Date(inicio);
    fin.setMonth(fin.getMonth() + 1);

    const formatear = (d: Date) =>
      `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

    return `${formatear(inicio)} al ${formatear(fin)}`;
  }

  getNombreMes(mes: number): string {
    return this.meses[mes - 1];
  }

  mostrarModal(mensaje: string, callback: () => void) {
    this.modalMensaje = mensaje;
    this.modalCallback = callback;
    this.modalVisible = true;
    this.cdr.detectChanges();
  }

  confirmarModal() {
    this.modalVisible = false;
    if (this.modalCallback) this.modalCallback();
    this.modalCallback = null;
  }

  cancelarModal() {
    this.modalVisible = false;
    this.modalCallback = null;
  }

  eliminarCuota(id: number) {
    this.mostrarModal('¿Estás seguro que querés eliminar esta cuota?', async () => {
      await this.gimnasioService.deleteCuota(id);
      await this.cargarCuotas(this.nuevaCuota.socio_id);
    });
  }

  volver() {
    this.router.navigate(['/socios']);
  }
}