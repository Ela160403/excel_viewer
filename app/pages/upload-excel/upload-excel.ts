import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { TableComponent } from './table-component/table-component';
import { CommonModule } from '@angular/common';
import { LoadSpinner } from './load-spinner/load-spinner';
import { TableService } from '../../sevices/table.service';
import { Dragdrop } from './dragdrop/dragdrop';
import { ToastService } from '../toast/toast.service';
import { AuthService } from '../../sevices/auth.service';


@Component({
  selector: 'app-upload-excel',
  standalone: true,
  styleUrl: './upload-excel.css',
  imports: [TableComponent, CommonModule, LoadSpinner, Dragdrop], // Add ToastComponent
  templateUrl: './upload-excel.html',
})
export class UploadExcelComponent implements OnInit {
  /* ---------- SERVICE INJECTIONS ---------- */
  readonly tableService = inject(TableService);
  readonly authService = inject(AuthService);
  readonly toastService = inject(ToastService); // Inject ToastService

  /* ---------- COMPONENT STATE SIGNALS ---------- */
  loading = signal(false);
  fileData = signal<any[]>([]);
  fileName = signal<string | null>(null);
  userImage = signal<string | null>(null);
  showLoginToast = signal(true); // Control for login toast

  /* ---------- USER INFORMATION ---------- */
  currentUser = this.authService.getCurrentUser();
  
  /* ---------- COMPUTED USER PROPERTIES ---------- */
  username = computed(() => this.currentUser?.name || '');
  email = computed(() => this.currentUser?.email || '');

  /* ---------- COMPONENT INITIALIZATION ---------- */
  ngOnInit(): void {
    this.loadUserImage();
    this.showWelcomeToast();
  }

  /* ---------- FILE HANDLING METHODS ---------- */

  /** Handle file drop from drag-drop component */
  async handleFileDrop(file: File): Promise<void> {
    await this.processFile(file);
  }

  /** Handle file upload from input element */
  async onFileUpload(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const file = input.files[0];

    // Validate file type
    if (!this.isValidExcelFile(file)) {
      this.toastService.show('Please upload a valid Excel file (.xlsx or .xls)', 'error', 4000);
      return;
    }

    await this.processFile(file);
  }


  /** Remove uploaded file and reset state */
  removeFile(): void {
    this.fileData.set([]);
    this.fileName.set(null);
    this.toastService.show('File removed successfully', 'info', 2000);
  }


  /** Logout user and show confirmation toast */
  logout(): void {
    // Show logout toast before clearing session
    this.toastService.show('Logged out successfully', 'info', 3000);
    
    // Clear session storage
    sessionStorage.clear();
    
    // Redirect to login page after short delay for toast to show
    setTimeout(() => {
      globalThis.location.href = '/login';
    }, 500);
  }

  /* ---------- PRIVATE HELPER METHODS ---------- */

  /** Show welcome toast when user logs in */
  private showWelcomeToast(): void {
    // Check if user is logged in and show toast only once
    if (this.currentUser && this.showLoginToast()) {
      const welcomeMessage = `Welcome , ${this.currentUser.name || 'User'}!`;
      this.toastService.show(welcomeMessage, 'success', 4000);
      this.showLoginToast.set(false); // Prevent showing again on page refresh
    }
  }

  /** Load user image from various sources */
  private loadUserImage(): void {
    // Try to get image from current user
    if (this.currentUser?.image) {
      this.userImage.set(this.currentUser.image);
      return;
    }

    // Fallback to storage
    const storedImage =
      this.authService.getUserImage() ||
      localStorage.getItem('userImage') ||
      sessionStorage.getItem('userImage') ||
      sessionStorage.getItem('userImageUrl');
    
    if (storedImage) {
      this.userImage.set(storedImage);
    }
  }

  /** Validate if file is Excel type */
  private isValidExcelFile(file: File): boolean {
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    return allowedTypes.includes(file.type);
  }

  /** Process Excel file with loading animation */
  private async processFile(file: File): Promise<void> {
    this.fileName.set(file.name);
    this.loading.set(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const data = await this.tableService.readExcelFile(file);
      this.fileData.set(data);      
    } catch (error) {
      console.error('Error reading file:', error);
      this.toastService.show('Error reading the Excel file. Please try again.', 'error', 4000);
    } finally {
      this.loading.set(false);
    }
  }
}