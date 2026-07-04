import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GimnasioService } from '../../services/gimnasio.service';
import { Socio } from '../../../electron.d';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-socios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './socios.component.html',
  styleUrl: './socios.component.css'
})
export class SociosComponent implements OnInit {
  socios: Socio[] = [];
  nuevoSocio: Socio = { nombre: '', dni: '', telefono: '', fecha_alta: '' };
  modoEdicion: boolean = false;
  paginaActual: number = 1;
  sociosPorPagina: number = 20;
  busqueda: string = '';
  estadosSocios: Map<number, 'activo' | 'vencido'> = new Map();
  modalVisible: boolean = false;
  modalMensaje: string = '';
  modalCallback: (() => void) | null = null;

  constructor(
    private gimnasioService: GimnasioService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.cargarSocios();
  }

  async cargarSocios() {
    const resultado = await this.gimnasioService.getSocios();
    const todasLasCuotas = await this.gimnasioService.getAllCuotas();
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    for (const socio of resultado) {
      const cuotasSocio = todasLasCuotas
        .filter(c => c.socio_id === socio.id)
        .sort((a, b) => new Date(b.fecha_pago).getTime() - new Date(a.fecha_pago).getTime());

      const ultimaCuota = cuotasSocio[0] || null;
      let diasSinPagar = 0;

      if (!ultimaCuota) {
        const fechaAlta = new Date(socio.fecha_alta + 'T00:00:00');
        diasSinPagar = Math.floor((hoy.getTime() - fechaAlta.getTime()) / (1000 * 60 * 60 * 24));
      } else {
        const fechaVencimiento = new Date(ultimaCuota.fecha_pago + 'T00:00:00');
        fechaVencimiento.setMonth(fechaVencimiento.getMonth() + 1);
        diasSinPagar = Math.floor((hoy.getTime() - fechaVencimiento.getTime()) / (1000 * 60 * 60 * 24));
      }

      if (diasSinPagar > 60) {
        await this.gimnasioService.deleteSocio(socio.id!);
      }
    }

    const sociosActivos = await this.gimnasioService.getSocios();
    this.socios = sociosActivos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

    this.estadosSocios = new Map();
    for (const socio of this.socios) {
      const cuotasSocio = todasLasCuotas
        .filter(c => c.socio_id === socio.id)
        .sort((a, b) => new Date(b.fecha_pago).getTime() - new Date(a.fecha_pago).getTime());

      const ultimaCuota = cuotasSocio[0] || null;
      if (!ultimaCuota) {
        this.estadosSocios.set(socio.id!, 'vencido');
        continue;
      }

      const fechaVencimiento = new Date(ultimaCuota.fecha_pago + 'T00:00:00');
      fechaVencimiento.setMonth(fechaVencimiento.getMonth() + 1);
      this.estadosSocios.set(socio.id!, fechaVencimiento >= hoy ? 'activo' : 'vencido');
    }

    this.cdr.detectChanges();
  }

  get sociosFiltrados(): Socio[] {
    if (!this.busqueda.trim()) return this.socios;
    return this.socios.filter(s =>
      s.nombre.toLowerCase().includes(this.busqueda.toLowerCase()) ||
      s.dni.includes(this.busqueda)
    );
  }

  get sociosPaginados(): Socio[] {
    const inicio = (this.paginaActual - 1) * this.sociosPorPagina;
    return this.sociosFiltrados.slice(inicio, inicio + this.sociosPorPagina);
  }

  get totalPaginas(): number {
    return Math.ceil(this.sociosFiltrados.length / this.sociosPorPagina);
  }

  onBusqueda() {
    this.paginaActual = 1;
  }

  getEstadoSocio(id: number): 'activo' | 'vencido' {
    return this.estadosSocios.get(id) || 'vencido';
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

  async agregarSocio() {
    if (!this.nuevoSocio.nombre.trim() || !this.nuevoSocio.dni.trim() || !this.nuevoSocio.telefono.trim()) {
      return;
    }
    const duplicado = this.socios.find(s => s.dni === this.nuevoSocio.dni.trim());
    if (duplicado) {
      this.mostrarModal(`Ya existe un socio con el DNI ${this.nuevoSocio.dni} (${duplicado.nombre}).`, () => {});
      return;
    }
    this.nuevoSocio.fecha_alta = new Date().toISOString().split('T')[0];
    await this.gimnasioService.addSocio(this.nuevoSocio);
    this.nuevoSocio = { nombre: '', dni: '', telefono: '', fecha_alta: '' };
    await this.cargarSocios();
    this.cdr.detectChanges();
  }
  
  editarSocio(socio: Socio) {
    this.nuevoSocio = { ...socio };
    this.modoEdicion = true;
  }

  async guardarEdicion() {
    if (!this.nuevoSocio.nombre.trim() || !this.nuevoSocio.dni.trim() || !this.nuevoSocio.telefono.trim()) {
      return;
    }
    await this.gimnasioService.updateSocio(this.nuevoSocio);
    this.nuevoSocio = { nombre: '', dni: '', telefono: '', fecha_alta: '' };
    this.modoEdicion = false;
    await this.cargarSocios();
  }

  eliminarSocio(id: number) {
    this.mostrarModal('¿Estás seguro que querés eliminar este socio?', async () => {
      await this.gimnasioService.deleteSocio(id);
      await this.cargarSocios();
    });
  }

  verCuotas(id: number) {
    this.router.navigate(['/cuotas', id]);
  }

  paginaAnterior() {
    if (this.paginaActual > 1) this.paginaActual--;
  }

  paginaSiguiente() {
    if (this.paginaActual < this.totalPaginas) this.paginaActual++;
  }

  soloNumeros(event: KeyboardEvent) {
    const charCode = event.key;
    if (!/^[0-9]$/.test(charCode) && !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight'].includes(charCode)) {
      event.preventDefault();
    }
  }

  soloLetras(event: KeyboardEvent) {
    const charCode = event.key;
    if (!/^[a-zA-ZÁÉÍÓÚáéíóúÑñ\s]$/.test(charCode) && !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight'].includes(charCode)) {
      event.preventDefault();
    }
  }

  limpiarPegado(event: ClipboardEvent, campo: 'nombre' | 'dni' | 'telefono') {
    event.preventDefault();
    const texto = event.clipboardData?.getData('text') || '';
    let textoLimpio = '';
    if (campo === 'nombre') {
      textoLimpio = texto.replace(/[^a-zA-ZÁÉÍÓÚáéíóúÑñ\s]/g, '');
    } else {
      textoLimpio = texto.replace(/[^0-9]/g, '');
    }
    this.nuevoSocio[campo] = textoLimpio;
  }

  exportarExcel() {
  const datos = this.socios.map(s => ({
    'Nombre': s.nombre,
    'DNI': s.dni,
    'Teléfono': s.telefono,
    'Fecha de alta': s.fecha_alta,
    'Estado': this.getEstadoSocio(s.id!) === 'activo' ? 'Activo' : 'Vencido'
  }));

  const ws = XLSX.utils.json_to_sheet(datos);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Socios');
  XLSX.writeFile(wb, 'socios.xlsx');
}

importarExcel(event: Event) {
  const input = event.target as HTMLInputElement;
  if (!input.files?.length) return;

  const file = input.files[0];
  const reader = new FileReader();

  reader.onload = async (e) => {
    const data = new Uint8Array(e.target?.result as ArrayBuffer);
    const workbook = XLSX.read(data, { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const filas: any[] = XLSX.utils.sheet_to_json(sheet);

    for (const fila of filas) {
      const nombre = fila['Nombre'] || fila['nombre'] || '';
      const dni = String(fila['DNI'] || fila['dni'] || '');
      const telefono = String(fila['Teléfono'] || fila['Telefono'] || fila['telefono'] || '').split('.')[0];

      if (!nombre || !dni) continue;

      const duplicado = this.socios.find(s => s.dni === dni);
      if (duplicado) continue;

      await this.gimnasioService.addSocio({
        nombre,
        dni,
        telefono,
        fecha_alta: new Date().toISOString().split('T')[0]
      });
    }

    await this.cargarSocios();
    input.value = '';
  };

  reader.readAsArrayBuffer(file);
}
}