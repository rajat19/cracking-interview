'use client';

import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SearchFilter from '@/components/filters/SearchFilter';
import DifficultyFilter from '@/components/filters/DifficultyFilter';
import DropdownFilter from '@/components/filters/DropdownFilter';
import { ITopicDifficulty } from '@/types/topic';

interface FiltersControlsProps {
  searchQuery: string;
  onChangeSearch: (value: string) => void;
  difficultyFilter: ITopicDifficulty;
  onChangeDifficulty: (value: ITopicDifficulty) => void;
  topicTagFilter: string;
  companyFilter: string;
  allTags: string[];
  allCompanies: string[];
  onChangeTopic: (value: string) => void;
  onChangeCompany: (value: string) => void;
  onClear: () => void;
}

const FiltersControls = ({
  searchQuery,
  onChangeSearch,
  difficultyFilter,
  onChangeDifficulty,
  topicTagFilter,
  companyFilter,
  allTags,
  allCompanies,
  onChangeTopic,
  onChangeCompany,
  onClear,
}: FiltersControlsProps) => (
  <div className="space-y-2 border-b border-hairline p-4">
    <SearchFilter searchQuery={searchQuery} onChangeSearch={onChangeSearch} />
    <DifficultyFilter difficultyFilter={difficultyFilter} onChangeDifficulty={onChangeDifficulty} />
    <div className="grid grid-cols-2 gap-2">
      <DropdownFilter
        label="Topic"
        value={topicTagFilter}
        onChange={onChangeTopic}
        options={allTags}
      />
      <DropdownFilter
        label="Company"
        value={companyFilter}
        onChange={onChangeCompany}
        options={allCompanies}
      />
    </div>
    {(topicTagFilter || companyFilter) && (
      <Button variant="ghost" size="sm" onClick={onClear} className="-ml-2.5">
        <X aria-hidden />
        Clear filters
      </Button>
    )}
  </div>
);

export default FiltersControls;
