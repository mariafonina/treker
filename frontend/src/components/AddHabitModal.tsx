import React, { useState } from 'react';
import { X, Smile } from 'lucide-react';
import { twa } from '@/utils/telegram';
import clsx from 'clsx';

interface AddHabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (habitData: { title: string; emoji: string; color: string }) => Promise<void>;
}

const DEFAULT_EMOJIS = ['💧', '🏃‍♂️', '🧘‍♀️', '📚', '😴', '🥗', '💊', '🚶‍♂️', '🎯', '📝', '🎨', '🎵', '🧠', '💪', '⏰'];

const DEFAULT_COLORS = [
  '#007AFF', // Blue
  '#FF3B30', // Red
  '#FF9500', // Orange
  '#FFCC00', // Yellow
  '#34C759', // Green
  '#5856D6', // Purple
  '#AF52DE', // Magenta
  '#FF2D92', // Pink
  '#5AC8FA', // Light blue
  '#32D74B', // Light green
];

const AddHabitModal: React.FC<AddHabitModalProps> = ({ isOpen, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('✅');
  const [color, setColor] = useState('#007AFF');
  const [loading, setLoading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) {
      twa.showAlert('Введите название привычки');
      return;
    }

    setLoading(true);
    try {
      await onSave({
        title: title.trim(),
        emoji,
        color,
      });
      
      // Reset form
      setTitle('');
      setEmoji('✅');
      setColor('#007AFF');
      onClose();
    } catch (error) {
      console.error('Failed to save habit:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEmojiSelect = (selectedEmoji: string) => {
    setEmoji(selectedEmoji);
    setShowEmojiPicker(false);
    twa.selectionChanged();
  };

  const handleColorSelect = (selectedColor: string) => {
    setColor(selectedColor);
    twa.selectionChanged();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end justify-center z-50">
      <div className="bg-[var(--tg-theme-bg-color)] w-full max-w-md rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-[var(--tg-theme-text-color)]">
            Новая привычка
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[var(--tg-theme-secondary-bg-color)]"
          >
            <X className="w-6 h-6 text-[var(--tg-theme-hint-color)]" />
          </button>
        </div>

        {/* Title Input */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-[var(--tg-theme-text-color)] mb-2">
            Название привычки
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например: Пить больше воды"
            className="w-full px-4 py-3 bg-[var(--tg-theme-section-bg-color)] border border-[var(--tg-theme-secondary-bg-color)] rounded-xl text-[var(--tg-theme-text-color)] placeholder-[var(--tg-theme-hint-color)] focus:outline-none focus:ring-2 focus:ring-[var(--tg-theme-button-color)]"
            maxLength={100}
          />
        </div>

        {/* Emoji Selector */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-[var(--tg-theme-text-color)] mb-2">
            Иконка
          </label>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="flex items-center justify-center w-16 h-16 bg-[var(--tg-theme-section-bg-color)] border-2 border-[var(--tg-theme-secondary-bg-color)] rounded-xl text-2xl hover:border-[var(--tg-theme-button-color)] transition-colors"
            >
              {emoji}
            </button>
            <button
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="flex items-center gap-2 px-4 py-2 bg-[var(--tg-theme-section-bg-color)] rounded-lg text-[var(--tg-theme-text-color)] hover:bg-[var(--tg-theme-secondary-bg-color)] transition-colors"
            >
              <Smile className="w-4 h-4" />
              Выбрать
            </button>
          </div>

          {showEmojiPicker && (
            <div className="mt-4 p-4 bg-[var(--tg-theme-section-bg-color)] rounded-xl">
              <div className="grid grid-cols-8 gap-2">
                {DEFAULT_EMOJIS.map((e) => (
                  <button
                    key={e}
                    onClick={() => handleEmojiSelect(e)}
                    className={clsx(
                      'w-10 h-10 rounded-lg text-xl flex items-center justify-center transition-all',
                      emoji === e
                        ? 'bg-[var(--tg-theme-button-color)] scale-110'
                        : 'hover:bg-[var(--tg-theme-secondary-bg-color)] hover:scale-105'
                    )}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Color Selector */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-[var(--tg-theme-text-color)] mb-2">
            Цвет
          </label>
          <div className="grid grid-cols-5 gap-3">
            {DEFAULT_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => handleColorSelect(c)}
                className={clsx(
                  'w-12 h-12 rounded-full border-4 transition-all',
                  color === c
                    ? 'border-white scale-110'
                    : 'border-transparent hover:scale-105'
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 bg-[var(--tg-theme-section-bg-color)] text-[var(--tg-theme-text-color)] rounded-xl font-medium hover:bg-[var(--tg-theme-secondary-bg-color)] transition-colors"
          >
            Отмена
          </button>
          <button
            onClick={handleSave}
            disabled={loading || !title.trim()}
            className={clsx(
              'flex-1 px-4 py-3 rounded-xl font-medium transition-all',
              loading || !title.trim()
                ? 'bg-[var(--tg-theme-secondary-bg-color)] text-[var(--tg-theme-hint-color)] cursor-not-allowed'
                : 'bg-[var(--tg-theme-button-color)] text-[var(--tg-theme-button-text-color)] hover:opacity-80'
            )}
          >
            {loading ? 'Сохранение...' : 'Создать'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddHabitModal;