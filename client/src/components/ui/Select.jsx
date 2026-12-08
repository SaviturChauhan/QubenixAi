import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check } from "lucide-react";

export default function Select({
  value,
  onChange,
  options = [],
  placeholder = "Select an option...",
  size = "md",
  disabled = false,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState({});
  const [highlightIndex, setHighlightIndex] = useState(0);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === "string" ? { value: opt, label: opt } : opt
      ),
    [options]
  );

  const selectedOption = normalizedOptions.find((opt) => opt.value === value);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const estimatedHeight = Math.min(normalizedOptions.length * 40 + 12, 256);
    const openUpward = spaceBelow < estimatedHeight && rect.top > estimatedHeight;

    setMenuStyle({
      position: "fixed",
      left: `${rect.left}px`,
      width: `${Math.max(rect.width, 160)}px`,
      top: openUpward ? "auto" : `${rect.bottom + 6}px`,
      bottom: openUpward ? `${window.innerHeight - rect.top + 6}px` : "auto",
      zIndex: 80,
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const selectedIdx = normalizedOptions.findIndex((o) => o.value === value);
    setHighlightIndex(selectedIdx >= 0 ? selectedIdx : 0);

    const handleClickOutside = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightIndex((prev) =>
          normalizedOptions.length ? (prev + 1) % normalizedOptions.length : 0
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightIndex((prev) =>
          normalizedOptions.length
            ? (prev - 1 + normalizedOptions.length) % normalizedOptions.length
            : 0
        );
      } else if (e.key === "Enter" && normalizedOptions[highlightIndex]) {
        e.preventDefault();
        onChange?.(normalizedOptions[highlightIndex].value);
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = () => updatePosition();

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
    };
  }, [open, normalizedOptions, highlightIndex, value, onChange]);

  const sizeClasses = {
    xs: "px-2.5 py-1 text-[11px] rounded-md",
    sm: "px-3 py-1.5 text-xs rounded-lg",
    md: "px-3 py-2 text-sm rounded-lg",
  };

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 bg-white border text-left transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          open
            ? "border-[#2563EB] ring-2 ring-[#2563EB]/15"
            : "border-[#E4E4E7] hover:border-zinc-300"
        } ${sizeClasses[size] || sizeClasses.md}`}
      >
        <span
          className={`truncate ${
            selectedOption ? "text-[#09090B] font-medium" : "text-[#71717A]"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#71717A] shrink-0 transition-transform duration-150 ${
            open ? "rotate-180 text-[#2563EB]" : ""
          }`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={menuStyle}
            className="bg-white border border-[#E4E4E7] rounded-lg shadow-lg shadow-black/5 py-1 max-h-64 overflow-y-auto animate-fade-in"
          >
            {normalizedOptions.length === 0 ? (
              <div className="px-3 py-2 text-xs text-[#71717A]">No options</div>
            ) : (
              normalizedOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightIndex;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightIndex(idx)}
                    onClick={() => {
                      onChange?.(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-1.5 text-left flex items-center justify-between gap-2.5 text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-blue-50/70 text-[#2563EB] font-medium"
                        : isHighlighted
                          ? "bg-zinc-100 text-[#09090B]"
                          : "text-[#09090B] hover:bg-zinc-50"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <span className="block truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="block text-[11px] text-[#71717A] font-normal truncate">
                          {opt.sublabel}
                        </span>
                      )}
                    </div>
                    {isSelected && <Check className="h-3.5 w-3.5 text-[#2563EB] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
