import React, { useState, useEffect } from 'react';
import { twa } from '@/utils/telegram';
import TabBar, { TabType } from '@/components/TabBar';
import TodayPage from '@/pages/TodayPage';
import StatsPage from '@/pages/StatsPage';
import SettingsPage from '@/pages/SettingsPage';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('today');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Initialize Telegram WebApp
    const initializeApp = async () => {
      try {
        // Apply Telegram theme
        if (twa.isReady) {
          const themeParams = twa.getThemeParams();
          
          // Apply theme colors to CSS variables
          if (themeParams) {
            Object.entries(themeParams).forEach(([key, value]) => {
              if (value && typeof value === 'string') {
                document.documentElement.style.setProperty(`--tg-theme-${key.replace(/_/g, '-')}`, value);
              }
            });
          }

          // Set viewport height for better mobile experience
          const setViewportHeight = () => {
            const vh = twa.getViewportHeight() * 0.01;
            document.documentElement.style.setProperty('--vh', `${vh}px`);
          };

          setViewportHeight();
          window.addEventListener('resize', setViewportHeight);

          // Setup back button behavior
          twa.hideBackButton();

          console.log('Telegram WebApp initialized successfully');
        }

        setIsReady(true);
      } catch (error) {
        console.error('Failed to initialize Telegram WebApp:', error);
        setIsReady(true); // Still show the app even if Telegram features fail
      }
    };

    initializeApp();
  }, []);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    
    // Update back button visibility based on tab
    if (tab === 'today') {
      twa.hideBackButton();
    } else {
      twa.showBackButton();
    }
  };

  // Handle hardware back button
  useEffect(() => {
    const handleBackButton = () => {
      if (activeTab !== 'today') {
        setActiveTab('today');
        twa.hideBackButton();
      }
    };

    // Listen for back button clicks
    twa.webApp.BackButton.onClick(handleBackButton);

    return () => {
      // Cleanup - unfortunately grammY doesn't provide an off method
      // so we'll just hide the button on cleanup
      twa.hideBackButton();
    };
  }, [activeTab]);

  if (!isReady) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[var(--tg-theme-bg-color)]">
        <div className="text-center">
          <div className="text-6xl mb-4">🎯</div>
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-[var(--tg-theme-button-color)] border-t-transparent mx-auto mb-4"></div>
          <p className="text-[var(--tg-theme-hint-color)]">Запуск приложения...</p>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'today':
        return <TodayPage />;
      case 'stats':
        return <StatsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <TodayPage />;
    }
  };

  return (
    <div 
      className="min-h-screen bg-[var(--tg-theme-bg-color)] text-[var(--tg-theme-text-color)]"
      style={{ minHeight: 'calc(var(--vh, 1vh) * 100)' }}
    >
      {/* Main content */}
      <main className="relative">
        {renderContent()}
      </main>

      {/* Tab bar */}
      <TabBar activeTab={activeTab} onTabChange={handleTabChange} />

      {/* Global styles for better mobile experience */}
      {/* @ts-ignore */}
      <style>{`
        body {
          overscroll-behavior: none;
          -webkit-overflow-scrolling: touch;
        }
        
        .safe-bottom {
          padding-bottom: env(safe-area-inset-bottom);
        }
        
        /* Disable text selection on UI elements */
        button, .no-select {
          -webkit-user-select: none;
          -moz-user-select: none;
          -ms-user-select: none;
          user-select: none;
        }
        
        /* Smooth scrolling */
        * {
          scroll-behavior: smooth;
        }
        
        /* Custom scrollbar for webkit browsers */
        ::-webkit-scrollbar {
          width: 4px;
        }
        
        ::-webkit-scrollbar-track {
          background: var(--tg-theme-secondary-bg-color);
        }
        
        ::-webkit-scrollbar-thumb {
          background: var(--tg-theme-hint-color);
          border-radius: 2px;
        }
        
        ::-webkit-scrollbar-thumb:hover {
          background: var(--tg-theme-text-color);
        }
        
        /* Prevent zoom on inputs (iOS) */
        input[type="text"],
        input[type="time"],
        input[type="email"],
        input[type="number"],
        textarea {
          font-size: 16px;
        }
        
        /* Loading animations */
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        
        /* Focus styles for accessibility */
        *:focus-visible {
          outline: 2px solid var(--tg-theme-button-color);
          outline-offset: 2px;
        }
        
        /* Hide focus outline on click, show on keyboard navigation */
        .js-focus-visible *:focus:not(.focus-visible) {
          outline: none;
        }
      `}</style>
    </div>
  );
};

export default App;