import { Component, output, signal, input, OnInit } from '@angular/core';

@Component({
  selector: 'app-search',
  standalone: true,
  templateUrl:'./search.html',
  styles: [`
    .input-group {
      max-width: 400px;
    }
    input:focus {
      border-color: #0d6efd;
      box-shadow: 0 0 0 0.25rem rgba(13, 110, 253, 0.25);
    }
  `]
})
export class Search implements OnInit {
  // Optional: receive initial value from parent if needed
  initialValue = input('');
  
  query = signal(this.initialValue() || '');
  searchRequested = output<string>();

  ngOnInit() {
    console.log('Search Component - Initialized with query:', this.query());
  }

  onInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    
    this.query.set(value);
    this.searchRequested.emit(value);
  }

  clear() {
    this.query.set('');
    this.searchRequested.emit('');
  }
}