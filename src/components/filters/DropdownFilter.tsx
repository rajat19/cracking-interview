'use client';

import { ChevronDown } from 'lucide-react';

interface DropdownFilterProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}

// Native select: type-ahead, keyboard and the phone's own picker for free.
const DropdownFilter = ({ label, value, onChange, options }: DropdownFilterProps) => {
  // The list filters case-insensitively, so match the URL value the same way; a value with no
  // option (an old or hand-edited link) still shows as the active filter.
  const selected = options.find(option => option.toLowerCase() === value.toLowerCase()) ?? value;

  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      {/* text-base below md: iOS zooms into focused fields under 16px. */}
      <select
        value={selected}
        onChange={e => onChange(e.target.value)}
        className="h-9 w-full cursor-pointer appearance-none truncate rounded-md border border-hairline bg-surface pr-8 pl-3 font-mono text-base text-fg transition-colors hover:border-hairline-strong focus-visible:border-accent focus-visible:outline-offset-1 md:text-xs"
      >
        <option value="">Any {label.toLowerCase()}</option>
        {options.map(option => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
        {selected && !options.includes(selected) && <option value={selected}>{selected}</option>}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-fg-2"
        aria-hidden
      />
    </label>
  );
};

export default DropdownFilter;
