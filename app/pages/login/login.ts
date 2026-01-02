import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { ImageCropperComponent, ImageCroppedEvent, ImageTransform } from 'ngx-image-cropper';
import { AuthService } from '../../sevices/auth.service';

// Interface for auth API response
interface AuthResponse {
  success: boolean;
  message: string;
  user?: {
    name: string;
    email: string;
    imageUrl?: string;
  };
  token?: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ImageCropperComponent],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
})
export class Login {

  isSignup = false;
  isLoading = false;
  errorMessage = '';

  // Reactive forms for login and signup
 loginForm!:FormGroup;
 signupForm!:FormGroup;

  // Image handling variables
  selectedImage: File | null = null;
  croppedImage: string | null = null;
  showCropper = false;
  imageChangedEvent: any = '';
  showImageUpload = true;

  // Image cropper transform config
  imageTransform: ImageTransform = {};

  constructor(
    readonly fb: FormBuilder,      // Form builder service
    readonly auth: AuthService,    // Authentication service
    readonly router: Router        // Angular router
  ) {

    // Login form controls
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });

    // Signup form controls
    this.signupForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      image: [null, Validators.required],
    });
  }

  // Switch to signup view and login view
  showSignup() {
    this.isSignup = true;
    this.errorMessage = '';
    this.signupForm.reset();
    this.croppedImage = null;
    this.selectedImage = null;
    this.showImageUpload = true;
    this.showCropper = false;
  }

  showLogin() {
    this.isSignup = false;
    this.errorMessage = '';
    this.loginForm.reset();
  }

  // Handle image file selection
  onImageSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.imageChangedEvent = event;
      this.showCropper = true;
      this.croppedImage = null;
    }
  }

  // Receive cropped image from cropper
  imageCropped(event: ImageCroppedEvent) {
    if (event.base64) {
      this.croppedImage = event.base64;
    } else if (event.blob) {
      this.blobToBase64(event.blob).then(base64 => this.croppedImage = base64);
    } else if (event.objectUrl) {
      this.urlToBase64(event.objectUrl).then(base64 => this.croppedImage = base64);
    }
  }

  // Convert Blob to base64
  private blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  // Convert image URL to base64
  private urlToBase64(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        canvas.getContext('2d')?.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg'));
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  // Convert base64 string to File object
base64ToFile(data: string, filename: string): File | null {
  try {
    const parts = data.split(',');
    if (parts.length !== 2) return null;

    // Use RegExp.exec() instead of String.match()
    const regex = /:(.*?);/;
    const execResult = regex.exec(parts[0]);
    const mime = execResult?.[1];
    if (!mime) return null;

    const bytes = atob(parts[1]);
    const arr = new Uint8Array(bytes.length);

    // Use codePointAt() instead of charCodeAt()
    for (let i = 0; i < bytes.length; i++) {
      arr[i] = bytes.codePointAt(i) ?? 0;
    }

    return new File([arr], filename, { type: mime });
  } catch {
    return null;
  }
}


  // Cancel image cropping
  cancelCrop() {
    this.showCropper = false;
    this.croppedImage = null;
    this.selectedImage = null;
    this.showImageUpload = true;
    this.signupForm.patchValue({ image: null });
  }

  // Confirm cropped image
  doneCrop() {
    if (!this.croppedImage) {
      this.errorMessage = 'Please crop your image first.';
      return;
    }

    this.selectedImage = this.base64ToFile(this.croppedImage, `profile-${Date.now()}.png`);
    this.showCropper = false;

    if (this.selectedImage) {
      this.signupForm.patchValue({ image: this.selectedImage });
      this.showImageUpload = false;
    } else {
      this.errorMessage = 'Failed to process image.';
    }
  }

  // Remove selected image
  removeImage() {
    this.croppedImage = null;
    this.selectedImage = null;
    this.showImageUpload = true;
    this.signupForm.patchValue({ image: null });
  }

  // Login submission
  async login() {
    if (this.loginForm.invalid) {
      this.markFormGroupTouched(this.loginForm);
      return;
    }

    this.isLoading = true;
    const { email, password } = this.loginForm.value;

    try {
      const result = await this.auth.login(email, password) as AuthResponse;
      if(result.success){this.router.navigate(['/'])}else{this.errorMessage = result.message};
    } catch {
      this.errorMessage = 'An error occurred.';
    } finally {
      this.isLoading = false;
    }
  }

  // Signup submission
  async signup() {
    if (this.signupForm.invalid) {
      this.markFormGroupTouched(this.signupForm);
      return;
    }

    this.isLoading = true;

    try {
      const result = await this.auth.signup({
        ...this.signupForm.value,
        imageFile: this.selectedImage
      }) as AuthResponse;

      if(result.success){this.router.navigate(['/'])}else{this.errorMessage = result.message};
    } catch {
      this.errorMessage = 'An error occurred.';
    } finally {
      this.isLoading = false;
    }
  }

  // Mark all form controls as touched
  private markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) this.markFormGroupTouched(control);
    });
  }

  // Getters for template access
  get loginEmail() { return this.loginForm.get('email'); }
  get loginPassword() { return this.loginForm.get('password'); }
  get signupName() { return this.signupForm.get('name'); }
  get signupEmail() { return this.signupForm.get('email'); }
  get signupPassword() { return this.signupForm.get('password'); }
}
