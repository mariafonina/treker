import WebApp from '@twa-dev/sdk';

export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}

export class TelegramWebApp {
  private static instance: TelegramWebApp;
  
  public webApp: typeof WebApp;
  public isReady: boolean = false;
  
  private constructor() {
    this.webApp = WebApp;
    this.initialize();
  }
  
  static getInstance(): TelegramWebApp {
    if (!TelegramWebApp.instance) {
      TelegramWebApp.instance = new TelegramWebApp();
    }
    return TelegramWebApp.instance;
  }
  
  private initialize() {
    try {
      // Initialize Telegram WebApp
      this.webApp.ready();
      this.isReady = true;
      
      // Set header color
      this.webApp.setHeaderColor('#000000');
      
      // Enable viewport expansion
      this.webApp.expand();
      
      // Setup main button (initially hidden)
      this.webApp.MainButton.hide();
      
      // Setup back button handler
      this.webApp.BackButton.onClick(() => {
        // Handle navigation back
        window.history.back();
      });
      
      console.log('Telegram WebApp initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Telegram WebApp:', error);
      this.isReady = false;
    }
  }
  
  getInitData(): string {
    return this.webApp.initData;
  }
  
  getUser(): TelegramUser | null {
    return this.webApp.initDataUnsafe.user || null;
  }
  
  getThemeParams() {
    return this.webApp.themeParams;
  }
  
  showMainButton(text: string, onClick: () => void) {
    this.webApp.MainButton.setText(text);
    this.webApp.MainButton.show();
    this.webApp.MainButton.onClick(onClick);
  }
  
  hideMainButton() {
    this.webApp.MainButton.hide();
  }
  
  showBackButton() {
    this.webApp.BackButton.show();
  }
  
  hideBackButton() {
    this.webApp.BackButton.hide();
  }
  
  impactOccurred(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'medium') {
    if (this.webApp.HapticFeedback) {
      this.webApp.HapticFeedback.impactOccurred(style);
    }
  }
  
  notificationOccurred(type: 'error' | 'success' | 'warning') {
    if (this.webApp.HapticFeedback) {
      this.webApp.HapticFeedback.notificationOccurred(type);
    }
  }
  
  selectionChanged() {
    if (this.webApp.HapticFeedback) {
      this.webApp.HapticFeedback.selectionChanged();
    }
  }
  
  close() {
    this.webApp.close();
  }
  
  showAlert(message: string) {
    this.webApp.showAlert(message);
  }
  
  showConfirm(message: string): Promise<boolean> {
    return new Promise((resolve) => {
      this.webApp.showConfirm(message, resolve);
    });
  }
  
  showPopup(params: {
    title?: string;
    message: string;
    buttons?: Array<{
      id?: string;
      type?: 'default' | 'ok' | 'close' | 'cancel' | 'destructive';
      text?: string;
    }>;
  }): Promise<string> {
    return new Promise((resolve) => {
      this.webApp.showPopup(params as any, (id?: string) => resolve(id || ''));
    });
  }
  
  openLink(url: string, options?: { try_instant_view?: boolean }) {
    this.webApp.openLink(url, options as any);
  }
  
  openTelegramLink(url: string) {
    this.webApp.openTelegramLink(url);
  }
  
  sendData(data: string) {
    this.webApp.sendData(data);
  }
  
  isExpanded(): boolean {
    return this.webApp.isExpanded;
  }
  
  getViewportHeight(): number {
    return this.webApp.viewportHeight;
  }
  
  getViewportStableHeight(): number {
    return this.webApp.viewportStableHeight;
  }
  
  isVersionAtLeast(version: string): boolean {
    return this.webApp.isVersionAtLeast(version);
  }
  
  getPlatform(): string {
    return this.webApp.platform;
  }
  
  getVersion(): string {
    return this.webApp.version;
  }
  
  isDark(): boolean {
    return this.webApp.colorScheme === 'dark';
  }
}

// Export singleton instance
export const twa = TelegramWebApp.getInstance();

// Mock data for development
export const mockTelegramData = {
  initData: 'query_id=AAHdF6IQAAAAAN0XohDhrOrc&user=%7B%22id%22%3A279058397%2C%22first_name%22%3A%22Vladislav%22%2C%22last_name%22%3A%22Kibenko%22%2C%22username%22%3A%22vdkfrost%22%2C%22language_code%22%3A%22ru%22%7D&auth_date=1662771648&hash=c501b71e775f74ce10e377dea85a7ea24ecd640b223ea86dfe453e0eaed2e2b2',
  user: {
    id: 279058397,
    first_name: 'Test',
    last_name: 'User',
    username: 'testuser',
    language_code: 'ru'
  }
};

export const isDev = import.meta.env.DEV;

export function getInitDataForAPI(): string {
  if (isDev) {
    return mockTelegramData.initData;
  }
  return twa.getInitData();
}

export function getUserForDisplay() {
  if (isDev) {
    return mockTelegramData.user;
  }
  return twa.getUser();
}