import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GimnasioService } from '../../services/gimnasio.service';
import { FormsModule } from '@angular/forms';

interface ResultadoAcceso {
  nombre: string;
  activo: boolean;
}

@Component({
  selector: 'app-acceso',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './acceso.component.html',
  styleUrl: './acceso.component.css'
})
export class AccesoComponent implements AfterViewInit {
  @ViewChild('dniInput') dniInput!: ElementRef;
  dni: string = '';
  resultado: ResultadoAcceso | null | undefined = undefined;
  noEncontrado: boolean = false;

  constructor(
    private gimnasioService: GimnasioService,
    private cdr: ChangeDetectorRef
  ) {}

  ngAfterViewInit() {
    this.dniInput.nativeElement.focus();
  }

  async verificar(event: KeyboardEvent) {
    if (event.key !== 'Enter') return;
    if (!this.dni.trim()) return;

    const resultado = await window.electronAPI.verificarDNI(this.dni.trim());
    this.resultado = resultado;
    this.noEncontrado = resultado === null;
    this.dni = '';
    this.cdr.detectChanges();
    this.dniInput.nativeElement.focus();
  }

  enfocar() {
    this.dniInput.nativeElement.focus();
  }
}