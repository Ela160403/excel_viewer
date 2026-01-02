// user.service.ts
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  getUser(): any {
    const userStr = sessionStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  }

  getUserImage(): string {
    // Try localStorage first for base64 image
    const base64Image = localStorage.getItem('userImage');
    if (base64Image) {
      return base64Image;
    }
    
    // Try sessionStorage for image URL
    const imageUrl = sessionStorage.getItem('userImageUrl');
    if (imageUrl) {
      return imageUrl;
    }
    
    // Fallback to default image
    return 'assets/images/default-avatar.png';
  }

  setUser(user: any): void {
    sessionStorage.setItem('user', JSON.stringify(user));
  }

  setUserImage(image: string): void {
    // Check if it's base64 or URL
    if (image.startsWith('data:image')) {
      // It's base64 - store in localStorage
      try {
        localStorage.setItem('userImage', image);
      } catch (e) {
        console.error('Image too large for localStorage:', e);
        // Store in sessionStorage as URL if backend provides one
      }
    } else {
      // It's a URL - store in sessionStorage
      sessionStorage.setItem('userImageUrl', image);
    }
  }

  clearUser(): void {
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('userImageUrl');
    localStorage.removeItem('userImage');
  }
}
