'use client';

import { ChevronDown } from 'lucide-react';

interface DropdownFilterProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}

// Native select: type-ahead, keyboard and the phone's own picker for free.
const DropdownFilter = ({ label, value, onChange, options }: DropdownFilterProps) => (
  <label className="relative block">
    <span className="sr-only">{label}</span>
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="h-9 w-full cursor-pointer appearance-none truncate rounded-md border border-hairline bg-surface pr-8 pl-3 font-mono text-xs text-fg transition-colors hover:border-hairline-strong focus-visible:border-accent focus-visible:outline-offset-1"
    >
      <option value="">Any {label.toLowerCase()}</option>
      {options.map(option => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
    <ChevronDown
      className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-fg-2"
      aria-hidden
    />
  </label>
);

export default DropdownFilter;
