import React, { useState, useRef, useEffect } from 'react';
import { Calendar as CalendarIcon, X, ChevronLeft, ChevronRight, Check } from 'lucide-react';

interface DatePickerInputProps {
  value: string;
  onChange: (val: string) => void;
  label?: string;
  className?: string;
  theme?: 'light' | 'dark' | 'emerald';
}

export const DatePickerInput: React.FC<DatePickerInputProps> = ({
  value,
  onChange,
  label = 'วัน Grand Opening',
  className = '',
  theme = 'light',
}) => {
  const isDark = theme === 'dark';
  const isEmerald = theme === 'emerald';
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
      {label && (
        <label
          className={`block font-semibold mb-1 ${
            isEmerald
              ? 'text-xs text-emerald-950'
              : isDark
              ? 'text-[10px] font-bold text-slate-300'
              : 'text-[10px] font-bold text-slate-600'
          }`}
        >
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onClick={() => setIsOpen(true)}
          placeholder="วว/ดด/ปปปป หรือ SOON"
          className={`w-full pl-3 pr-10 focus:outline-none ${
            isEmerald
              ? 'h-10 rounded-xl bg-emerald-50/25 border border-emerald-200 text-sm font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100'
              : isDark
              ? 'rounded-lg py-1 text-xs font-semibold h-7.5 bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:ring-1 focus:ring-amber-400 focus:border-amber-400'
              : 'rounded-lg py-1 text-xs font-semibold h-7.5 bg-slate-50 border border-slate-200 text-slate-800 focus:ring-1 focus:ring-amber-400 focus:bg-white'
          }`}
        />

        <div className="absolute right-1.5 flex items-center">
          {/* Single Unified Calendar Picker Trigger Button */}
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className={`border flex items-center justify-center cursor-pointer ${
              isEmerald
                ? isOpen
                  ? 'p-1.5 rounded-lg bg-emerald-600 text-white border-emerald-600'
                  : 'p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                : isOpen
                ? 'p-1 rounded-md bg-amber-400 text-slate-950 border-amber-300 shadow-xs'
                : isDark
                ? 'p-1 rounded-md bg-slate-700/80 hover:bg-slate-700 text-amber-300 border-slate-600 hover:border-amber-400/50'
                : 'p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200 hover:text-blue-900'
            }`}
            title="เปิดปฏิทินเลือกวันที่"
          >
            <CalendarIcon className={isEmerald ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
          </button>
        </div>
      </div>

      {/* Pickup Calendar Dropdown Popover */}
      {isOpen && (
        <div
          className={`absolute top-full right-0 sm:left-0 sm:right-auto mt-1.5 z-50 w-72 rounded-2xl shadow-lg p-3.5 text-xs border ${
            isDark
              ? 'bg-slate-900 border-slate-700 text-slate-100'
              : isEmerald
              ? 'bg-white border-emerald-200 text-slate-800'
              : 'bg-white border-slate-200 text-slate-800'
          }`}
        >
          {/* Header Month / Year Navigation */}
          <div className={`flex items-center justify-between mb-2 border-b pb-2 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <button
              type="button"
              onClick={prevMonth}
              className={`p-1 rounded-lg cursor-pointer ${isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-emerald-50 text-slate-500 hover:text-emerald-800'}`}
              aria-label="เดือนก่อนหน้า"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className={`text-center font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
              <span>{monthNamesTh[month]}</span>{' '}
              <span className={`font-mono ml-1 ${isDark ? 'text-amber-300' : isEmerald ? 'text-emerald-700' : 'text-blue-900'}`}>{thaiYear}</span>
            </div>
            <button
              type="button"
              onClick={nextMonth}
              className={`p-1 rounded-lg cursor-pointer ${isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-emerald-50 text-slate-500 hover:text-emerald-800'}`}
              aria-label="เดือนถัดไป"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Direct Day / Month / Year Selectors */}
          <div className="grid grid-cols-3 gap-1.5 mb-2.5">
            <select
              aria-label="เลือกวัน"
              value={isCurrentMonthSelected ? selectedDayNum : Math.min(selectedDayNum, daysInMonth)}
              onChange={(e) => {
                const nextDay = parseInt(e.target.value, 10);
                onChange(formatDateString(nextDay, month, year));
              }}
              className={`h-7 rounded-lg px-1.5 text-[11px] font-bold border focus:outline-none cursor-pointer font-mono ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-100'
                  : 'bg-emerald-50/40 border-emerald-200 text-slate-800 focus:border-emerald-500'
              }`}
            >
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const d = idx + 1;
                return (
                  <option key={d} value={d}>
                    {String(d).padStart(2, '0')}
                  </option>
                );
              })}
            </select>

            <select
              aria-label="เลือกเดือน"
              value={month}
              onChange={(e) => {
                const nextMonthIdx = parseInt(e.target.value, 10);
                const maxD = new Date(year, nextMonthIdx + 1, 0).getDate();
                const safeD = Math.min(selectedDayNum, maxD);
                setViewDate(new Date(year, nextMonthIdx, 1));
                onChange(formatDateString(safeD, nextMonthIdx, year));
              }}
              className={`h-7 rounded-lg px-1 text-[10.5px] font-bold border focus:outline-none cursor-pointer ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-100'
                  : 'bg-emerald-50/40 border-emerald-200 text-slate-800 focus:border-emerald-500'
              }`}
            >
              {monthNamesTh.map((mName, idx) => (
                <option key={mName} value={idx}>
                  {mName}
                </option>
              ))}
            </select>

            <select
              aria-label="เลือกปี"
              value={year}
              onChange={(e) => {
                const nextYear = parseInt(e.target.value, 10);
                const maxD = new Date(nextYear, month + 1, 0).getDate();
                const safeD = Math.min(selectedDayNum, maxD);
                setViewDate(new Date(nextYear, month, 1));
                onChange(formatDateString(safeD, month, nextYear));
              }}
              className={`h-7 rounded-lg px-1 text-[11px] font-bold border focus:outline-none cursor-pointer font-mono ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-100'
                  : 'bg-emerald-50/40 border-emerald-200 text-slate-800 focus:border-emerald-500'
              }`}
            >
              {Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 3 + i).map((y) => (
                <option key={y} value={y}>
                  {y + 543}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Presets */}
          <div className="flex items-center gap-1.5 mb-2.5 overflow-x-auto pb-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                onChange(formatDateString(now.getDate(), now.getMonth(), now.getFullYear()));
                setViewDate(now);
                setIsOpen(false);
              }}
              className={`px-2 py-0.5 rounded-lg font-bold whitespace-nowrap border cursor-pointer ${
                isDark
                  ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
              }`}
            >
              วันนี้
            </button>
            <button
              type="button"
              onClick={() => {
                onChange('---- SOON ----');
                setIsOpen(false);
              }}
              className={`px-2 py-0.5 rounded-lg font-bold whitespace-nowrap border cursor-pointer ${
                isDark
                  ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/40'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
              }`}
            >
              SOON
            </button>
          </div>

          {/* Day Names Header */}
          <div className="grid grid-cols-7 text-center font-bold text-[10px] text-slate-400 mb-1">
            <span className="text-rose-400">อา</span>
            <span>จ</span>
            <span>อ</span>
            <span>พ</span>
            <span>พฤ</span>
            <span>ศ</span>
            <span className="text-sky-400">ส</span>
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
                  className={`h-7 rounded-lg text-xs font-bold flex items-center justify-center cursor-pointer ${
                    isSelected
                      ? isDark
                        ? 'bg-amber-400 text-slate-950 font-black ring-2 ring-amber-400/40'
                        : isEmerald
                        ? 'bg-emerald-600 text-white font-black'
                        : 'bg-blue-900 text-amber-300 font-black ring-2 ring-amber-400/40'
                      : isDark
                      ? 'hover:bg-slate-800 text-slate-200 hover:text-white'
                      : isEmerald
                      ? 'hover:bg-emerald-50 text-slate-700 hover:text-emerald-800'
                      : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>

          {/* Close Button */}
          <div className={`mt-2.5 pt-2 border-t flex justify-between items-center text-[10px] text-slate-400 ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <span>เลือกวันเปิดบริการ</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className={`font-bold px-2 py-0.5 rounded transition ${
                isDark
                  ? 'text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700'
                  : 'text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200'
              }`}
            >
              ปิด
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
