'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { useTranslation } from '@/lib/i18n/use-translation';

type MfsProvider = 'bkash' | 'nagad' | 'rocket' | 'upay';
type BkashType = 'app' | 'ussd';
type NagadType = 'app' | 'ussd';

const MFS_RATES = {
  bkash: { app: 0.0185, ussd: 0.0185, priyo: 0.0149 },
  nagad: { app: 0.0125, ussd: 0.01494 },
  rocket: { agent: 0.018 },
  upay: { agent: 0.014 },
};

function MfsCalculatorTab({ provider }: { provider: MfsProvider }) {
  const [amount, setAmount] = useState('');
  const [charge, setCharge] = useState<number>(0);
  const [netAmount, setNetAmount] = useState<number>(0);
  const { t } = useTranslation();
  
  // States for options
  const [bkashType, setBkashType] = useState<BkashType>('app');
  const [isPriyo, setIsPriyo] = useState(false);
  const [nagadType, setNagadType] = useState<NagadType>('app');

  const calculateCharge = (inputAmount: string) => {
    const numAmount = parseFloat(inputAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setCharge(0);
      setNetAmount(0);
      return;
    }
    
    let rate = 0;
    switch (provider) {
      case 'bkash':
        rate = isPriyo ? MFS_RATES.bkash.priyo : MFS_RATES.bkash[bkashType];
        break;
      case 'nagad':
        rate = MFS_RATES.nagad[nagadType];
        break;
      case 'rocket':
        rate = MFS_RATES.rocket.agent;
        break;
      case 'upay':
        rate = MFS_RATES.upay.agent;
        break;
    }

    const calculatedCharge = Math.ceil(numAmount * rate);
    setCharge(calculatedCharge);
    setNetAmount(numAmount - calculatedCharge);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setAmount(value);
    calculateCharge(value);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor={`${provider}-amount`}>{t('mfsCal.amountLabel')}</Label>
        <Input
          id={`${provider}-amount`}
          type="number"
          placeholder={t('mfsCal.amountPlaceholder')}
          value={amount}
          onChange={handleAmountChange}
          className="text-lg"
        />
      </div>

      {provider === 'bkash' && (
        <div className="flex items-center justify-between rounded-lg border p-4">
          <div className="space-y-0.5">
            <Label htmlFor="priyo-number">{t('mfsCal.priyoNumberLabel')}</Label>
            <CardDescription>{t('mfsCal.priyoNumberDescription')}</CardDescription>
          </div>
          <Switch
            id="priyo-number"
            checked={isPriyo}
            onCheckedChange={(checked) => {
              setIsPriyo(checked);
              calculateCharge(amount);
            }}
          />
        </div>
      )}

      {provider === 'nagad' && (
        <div className="space-y-2">
          <Label>{t('mfsCal.cashOutFromLabel')}</Label>
          <RadioGroup
            value={nagadType}
            onValueChange={(value: string) => {
              setNagadType(value as NagadType);
              calculateCharge(amount);
            }}
            className="flex space-x-4"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="app" id="nagad-app" />
              <Label htmlFor="nagad-app">{t('mfsCal.app')}</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="ussd" id="nagad-ussd" />
              <Label htmlFor="nagad-ussd">{t('mfsCal.ussd')}</Label>
            </div>
          </RadioGroup>
        </div>
      )}

      {amount && (
        <div className="space-y-4 pt-4 border-t">
            <div className="flex justify-between items-center">
                <span className="text-muted-foreground">{t('mfsCal.chargeLabel')}</span>
                <span className="font-semibold text-lg">{charge.toLocaleString()} {t('mfsCal.currency')}</span>
            </div>
            <div className="flex justify-between items-center text-primary font-bold">
                <span className="">{t('mfsCal.netAmountLabel')}</span>
                <span className="text-xl">{netAmount.toLocaleString()} {t('mfsCal.currency')}</span>
            </div>
        </div>
      )}
    </div>
  );
}

export default function MfsCalculator() {
  const { t } = useTranslation();
  return (
    <Card className="glassmorphic">
      <CardHeader>
        <CardTitle>{t('mfsCal.title')}</CardTitle>
        <CardDescription>{t('mfsCal.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="bkash" className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
            <TabsTrigger value="bkash">bKash</TabsTrigger>
            <TabsTrigger value="nagad">Nagad</TabsTrigger>
            <TabsTrigger value="rocket">Rocket</TabsTrigger>
            <TabsTrigger value="upay">Upay</TabsTrigger>
          </TabsList>
          <TabsContent value="bkash" className="pt-6">
            <MfsCalculatorTab provider="bkash" />
          </TabsContent>
          <TabsContent value="nagad" className="pt-6">
            <MfsCalculatorTab provider="nagad" />
          </TabsContent>
          <TabsContent value="rocket" className="pt-6">
            <MfsCalculatorTab provider="rocket" />
          </TabsContent>
          <TabsContent value="upay" className="pt-6">
            <MfsCalculatorTab provider="upay" />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
