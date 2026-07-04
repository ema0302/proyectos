export interface Socio {
  id?: number;
  nombre: string;
  dni: string;
  telefono: string;
  fecha_alta: string;
}

export interface Cuota {
  id?: number;
  socio_id: number;
  mes: number;
  anio: number;
  monto: number;
  fecha_pago: string;
  estado: string;
}

declare global {
  interface Window {
    electronAPI: {
      getSocios: () => Promise<Socio[]>;
      addSocio: (socio: Socio) => Promise<number>;
      updateSocio: (socio: Socio) => Promise<void>;
      deleteSocio: (id: number) => Promise<void>;
      getCuotasBySocio: (socioId: number) => Promise<Cuota[]>;
      addCuota: (cuota: Cuota) => Promise<number>;
      deleteCuota: (id: number) => Promise<void>;
      getAllCuotas: () => Promise<Cuota[]>;
      setSocioActivo: (id: number, activo: number) => Promise<void>;
      getSociosInactivos: () => Promise<Socio[]>;
      openExternal: (url: string) => Promise<void>;
      verificarDNI: (dni: string) => Promise<{ nombre: string; activo: boolean } | null>;
    };
  }
}