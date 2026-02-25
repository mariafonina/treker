import { createHmac } from 'crypto';

export interface TelegramWebAppInitData {
  user?: {
    id: number;
    first_name: string;
    last_name?: string;
    username?: string;
    language_code?: string;
    is_premium?: boolean;
  };
  auth_date: number;
  hash: string;
  [key: string]: any;
}

export function validateTelegramWebAppData(initData: string, botToken: string): TelegramWebAppInitData | null {
  try {
    const urlParams = new URLSearchParams(initData);
    const hash = urlParams.get('hash');
    
    if (!hash) {
      return null;
    }

    urlParams.delete('hash');
    
    const dataCheckString = Array.from(urlParams.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');

    const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest();
    const calculatedHash = createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

    if (calculatedHash !== hash) {
      return null;
    }

    // Check if data is not too old (5 minutes)
    const authDate = parseInt(urlParams.get('auth_date') || '0');
    const now = Math.floor(Date.now() / 1000);
    if (now - authDate > 300) {
      return null;
    }

    const result: TelegramWebAppInitData = {
      auth_date: authDate,
      hash
    };

    // Parse user data if present
    const userData = urlParams.get('user');
    if (userData) {
      result.user = JSON.parse(userData);
    }

    // Add other fields
    for (const [key, value] of urlParams.entries()) {
      if (key !== 'user' && key !== 'auth_date') {
        result[key] = value;
      }
    }

    return result;
  } catch (error) {
    console.error('Failed to validate Telegram WebApp data:', error);
    return null;
  }
}

export function extractUserFromInitData(initData: TelegramWebAppInitData) {
  return initData.user || null;
}