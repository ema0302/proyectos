import { Component, OnInit, ChangeDetectorRef, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GimnasioService } from '../../services/gimnasio.service';
import { Chart, ArcElement, Tooltip, Legend, DoughnutController } from 'chart.js';

Chart.register(ArcElement, Tooltip, Legend, DoughnutController);

@Component({
  selector: 'app-balance',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './balance.component.html',
  styleUrl: './balance.component.css'
})
export class BalanceComponent implements OnInit {
  @ViewChild('grafico') graficoRef!: ElementRef;
  chart: Chart | null = null;

  ingresosMesActual: number = 0;
  ingresosMesAnterior: number = 0;
  meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  mesActualNombre: string = '';
  mesAnteriorNombre: string = '';
  cargando: boolean = true;

  constructor(
    private gimnasioService: GimnasioService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.cargarBalance();
  }

  async cargarBalance() {
    const todasLasCuotas = await this.gimnasioService.getAllCuotas();
    const ahora = new Date();
    const mesActual = ahora.getMonth() + 1;
    const anioActual = ahora.getFullYear();
    const mesAnterior = mesActual === 1 ? 12 : mesActual - 1;
    const anioAnterior = mesActual === 1 ? anioActual - 1 : anioActual;
    

    this.mesActualNombre = `${this.meses[mesActual - 1]} ${anioActual}`;
    this.mesAnteriorNombre = `${this.meses[mesAnterior - 1]} ${anioAnterior}`;

    this.ingresosMesActual = todasLasCuotas
      .filter(c => {
        const fecha = new Date(c.fecha_pago + 'T00:00:00');
        return fecha.getMonth() + 1 === mesActual && fecha.getFullYear() === anioActual;
      })
      .reduce((total, c) => total + c.monto, 0);

    this.ingresosMesAnterior = todasLasCuotas
      .filter(c => {
        const fecha = new Date(c.fecha_pago + 'T00:00:00');
        return fecha.getMonth() + 1 === mesAnterior && fecha.getFullYear() === anioAnterior;
      })
      .reduce((total, c) => total + c.monto, 0);

    this.cargando = false;
    this.cdr.detectChanges();

    setTimeout(() => this.crearGrafico(), 100);
  }

  crearGrafico() {
    if (!this.graficoRef) return;
    if (this.chart) this.chart.destroy();

    this.chart = new Chart(this.graficoRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: [this.mesActualNombre, this.mesAnteriorNombre],
        datasets: [{
          data: [this.ingresosMesActual, this.ingresosMesAnterior],
          backgroundColor: ['#f5a623', '#2a5caa'],
          borderColor: ['#1a1a1a', '#1a1a1a'],
          borderWidth: 3
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#f0f0f0',
              font: { size: 13 },
              padding: 20
            }
          },
          tooltip: {
            callbacks: {
              label: (context) => ` $${context.parsed.toLocaleString()}`
            }
          }
        }
      }
    });
  }

  get diferencia(): number {
    return this.ingresosMesActual - this.ingresosMesAnterior;
  }

  get diferenciaPositiva(): boolean {
    return this.diferencia >= 0;
  }
}