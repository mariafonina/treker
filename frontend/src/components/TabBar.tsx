import React from 'react';
import { Home, BarChart3, Settings } from 'lucide-react';
import { twa } from '@/utils/telegram';
import clsx from 'clsx';

export type TabType = 'today' | 'stats' | 'settings';

interface TabBarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

const TabBar: React.FC<TabBarProps> = ({ activeTab, onTabChange }) => {
  const tabs = [
    {
      id: 'today' as TabType,
      icon: Home,
      label: 'Сегодня',
    },
    {
      id: 'stats' as TabType,
      icon: BarChart3,
      label: 'Статистика',
    },
    {
      id: 'settings' as TabType,
      icon: Settings,
      label: 'Настройки',
    },
  ];

  const handleTabClick = (tabId: TabType) => {
    if (tabId !== activeTab) {
      twa.selectionChanged();
      onTabChange(tabId);
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-[var(--tg-theme-secondary-bg-color)] border-t border-[var(--tg-theme-section-bg-color)] z-30">
      <div className="safe-bottom">
        <div className="flex">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab.id)}
                className={clsx(
                  'flex-1 flex flex-col items-center justify-center py-2 px-1 transition-all duration-200',
                  isActive ? 'text-[var(--tg-theme-button-color)]' : 'text-[var(--tg-theme-hint-color)]'
                )}
              >
                <div className="relative">
                  <Icon 
                    className={clsx(
                      'w-6 h-6 mb-1 transition-all duration-200',
                      isActive && 'scale-110'
                    )} 
                  />
                  {isActive && (
                    <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-[var(--tg-theme-button-color)] rounded-full" />
                  )}
                </div>
                <span 
                  className={clsx(
                    'text-xs font-medium transition-all duration-200',
                    isActive ? 'text-[var(--tg-theme-button-color)] scale-105' : 'text-[var(--tg-theme-hint-color)]'
                  )}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TabBar;