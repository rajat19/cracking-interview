import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface SearchFilterProps {
  searchQuery: string;
  onChangeSearch: (value: string) => void;
}

const SearchFilter = ({ searchQuery, onChangeSearch }: SearchFilterProps) => {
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
      />
    </div>
  );
};

export default SearchFilter;
