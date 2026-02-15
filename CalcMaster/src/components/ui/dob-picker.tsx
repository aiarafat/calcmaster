'use client';

import * as React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { ScrollArea } from './scroll-area';

interface DobPickerProps {
  value?: Date;
  onChange: (date?: Date) => void;
  className?: string;
  fromYear?: number;
  toYear?: number;
}

const months = [
  { value: '0', label: 'January' },
  { value: '1', label: 'February' },
  { value: '2', label: 'March' },
  { value: '3', label: 'April' },
  { value: '4', label: 'May' },
  { value: '5', label: 'June' },
  { value: '6', label: 'July' },
  { value: '7', label: 'August' },
  { value: '8', label: 'September' },
  { value: '9', label: 'October' },
  { value: '10', label: 'November' },
  { value: '11', label: 'December' },
];

export function DobPicker({
  value,
  onChange,
  className,
  fromYear = 1900,
  toYear = new Date().getFullYear(),
}: DobPickerProps) {
  const [day, setDay] = React.useState<string | undefined>(
    value ? String(value.getUTCDate()) : undefined
  );
  const [month, setMonth] = React.useState<string | undefined>(
    value ? String(value.getUTCMonth()) : undefined
  );
  const [year, setYear] = React.useState<string | undefined>(
    value ? String(value.getUTCFullYear()) : undefined
  );

  React.useEffect(() => {
    if (day && month && year) {
      // Use UTC to avoid timezone issues
      const newDate = new Date(Date.UTC(parseInt(year), parseInt(month), parseInt(day)));
      if (
        newDate.getUTCFullYear() === parseInt(year) &&
        newDate.getUTCMonth() === parseInt(month) &&
        newDate.getUTCDate() === parseInt(day)
      ) {
        onChange(newDate);
      } else {
        onChange(undefined);
      }
    } else {
      onChange(undefined);
    }
  }, [day, month, year, onChange]);

  const years = Array.from({ length: toYear - fromYear + 1 }, (_, i) => String(toYear - i));
  const daysInMonth =
    year && month ? new Date(parseInt(year), parseInt(month) + 1, 0).getDate() : 31;
  const days = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
  
  React.useEffect(() => {
    if (day && parseInt(day) > daysInMonth) {
        setDay(undefined);
    }
  }, [month, year, day, daysInMonth]);

  return (
    <div className={cn('grid grid-cols-3 gap-2', className)}>
      <Select value={day} onValueChange={setDay}>
        <SelectTrigger aria-label="Day">
          <SelectValue placeholder="Day" />
        </SelectTrigger>
        <SelectContent>
          {days.map((d) => (
            <SelectItem key={d} value={d}>
              {d}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={month} onValueChange={setMonth}>
        <SelectTrigger aria-label="Month">
          <SelectValue placeholder="Month" />
        </SelectTrigger>
        <SelectContent>
          {months.map((m) => (
            <SelectItem key={m.value} value={m.value}>
              {m.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={year} onValueChange={setYear}>
        <SelectTrigger aria-label="Year">
          <SelectValue placeholder="Year" />
        </SelectTrigger>
        <SelectContent>
          <ScrollArea className="h-72">
            {years.map((y) => (
              <SelectItem key={y} value={y}>
                {y}
              </SelectItem>
            ))}
          </ScrollArea>
        </SelectContent>
      </Select>
    </div>
  );
}
