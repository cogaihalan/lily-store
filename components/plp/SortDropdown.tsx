"use client";

import { ArrowUpDown, Check, ChevronDown } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { SORT_OPTIONS } from "@/lib/constants";
import type { SortOption } from "@/types/store";

interface SortDropdownProps {
  value: SortOption;
  onChange: (sort: SortOption) => void;
}

export function SortDropdown({ value, onChange }: SortDropdownProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  const selectedIndex = Math.max(
    0,
    SORT_OPTIONS.findIndex((o) => o.value === value),
  );
  const selected = SORT_OPTIONS[selectedIndex];

  const openMenu = useCallback(() => {
    setActiveIndex(selectedIndex);
    setOpen(true);
  }, [selectedIndex]);

  const closeMenu = useCallback((refocus = false) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }, []);

  const select = useCallback(
    (sort: SortOption) => {
      onChange(sort);
      closeMenu(true);
    },
    [onChange, closeMenu],
  );

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) openMenu();
        else setActiveIndex((i) => (i + 1) % SORT_OPTIONS.length);
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) openMenu();
        else
          setActiveIndex(
            (i) => (i - 1 + SORT_OPTIONS.length) % SORT_OPTIONS.length,
          );
        break;
      case "Home":
        if (open) {
          e.preventDefault();
          setActiveIndex(0);
        }
        break;
      case "End":
        if (open) {
          e.preventDefault();
          setActiveIndex(SORT_OPTIONS.length - 1);
        }
        break;
      case "Enter":
      case " ":
        if (open) {
          e.preventDefault();
          select(SORT_OPTIONS[activeIndex].value);
        }
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          closeMenu(true);
        }
        break;
      case "Tab":
        if (open) setOpen(false);
        break;
    }
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? closeMenu() : openMenu())}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold text-pink-text transition-all focus-visible:ring-2 focus-visible:ring-pink-primary/30 focus-visible:outline-none sm:text-sm ${
          open
            ? "border-pink-primary bg-white shadow-sm"
            : "border-pink-border bg-pink-surface/60 hover:border-pink-primary"
        }`}
      >
        <ArrowUpDown className="h-3.5 w-3.5 text-pink-primary" />
        <span className="hidden font-medium text-pink-text/70 sm:inline">
          Sắp xếp:
        </span>
        <span>{selected.label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-pink-primary transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <div
        className={`absolute right-0 z-30 mt-2 w-52 origin-top-right transition-all duration-150 ${
          open
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none -translate-y-1 scale-95 opacity-0"
        }`}
      >
        <ul
          id={listId}
          role="listbox"
          aria-label="Sắp xếp sản phẩm"
          aria-activedescendant={
            open ? `${listId}-opt-${activeIndex}` : undefined
          }
          className="overflow-hidden rounded-2xl border border-pink-border bg-white p-1.5 shadow-lg shadow-pink-primary/10"
        >
          {SORT_OPTIONS.map((opt, i) => {
            const isSelected = opt.value === value;
            const isActive = i === activeIndex;
            return (
              <li
                key={opt.value}
                id={`${listId}-opt-${i}`}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => select(opt.value)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition-colors ${
                  isSelected
                    ? "font-bold text-pink-primary"
                    : "font-medium text-pink-text"
                } ${isActive ? "bg-pink-soft" : ""}`}
              >
                <span>{opt.label}</span>
                {isSelected && <Check className="h-4 w-4 shrink-0" />}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
