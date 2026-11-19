import React, { useState, useRef, useEffect, useId } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import { Country, COUNTRIES } from '../../data/countries';

export interface CountrySelectorProps {
  selectedCountry?: Country;
  onSelectCountry?: (country: Country) => void;
  selected?: Country;
  onSelect?: (country: Country) => void;
  disabled?: boolean;
  className?: string;
}

export const CountrySelector: React.FC<CountrySelectorProps> = ({
  selectedCountry,
  onSelectCountry,
  selected,
  onSelect,
  disabled = false,
  className = ''
}) => {
  const activeCountry = selected || selectedCountry || COUNTRIES[0];
  const handleSelect = (c: Country) => {
    if (onSelect) onSelect(c);
    if (onSelectCountry) onSelectCountry(c);
  };
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const listboxId = useId();

  // Filter countries by name or dial code
  const filteredCountries = COUNTRIES.filter(c => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.dialCode.includes(q) ||
      c.code.toLowerCase().includes(q)
    );
  });

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setHighlightedIndex(0);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev < filteredCountries.length - 1 ? prev + 1 : prev));
      scrollHighlightedIntoView(highlightedIndex + 1);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev > 0 ? prev - 1 : 0));
      scrollHighlightedIntoView(highlightedIndex - 1);
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredCountries[highlightedIndex];
      if (target) {
        handleSelect(target);
        setIsOpen(false);
      }
    }
  };

  const scrollHighlightedIntoView = (index: number) => {
    if (!listRef.current) return;
    const items = listRef.current.querySelectorAll('li');
    if (items[index]) {
      items[index].scrollIntoView({ block: 'nearest' });
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`} onKeyDown={handleKeyDown}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={`Select country, currently ${activeCountry.name} (${activeCountry.dialCode})`}
        className="w-full h-11 sm:h-12 px-3 bg-surface-secondary border border-border hover:border-border-strong text-content-primary rounded-xl flex items-center justify-between gap-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs disabled:opacity-50"
      >
        <span className="flex items-center gap-2 truncate">
          <span className="text-base leading-none select-none" aria-hidden="true">
            {activeCountry.flag}
          </span>
          <span className="font-semibold text-content-primary truncate">
            {activeCountry.name}
          </span>
          <span className="font-mono text-content-muted text-[11px] shrink-0">
            {activeCountry.dialCode}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-content-muted shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-primary' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className="absolute z-50 left-0 right-0 mt-1.5 bg-surface border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md"
          style={{ minWidth: '240px' }}
        >
          {/* Search Box */}
          <div className="p-2 border-b border-border-subtle bg-surface-secondary/50">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-content-muted absolute left-2.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setHighlightedIndex(0);
                }}
                placeholder="Search country or code..."
                className="w-full h-8 pl-8 pr-3 text-xs bg-surface border border-border rounded-lg text-content-primary placeholder:text-content-muted focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* List of Countries */}
          <ul
            id={listboxId}
            ref={listRef}
            role="listbox"
            tabIndex={-1}
            aria-label="Countries list"
            className="max-h-56 overflow-y-auto p-1 text-xs divide-y divide-border-subtle/30 focus:outline-none no-scrollbar"
          >
            {filteredCountries.length === 0 ? (
              <li className="px-3 py-4 text-center text-content-muted text-xs">
                No matching countries found
              </li>
            ) : (
              filteredCountries.map((c, idx) => {
                const isSelected = c.code === activeCountry.code;
                const isHighlighted = idx === highlightedIndex;

                return (
                  <li
                    key={`${c.code}-${c.dialCode}`}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      handleSelect(c);
                      setIsOpen(false);
                    }}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`px-3 py-2.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isHighlighted
                        ? 'bg-primary/10 text-primary font-semibold'
                        : isSelected
                        ? 'bg-surface-secondary text-content-primary font-semibold'
                        : 'text-content-secondary hover:bg-surface-secondary hover:text-content-primary'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <span className="text-base select-none shrink-0" aria-hidden="true">
                        {c.flag}
                      </span>
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0 font-mono text-[11px] text-content-muted">
                      <span>{c.dialCode}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-primary" />}
                    </span>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default CountrySelector;
