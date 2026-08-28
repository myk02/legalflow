/**
 * PWA Helper Functions
 * Provides utilities for Progressive Web App features
 */

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

class PWAManager {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private isInstalled = false;
  private updateIntervalId: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.init();
  }

  /**
   * Cleanup resources — call on unmount
   */
  cleanup() {
    if (this.updateIntervalId !== null) {
      clearInterval(this.updateIntervalId);
      this.updateIntervalId = null;
    }
  }

  private init() {
    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      this.isInstalled = true;
    }

    // Listen for beforeinstallprompt event
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
    });

    // Listen for app installed event
    window.addEventListener('appinstalled', () => {
      this.isInstalled = true;
    });

    // Check for service worker updates
    this.checkForUpdates();
  }

  /**
   * Check if the app can be installed
   */
  canInstall(): boolean {
    return this.deferredPrompt !== null && !this.isInstalled;
  }

  /**
   * Check if the app is already installed
   */
  isAppInstalled(): boolean {
    return this.isInstalled;
  }

  /**
   * Prompt user to install the app
   */
  async promptInstall(): Promise<boolean> {
    if (!this.deferredPrompt) {
      return false;
    }

    try {
      await this.deferredPrompt.prompt();
      const { outcome } = await this.deferredPrompt.userChoice;
      
      this.deferredPrompt = null;
      
      return outcome === 'accepted';
    } catch (error) {
      console.error('Error prompting install:', error);
      return false;
    }
  }

  /**
   * Check for service worker updates
   */
  private async checkForUpdates() {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          // Check for updates every 30 minutes
          this.updateIntervalId = setInterval(() => {
            registration.update();
          }, 30 * 60 * 1000);

          // Listen for updates
          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  this.notifyUpdate();
                }
              });
            }
          });
        }
      } catch (error) {
        console.error('Error checking for updates:', error);
      }
    }
  }

  /**
   * Notify user of available update
   */
  private notifyUpdate() {
    // Emit custom event that UI can listen to
    window.dispatchEvent(new CustomEvent('pwa-update-available'));
  }

  /**
   * Reload to activate new service worker
   */
  async activateUpdate() {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration?.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        window.location.reload();
      }
    }
  }

  /**
   * Check if the app is online
   */
  isOnline(): boolean {
    return navigator.onLine;
  }

  /**
   * Get offline status
   */
  async getOfflineStatus(): Promise<{
    isOffline: boolean;
    pendingSync: number;
  }> {
    const isOffline = !navigator.onLine;

    let pendingSync = 0;

    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration && 'sync' in registration) {
        // Could track pending syncs here
      }
    }

    return { isOffline, pendingSync };
  }

  /**
   * Register for push notifications (if supported)
   */
  async requestNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      return 'denied';
    }

    if (Notification.permission === 'granted') {
      return 'granted';
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission;
    }

    return Notification.permission;
  }

  /**
   * Show a notification
   */
  async showNotification(title: string, options?: NotificationOptions) {
    if (Notification.permission === 'granted') {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          await registration.showNotification(title, {
            icon: '/favicon.png',
            badge: '/favicon.png',
            ...options,
          });
        }
      }
    }
  }

  /**
   * Share content using Web Share API
   */
  async share(data: ShareData): Promise<boolean> {
    if (navigator.share) {
      try {
        await navigator.share(data);
        return true;
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          console.error('Error sharing:', error);
        }
        return false;
      }
    }
    return false;
  }

  /**
   * Check if device supports Web Share API
   */
  canShare(): boolean {
    return 'share' in navigator;
  }

  /**
   * Get app info
   */
  getAppInfo() {
    return {
      isInstalled: this.isInstalled,
      canInstall: this.canInstall(),
      isOnline: this.isOnline(),
      canShare: this.canShare(),
      supportsNotifications: 'Notification' in window,
      notificationPermission: 'Notification' in window ? Notification.permission : 'denied',
    };
  }
}

// Export singleton instance
export const pwaManager = new PWAManager();

// Export utility functions
export const isPWAInstalled = () => pwaManager.isAppInstalled();
export const canInstallPWA = () => pwaManager.canInstall();
export const promptPWAInstall = () => pwaManager.promptInstall();
export const isOnline = () => pwaManager.isOnline();
export const requestNotifications = () => pwaManager.requestNotificationPermission();
export const showNotification = (title: string, options?: NotificationOptions) => 
  pwaManager.showNotification(title, options);
export const shareContent = (data: ShareData) => pwaManager.share(data);
export const getAppInfo = () => pwaManager.getAppInfo();
