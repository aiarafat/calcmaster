'use client'

import { useState } from 'react'
import { differenceInYears, differenceInMonths, differenceInDays, addYears, addMonths } from 'date-fns'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { DobPicker } from '../ui/dob-picker'
import { useTranslation } from '@/lib/i18n/use-translation'

type Age = {
  years: number;
  months: number;
  days: number;
} | null;

export default function AgeCalculator() {
  const [dob, setDob] = useState<Date | undefined>()
  const [age, setAge] = useState<Age>(null)
  const { t } = useTranslation();

  const calculateAge = () => {
    if (dob) {
      const today = new Date()
      if (dob > today) {
        setAge(null); // Or show an error
        return;
      }
      const years = differenceInYears(today, dob);
      const monthCheck = addYears(dob, years);
      const months = differenceInMonths(today, monthCheck);
      const dayCheck = addMonths(monthCheck, months);
      const days = differenceInDays(today, dayCheck);

      setAge({ years, months, days });
    }
  }

  return (
    <Card className="glassmorphic">
      <CardHeader>
        <CardTitle>{t('ageCal.title')}</CardTitle>
        <CardDescription>{t('ageCal.description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label>{t('ageCal.dobLabel')}</Label>
          <DobPicker
            value={dob}
            onChange={setDob}
            fromYear={1900}
            toYear={new Date().getFullYear()}
          />
        </div>

        <Button onClick={calculateAge} className="w-full" disabled={!dob}>
          {t('ageCal.calculateButton')}
        </Button>

        {age && (
          <div className="pt-4">
            <h3 className="text-center font-bold text-lg mb-4 text-primary">{t('ageCal.yourAgeIs')}</h3>
            <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
              <div className="bg-primary/10 p-4 rounded-lg">
                <p className="text-2xl sm:text-3xl font-bold text-primary">{age.years}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">{t('ageCal.years')}</p>
              </div>
              <div className="bg-primary/10 p-4 rounded-lg">
                <p className="text-2xl sm:text-3xl font-bold text-primary">{age.months}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">{t('ageCal.months')}</p>
              </div>
              <div className="bg-primary/10 p-4 rounded-lg">
                <p className="text-2xl sm:text-3xl font-bold text-primary">{age.days}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">{t('ageCal.days')}</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
