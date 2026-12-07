import React, { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface CustomDatePickerProps {
  value: string; // YYYY-MM-DD or ''
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEK_DAYS = ['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO'];

function parseDateString(val: string): Date | null {
  if (!val) return null;
  const parts = val.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function toYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  value,
  onChange,
  placeholder = 'Sin fecha límite',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedDate = parseDateString(value);
  const today = new Date();

  const [viewYear, setViewYear] = useState<number>(
    selectedDate ? selectedDate.getFullYear() : today.getFullYear()
  );
  const [viewMonth, setViewMonth] = useState<number>(
    selectedDate ? selectedDate.getMonth() : today.getMonth()
  );

  useEffect(() => {
    const parsed = parseDateString(value);
    if (parsed) {
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth());
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Compute calendar grid (Monday-first)
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
  // getDay(): 0 is Sunday -> convert to Monday=0 .. Sunday=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const cells: {
    day: number;
    currentMonth: boolean;
    dateStr: string;
  }[] = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    const prevDate = new Date(viewYear, viewMonth - 1, d);
    cells.push({
      day: d,
      currentMonth: false,
      dateStr: toYMD(prevDate),
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const curDate = new Date(viewYear, viewMonth, d);
    cells.push({
      day: d,
      currentMonth: true,
      dateStr: toYMD(curDate),
    });
  }

  const remaining = (7 - (cells.length % 7)) % 7;
  for (let d = 1; d <= remaining; d++) {
    const nextDate = new Date(viewYear, viewMonth + 1, d);
    cells.push({
      day: d,
      currentMonth: false,
      dateStr: toYMD(nextDate),
    });
  }

  const todayStr = toYMD(today);

  const formattedDisplay = selectedDate
    ? selectedDate.toLocaleDateString('es-CO', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : placeholder;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-3.5 py-2.5 text-sm bg-[#F7F7F5] hover:bg-white border rounded-xl flex items-center justify-between gap-2 transition-all cursor-pointer ${
          open
            ? 'border-[#FF6B4A] bg-white ring-2 ring-[#FF6B4A]/15'
            : 'border-[#D8DADD] hover:border-[#5A6068]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          <Calendar className="w-4 h-4 text-[#FF6B4A] shrink-0" />
          <span
            className={`truncate font-mono-num text-xs sm:text-sm ${
              selectedDate ? 'text-[#2B2D31] font-semibold' : 'text-[#5A6068]'
            }`}
          >
            {formattedDisplay}
          </span>
        </div>

        {selectedDate && (
          <span
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            title="Quitar fecha"
            className="p-0.5 rounded-md hover:bg-[#D8DADD]/60 text-[#5A6068] hover:text-[#2B2D31]"
          >
            <X className="w-3.5 h-3.5" />
          </span>
        )}
      </button>

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="max-sm:fixed max-sm:inset-0 max-sm:z-[70] max-sm:bg-[#2B2D31]/60 max-sm:backdrop-blur-xs max-sm:flex max-sm:items-center max-sm:justify-center max-sm:p-4 sm:absolute sm:z-50 sm:mt-1.5 sm:left-0"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[calc(100vw-2rem)] bg-white border border-[#D8DADD] rounded-2xl shadow-2xl overflow-hidden"
          >
          {/* Calendar Header (#2B2D31) */}
          <div className="px-4 py-3 bg-[#2B2D31] text-white flex items-center justify-between">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-white/12 text-[#D8DADD] hover:text-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="font-display font-bold text-sm tracking-tight">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg hover:bg-white/12 text-[#D8DADD] hover:text-white transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5">
            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
              {WEEK_DAYS.map((wd) => (
                <span
                  key={wd}
                  className="text-[10px] font-bold uppercase tracking-wider text-[#5A6068] py-1"
                >
                  {wd}
                </span>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell) => {
                const isSelected = cell.dateStr === value;
                const isToday = cell.dateStr === todayStr;

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => {
                      onChange(cell.dateStr);
                      setOpen(false);
                    }}
                    className={`h-8 rounded-lg font-mono-num text-xs flex items-center justify-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#FF6B4A] text-white font-bold shadow-2xs'
                        : isToday
                        ? 'bg-[#2B2D31] text-white font-bold'
                        : cell.currentMonth
                        ? 'text-[#2B2D31] hover:bg-[#F7F7F5] font-medium'
                        : 'text-[#5A6068]/40 hover:bg-[#F7F7F5]'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Calendar Footer */}
          <div className="px-4 py-2.5 bg-[#F7F7F5] border-t border-[#D8DADD] flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className="text-xs font-semibold text-[#5A6068] hover:text-[#2B2D31] transition-colors cursor-pointer"
            >
              Borrar
            </button>

            <button
              type="button"
              onClick={() => {
                onChange(todayStr);
                setOpen(false);
              }}
              className="px-3 py-1 rounded-lg bg-[#2B2D31] hover:bg-[#FF6B4A] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Hoy
            </button>
          </div>
          </div>
        </div>
      )}
    </div>
  );
};
