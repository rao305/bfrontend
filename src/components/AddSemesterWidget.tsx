import React, { useState } from 'react';
import { PurdueButton, PurdueSelect } from '@/components/PurdueUI';
import { Plus, Calendar, X } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';

interface AddSemesterWidgetProps {
  onAddSemester: (season: 'Spring' | 'Summer' | 'Fall', year: number) => void;
  currentYear?: number;
  isEditMode?: boolean;
}

export const AddSemesterWidget: React.FC<AddSemesterWidgetProps> = ({
  onAddSemester,
  currentYear = new Date().getFullYear(),
  isEditMode = false
}) => {
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<'Spring' | 'Summer' | 'Fall'>('Spring');
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const handleQuickAdd = (season: 'Spring' | 'Summer' | 'Fall', year: number) => {
    console.log('🎯 AddSemesterWidget: Adding semester:', season, year);
    onAddSemester(season, year);
  };

  const handleCustomAdd = () => {
    console.log('🎯 AddSemesterWidget: Custom adding semester:', selectedSeason, selectedYear);
    onAddSemester(selectedSeason, selectedYear);
    setIsCustomMode(false);
  };

  const generateYearOptions = () => {
    const years = [];
    for (let i = currentYear - 2; i <= currentYear + 6; i++) {
      years.push(i);
    }
    return years;
  };

  if (isCustomMode) {
    return (
      <div className="flex items-center gap-2 bg-neutral-900 border border-neutral-700 rounded-lg p-3">
        <Calendar size={16} className="text-neutral-400" />
        
        <PurdueSelect
          value={selectedSeason}
          onChange={(value) => setSelectedSeason(value as 'Spring' | 'Summer' | 'Fall')}
          options={[
            { value: 'Spring', label: 'Spring' },
            { value: 'Summer', label: 'Summer' },
            { value: 'Fall', label: 'Fall' }
          ]}
          className="min-w-[100px]"
        />
        
        <PurdueSelect
          value={selectedYear.toString()}
          onChange={(value) => setSelectedYear(parseInt(value))}
          options={generateYearOptions().map(year => ({
            value: year.toString(),
            label: year.toString()
          }))}
          className="min-w-[80px]"
        />
        
        <PurdueButton
          variant="primary"
          size="small"
          onClick={handleCustomAdd}
        >
          Add
        </PurdueButton>
        
        <PurdueButton
          variant="secondary"
          size="small"
          onClick={() => setIsCustomMode(false)}
        >
          <X size={14} />
        </PurdueButton>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <PurdueButton variant={isEditMode ? "primary" : "secondary"} size="small">
          <Plus size={14} className="mr-1" />
          Add Semester
        </PurdueButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => setIsCustomMode(true)}>
          <Calendar size={14} className="mr-2" />
          Custom Semester...
        </DropdownMenuItem>
        
        <div className="border-t border-neutral-700 my-1" />
        
        <div className="px-2 py-1 text-xs text-neutral-500 uppercase tracking-wide">
          Current Year ({currentYear})
        </div>
        <DropdownMenuItem onClick={() => handleQuickAdd('Spring', currentYear)}>
          Spring {currentYear}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleQuickAdd('Summer', currentYear)}>
          Summer {currentYear}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleQuickAdd('Fall', currentYear)}>
          Fall {currentYear}
        </DropdownMenuItem>
        
        <div className="border-t border-neutral-700 my-1" />
        
        <div className="px-2 py-1 text-xs text-neutral-500 uppercase tracking-wide">
          Next Year ({currentYear + 1})
        </div>
        <DropdownMenuItem onClick={() => handleQuickAdd('Spring', currentYear + 1)}>
          Spring {currentYear + 1}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleQuickAdd('Summer', currentYear + 1)}>
          Summer {currentYear + 1}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleQuickAdd('Fall', currentYear + 1)}>
          Fall {currentYear + 1}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};