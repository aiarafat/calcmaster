'use client'

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CheckCircle2, XCircle, Save } from 'lucide-react';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useUser, useFirestore } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const ZAKAT_RATE = 0.025;

type Assets = {
  gold: string;
  silver: string;
  cash: string;
  stocks: string;
  business: string;
};

export default function ZakatCalculator() {
  const [assets, setAssets] = useState<Assets>({
    gold: '', silver: '', cash: '', stocks: '', business: ''
  });
  const [nisab, setNisab] = useState('5000'); // Default Nisab value in local currency
  const { t } = useTranslation();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const handleAssetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAssets({ ...assets, [e.target.name]: e.target.value });
  };

  const totalAssets = useMemo(() => {
    return Object.values(assets).reduce((sum, value) => sum + (parseFloat(value) || 0), 0);
  }, [assets]);

  const isEligible = useMemo(() => totalAssets >= parseFloat(nisab), [totalAssets, nisab]);

  const zakatAmount = useMemo(() => {
    return isEligible ? totalAssets * ZAKAT_RATE : 0;
  }, [isEligible, totalAssets]);

  const formatCurrency = (value: number) => {
    // A simple BDT formatter
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'BDT' }).format(value);
  }
  
  const assetKeys: (keyof Assets)[] = ['gold', 'silver', 'cash', 'stocks', 'business'];
  
  const handleSaveToHistory = () => {
    if (!user || !firestore) {
      toast({
        variant: 'destructive',
        title: t('error'),
        description: t('historyPage.loginRequired'),
      });
      return;
    }
    if (totalAssets === 0) {
      toast({
        variant: 'destructive',
        title: t('historyPage.cannotSave'),
        description: t('historyPage.enterValues'),
      });
      return;
    }
    
    setIsSaving(true);
    const historyRef = collection(firestore, 'users', user.uid, 'zakat-history');
    const historyData = {
      assets,
      nisab,
      totalAssets,
      zakatAmount,
      isEligible,
      createdAt: serverTimestamp(),
    };

    addDoc(historyRef, historyData)
      .then(() => {
        toast({
          title: t('historyPage.calculationSaved'),
          description: t('historyPage.zakatSavedDesc'),
        });
      })
      .catch((serverError) => {
        const permissionError = new FirestorePermissionError({
          path: historyRef.path,
          operation: 'create',
          requestResourceData: historyData,
        });
        errorEmitter.emit('permission-error', permissionError);
        toast({
          variant: 'destructive',
          title: t('historyPage.saveFailed'),
          description: t('historyPage.saveFailedDesc'),
        });
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  return (
    <Card className="glassmorphic">
      <CardHeader>
        <CardTitle>{t('zakatCal.title')}</CardTitle>
        <CardDescription>{t('zakatCal.description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assetKeys.map((key) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={key}>{t(`zakatCal.assets.${key}`)}</Label>
              <Input
                id={key}
                name={key}
                type="number"
                placeholder="0.00"
                value={assets[key]}
                onChange={handleAssetChange}
              />
            </div>
          ))}
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="nisab">{t('zakatCal.nisabLabel')}</Label>
            <Input
              id="nisab"
              type="number"
              placeholder={t('zakatCal.nisabPlaceholder')}
              value={nisab}
              onChange={(e) => setNisab(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-4 pt-6 border-t">
          <div className="flex justify-between text-lg">
            <span className="text-muted-foreground">{t('zakatCal.totalAssets')}</span>
            <span className="font-semibold">{formatCurrency(totalAssets)}</span>
          </div>
          
          <div className="flex justify-between text-lg">
            <span className="text-muted-foreground">{t('zakatCal.nisabThreshold')}</span>
            <span className="font-semibold">{formatCurrency(parseFloat(nisab) || 0)}</span>
          </div>

          {isEligible ? (
            <Alert variant="default" className="bg-green-100 dark:bg-green-900/50 border-green-300 dark:border-green-700">
              <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
              <AlertTitle className="text-green-800 dark:text-green-300">{t('zakatCal.eligibleTitle')}</AlertTitle>
              <AlertDescription className="text-green-700 dark:text-green-400">
                {t('zakatCal.eligibleDescription')}
              </AlertDescription>
            </Alert>
          ) : (
             <Alert variant="destructive" className="bg-yellow-100 dark:bg-yellow-900/50 border-yellow-300 dark:border-yellow-700">
              <XCircle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
              <AlertTitle className="text-yellow-800 dark:text-yellow-300">{t('zakatCal.notEligibleTitle')}</AlertTitle>
              <AlertDescription className="text-yellow-700 dark:text-yellow-400">
                {t('zakatCal.notEligibleDescription')}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex justify-between items-center text-2xl font-bold bg-primary/10 p-4 rounded-lg">
            <span className="text-primary">{t('zakatCal.totalZakatDue')}</span>
            <span className="text-primary">{formatCurrency(zakatAmount)}</span>
          </div>
        </div>
      </CardContent>
       <CardFooter className="flex justify-end">
          <Button onClick={handleSaveToHistory} disabled={isSaving || totalAssets === 0}>
              <Save className="mr-2 h-4 w-4" />
              {isSaving ? t('saving') : t('historyPage.saveButton')}
          </Button>
      </CardFooter>
    </Card>
  );
}
