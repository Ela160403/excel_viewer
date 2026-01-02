import { Component, output, ElementRef, viewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../toast/toast.service';
import { ToastComponent } from '../../toast/toast';

@Component({
  selector: 'app-dragdrop',
  standalone: true,
  imports: [CommonModule, ToastComponent],
  templateUrl: './dragdrop.html',
  styleUrl: './dragdrop.css',
})
export class Dragdrop {
  /* ---------- DEPENDENCY INJECTION ---------- */
  readonly toastService = inject(ToastService);

  /* ---------- COMPONENT OUTPUT ---------- */
  fileDropped = output<File>();
//to push the file to the parent

  /* ---------- COMPONENT STATE ---------- */
  isDragging = false;

  /* ---------- VIEW CHILDREN ---------- */
  fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');

  /* ---------- DRAG AND DROP EVENT HANDLERS ---------- */

  /** Handle drag over event to update UI state */
  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  /** Handle drag leave event to update UI state */
  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  /** Handle drop event to process dropped file */
  
  /* ---------- FILE INPUT HANDLERS ---------- */
  
  /** Handle file selection from (input button) element */
  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      this.validateAndEmitFile(file);
    }
  }
  
  /** Programmatically trigger the hidden file input click */
  triggerFileInput() {
    this.fileInput()?.nativeElement.click();
  }
  
  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      this.validateAndEmitFile(file);
    }
  }
  /* ---------- PRIVATE VALIDATION METHODS ---------- */
  
  /** Validate file type and emit if valid */
  private validateAndEmitFile(file: File) {
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    
    // Validate file type
    if (allowedTypes.includes(file.type)) {
      // Emit valid file to parent component
      this.fileDropped.emit(file);
      // Show success notification
      this.toastService.show('File uploaded successfully!', 'success', 3000);
    } else {
      // Show error notification for invalid file type
      this.toastService.show('Please upload a valid Excel file (.xlsx or .xls)', 'error', 4000);
    }
  }
}
