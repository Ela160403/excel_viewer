import { Component, input, output, signal, HostListener } from '@angular/core';

@Component({
  selector: 'app-popup',
  standalone: true,
  templateUrl: './popup.html',
  styleUrl: './popup.css',
})
export class Popup {
  isVisible = input(false);
  title = input('');
  label = input('');
  placeholder = input('');
  submitText = input('');

  submitEvent = output<string>();
  closeEvent = output<void>();

  inputValue = signal('');

  submit() {
    const value = this.inputValue().trim();
    if (value) {
      this.submitEvent.emit(value);
      this.inputValue.set('');
      this.closeEvent.emit();
    }
  }

  close() {
    this.inputValue.set('');
    this.closeEvent.emit();
  }

  onOverlayClick(event: MouseEvent) {
    this.close();
  }

  @HostListener('document:keydown.escape')
  onEsc() {
    this.close();
  }

  onOverlayKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.close();
    }
  }
}
