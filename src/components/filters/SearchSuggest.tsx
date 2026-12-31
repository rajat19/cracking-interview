import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface SearchSuggestionItem {
  id: string;
  title: string;
}

interface SearchSuggestProps {
  searchQuery: string;
  onChangeSearch: (value: string) => void;
  suggestions: SearchSuggestionItem[];
  onSelectSuggestion: (id: string) => void;
  maxSuggestions?: number;
}

export default function SearchSuggest({
  searchQuery,
  onChangeSearch,
  suggestions,
  onSelectSuggestion,
  maxSuggestions = 5,
}: SearchSuggestProps) {
  const showSuggestions = suggestions.length > 0 && searchQuery.trim() !== '';

  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-fg-3"
        aria-hidden
      />
      <Input
        type="search"
        aria-label="Search problems"
        placeholder="Find a problem"
        value={searchQuery}
        onChange={e => onChangeSearch(e.target.value)}
        className="pl-9"
        autoComplete="off"
      />

      {showSuggestions && (
        <ul className="absolute inset-x-0 z-50 mt-1 max-h-64 overflow-auto rounded-md border border-hairline-strong bg-overlay py-1 shadow-2xl">
          {suggestions.slice(0, maxSuggestions).map(s => (
            <li key={s.id}>
              <button
                className="w-full cursor-pointer px-3 py-2 text-left text-sm text-fg hover:bg-raised focus-visible:bg-raised focus-visible:outline-offset-[-2px]"
                onClick={() => onSelectSuggestion(s.id)}
              >
                {s.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
