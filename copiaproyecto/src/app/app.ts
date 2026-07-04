import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './components/navbar/navbar.component';
import { fadeAnimation } from './animations';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  animations: [fadeAnimation]
})
export class App {
  protected readonly title = signal('gimnasio-app');

  getRouteState(outlet: RouterOutlet) {
    return outlet.isActivated ? outlet.activatedRoute?.snapshot?.url[0]?.path : '';
  }
}