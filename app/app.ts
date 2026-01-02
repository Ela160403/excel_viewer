import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './sevices/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet></router-outlet>`
})
export class App {
  constructor(auth: AuthService) {
    auth.restoreSession();
  }
}
