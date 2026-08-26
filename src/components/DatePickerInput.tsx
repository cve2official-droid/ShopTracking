import React, { useState, useRef, useEffect } from 'react';
import { Calendar as CalendarIcon, X, ChevronLeft, ChevronRight, Check } from 'lucide-react';

interface DatePickerInputProps {
  value: string;
  onChange: (val: string) => void;
  label?: string;
  className?: string;
}

export const DatePickerInput: React.FC<DatePickerInputProps> = ({
  value,
  onChange,
  label = 'วัน Grand Opening',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Helper to parse date string (DD/MM/YYYY or YYYY-MM-DD) into Date object
  const parseDate = (str: string): Date => {
    if (!str || str.includes('SOON') || str.includes('-')) {
      const parts = str.split('/');
      if (parts.length === 3) {
        const d = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const y = parseInt(parts[2], 10);
        if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
          return new Date(y, m, d);
        }
      }
      return new Date();
    }
    const parts = str.split('/');
    if (parts.length === 3) {
      const d = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const y = parseInt(parts[2], 10);
      if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
        return new Date(y, m, d);
      }
    }
    const isoDate = new Date(str);
    return isNaN(isoDate.getTime()) ? new Date() : isoDate;
  };

  const initialDate = parseDate(value);
  const [viewDate, setViewDate] = useState<Date>(initialDate);

  useEffect(() => {
    setViewDate(parseDate(value));
  }, [value]);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatDateString = (d: number, m: number, y: number) => {
    const dayStr = d < 10 ? `0${d}` : `${d}`;
    const monthStr = m + 1 < 10 ? `0${m + 1}` : `${m + 1}`;
    return `${dayStr}/${monthStr}/${y}`;
  };

  const handleSelectDay = (d: number) => {
    const newStr = formatDateString(d, viewDate.getMonth(), viewDate.getFullYear());
    onChange(newStr);
    setIsOpen(false);
  };

  // Convert HTML date input YYYY-MM-DD
  const handleNativeDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value; // YYYY-MM-DD
    if (!raw) return;
    const parts = raw.split('-');
    if (parts.length === 3) {
      const y = parts[0];
      const m = parts[1];
      const d = parts[2];
      onChange(`${d}/${m}/${y}`);
    }
  };

  // Month navigation
  const prevMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };
  const nextMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  };

  // Calendar rendering math
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNamesTh = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];

  const thaiYear = year > 2500 ? year : year + 543;

  // Selected day indicator
  const selectedObj = parseDate(value);
  const isCurrentMonthSelected =
    selectedObj.getMonth() === month && selectedObj.getFullYear() === year;
  const selectedDayNum = selectedObj.getDate();

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {label && <label className="block text-slate-300 font-semibold mb-1 text-xs">{label}</label>}

      <div className="relative flex items-center">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onClick={() => setIsOpen(true)}
          placeholder="01/08/2026 หรือ SOON"
          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3 pr-10 py-1.5 text-xs text-slate-800 font-semibold focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none"
        />

        <div className="absolute right-1.5 flex items-center">
          {/* Single Unified Calendar Picker Trigger Button */}
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className={`p-1.5 rounded-lg border transition flex items-center justify-center ${
              isOpen
                ? 'bg-blue-900 text-amber-300 border-blue-950 shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200 hover:text-blue-900'
            }`}
            title="เปิดปฏิทินเลือกวันที่"
          >
            <CalendarIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Pickup Calendar Dropdown Popover */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-1.5 z-50 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-3.5 text-slate-800 animate-fade-in text-xs">
          {/* Header Month / Year Navigation */}
          <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-900 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="text-center font-black text-slate-900">
              <span>{monthNamesTh[month]}</span> <span className="text-blue-900 font-mono ml-1">{thaiYear}</span>
            </div>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-900 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Presets */}
          <div className="flex items-center gap-1.5 mb-2.5 overflow-x-auto pb-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                onChange(formatDateString(now.getDate(), now.getMonth(), now.getFullYear()));
                setIsOpen(false);
              }}
              className="px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg font-bold whitespace-nowrap border border-emerald-200 transition"
            >
              วันนี้
            </button>
            <button
              type="button"
              onClick={() => {
                const aug2026 = new Date(2026, 7, 1);
                onChange(formatDateString(1, 7, 2026));
                setViewDate(aug2026);
                setIsOpen(false);
              }}
              className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-bold whitespace-nowrap border border-blue-200 transition"
            >
              01/08/2026
            </button>
            <button
              type="button"
              onClick={() => {
                onChange('---- SOON ----');
                setIsOpen(false);
              }}
              className="px-2 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg font-bold whitespace-nowrap border border-amber-200 transition"
            >
              SOON
            </button>
          </div>

          {/* Day Names Header */}
          <div className="grid grid-cols-7 text-center font-bold text-[10px] text-slate-400 mb-1">
            <span className="text-rose-500">อา</span>
            <span>จ</span>
            <span>อ</span>
            <span>พ</span>
            <span>พฤ</span>
            <span>ศ</span>
            <span className="text-blue-500">ส</span>
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center font-medium">
            {/* Empty slots before first day */}
            {Array.from({ length: firstDay }).map((_, i) => (
              <span key={`empty-${i}`} className="h-7" />
            ))}

            {/* Days in month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const isSelected = isCurrentMonthSelected && dayNum === selectedDayNum;

              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => handleSelectDay(dayNum)}
                  className={`h-7 rounded-lg text-xs font-bold transition flex items-center justify-center ${
                    isSelected
                      ? 'bg-blue-900 text-amber-300 font-black shadow-xs ring-2 ring-amber-400/40'
                      : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>

          {/* Close Button */}
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400">
            <span>เลือกวันเปิดบริการ</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-slate-600 hover:text-slate-900 font-bold px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 transition"
            >
              ปิด
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
