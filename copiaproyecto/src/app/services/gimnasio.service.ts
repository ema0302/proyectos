import { Injectable } from '@angular/core';
import { Socio, Cuota } from '../../electron.d';

@Injectable({
  providedIn: 'root'
})
export class GimnasioService {

  // Socios
  getSocios(): Promise<Socio[]> {
    return window.electronAPI.getSocios();
  }

  addSocio(socio: Socio): Promise<number> {
    return window.electronAPI.addSocio(socio);
  }

  updateSocio(socio: Socio): Promise<void> {
    return window.electronAPI.updateSocio(socio);
  }

  setSocioActivo(id: number, activo: number): Promise<void> {
    return window.electronAPI.setSocioActivo(id, activo);
  }

  getSociosInactivos(): Promise<Socio[]> {
    return window.electronAPI.getSociosInactivos();
  }

  deleteSocio(id: number): Promise<void> {
    return window.electronAPI.deleteSocio(id);
  }

  // Cuotas
  getCuotasBySocio(socioId: number): Promise<Cuota[]> {
    return window.electronAPI.getCuotasBySocio(socioId);
  }

  addCuota(cuota: Cuota): Promise<number> {
    return window.electronAPI.addCuota(cuota);
  }

  deleteCuota(id: number): Promise<void> {
    return window.electronAPI.deleteCuota(id);
  }

  getAllCuotas(): Promise<Cuota[]> {
    return window.electronAPI.getAllCuotas();
  }
}