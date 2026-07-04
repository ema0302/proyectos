import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private lightMode = false;
  sociosConProblemas = signal<number>(0);

  toggle() {
    this.lightMode = !this.lightMode;
    if (this.lightMode) {
      document.body.classList.add('light-mode');
    } else {
      document.body.classList.remove('light-mode');
    }
  }

  isLightMode(): boolean {
    return this.lightMode;
  }
}