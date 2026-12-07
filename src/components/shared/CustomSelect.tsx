import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
  dotColor?: string;
  badge?: string;
  icon?: React.ReactNode;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  size?: 'sm' | 'md';
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Seleccionar...',
  className = '',
  size = 'md',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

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
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const paddingClass =
    size === 'sm' ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-sm';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full ${paddingClass} bg-[#F7F7F5] hover:bg-white border rounded-xl text-[#2B2D31] flex items-center justify-between gap-2 transition-all cursor-pointer ${
          open
            ? 'border-[#FF6B4A] bg-white ring-2 ring-[#FF6B4A]/15'
            : 'border-[#D8DADD] hover:border-[#5A6068]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          {selectedOption?.dotColor && (
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: selectedOption.dotColor }}
            />
          )}
          {selectedOption?.icon && (
            <span className="text-[#5A6068] shrink-0">
              {selectedOption.icon}
            </span>
          )}
          <span
            className={`truncate font-medium ${
              selectedOption ? 'text-[#2B2D31]' : 'text-[#5A6068]'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.badge && (
            <span className="px-1.5 py-0.5 rounded bg-[#2B2D31]/8 text-[#5A6068] font-mono-num text-[10px] font-semibold shrink-0">
              {selectedOption.badge}
            </span>
          )}
        </div>

        <ChevronDown
          className={`w-4 h-4 text-[#5A6068] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#FF6B4A]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 left-0 right-0 min-w-[180px] bg-white border border-[#D8DADD] rounded-xl shadow-xl py-1.5 max-h-56 overflow-y-auto">
          {options.length === 0 ? (
            <div className="px-3.5 py-2.5 text-xs text-[#5A6068]">
              Sin opciones disponibles
            </div>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-3.5 py-2 text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#2B2D31] text-white font-semibold'
                      : 'text-[#2B2D31] hover:bg-[#F7F7F5]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {opt.dotColor && (
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: opt.dotColor }}
                      />
                    )}
                    {opt.icon && (
                      <span
                        className={`shrink-0 ${
                          isSelected ? 'text-[#FF6B4A]' : 'text-[#5A6068]'
                        }`}
                      >
                        {opt.icon}
                      </span>
                    )}
                    <div className="min-w-0">
                      <span className="text-xs sm:text-sm block truncate">
                        {opt.label}
                      </span>
                      {opt.sublabel && (
                        <span
                          className={`text-[11px] block truncate ${
                            isSelected ? 'text-[#D8DADD]' : 'text-[#5A6068]'
                          }`}
                        >
                          {opt.sublabel}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {opt.badge && (
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono-num text-[10px] font-semibold ${
                          isSelected
                            ? 'bg-white/15 text-white'
                            : 'bg-[#F7F7F5] text-[#5A6068] border border-[#D8DADD]'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    )}
                    {isSelected && (
                      <Check className="w-4 h-4 text-[#FF6B4A] shrink-0" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
