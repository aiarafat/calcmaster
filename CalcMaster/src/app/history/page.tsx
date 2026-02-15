'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
} from '@/components/ui/sidebar';
import {
  Calculator,
  FlaskConical,
  Cake,
  HandCoins,
  Banknote,
  History,
  Trash2,
  Save,
} from 'lucide-react';
import { AppHeader } from '@/components/layout/AppHeader';
import { useTranslation } from '@/lib/i18n/use-translation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy, getDocs, writeBatch, doc, deleteDoc } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useToast } from '@/hooks/use-toast';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

type CalculatorMode = 'standard' | 'scientific' | 'zakat';
const VALID_HISTORY_MODES: CalculatorMode[] = ['standard', 'scientific', 'zakat'];

// Standard & Scientific History
type CalcHistoryItem = {
    id: string;
    calculation: string;
    createdAt: any;
}

function CalculationHistoryList({ mode }: { mode: 'standard' | 'scientific' }) {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const { t } = useTranslation();
    const [isClearing, setIsClearing] = useState(false);

    const historyCollectionName = mode === 'standard' ? 'standard-history' : 'scientific-history';

    const historyQuery = useMemo(() => {
        if (user && firestore) {
            return query(collection(firestore, 'users', user.uid, historyCollectionName), orderBy('createdAt', 'desc'));
        }
        return null;
    }, [user, firestore, historyCollectionName]);

    const { data: history, loading } = useCollection(historyQuery);

    const handleDelete = async (id: string) => {
        if (!user || !firestore) return;
        try {
            await deleteDoc(doc(firestore, 'users', user.uid, historyCollectionName, id));
            toast({ title: t('historyPage.itemDeleted'), description: t('historyPage.itemDeletedDesc') });
        } catch (error) {
            toast({ variant: 'destructive', title: t('historyPage.deleteFailed'), description: t('historyPage.deleteFailedDesc') });
        }
    };

    const handleClearAll = async () => {
        if (!user || !firestore) return;
        setIsClearing(true);
        try {
            const historyRef = collection(firestore, 'users', user.uid, historyCollectionName);
            const batch = writeBatch(firestore);
            const snap = await getDocs(historyRef);
            snap.forEach(doc => batch.delete(doc.ref));
            await batch.commit();
            toast({ title: t('historyPage.historyCleared'), description: t('historyPage.historyClearedDesc') });
        } catch (error) {
            toast({ variant: 'destructive', title: t('historyPage.clearFailed'), description: t('historyPage.clearFailedDesc') });
        } finally {
            setIsClearing(false);
        }
    };
    
    const parseCalculation = (item: CalcHistoryItem) => {
        const parts = item.calculation.split('=');
        const result = parts[1]?.trim() || '';
        const expression = parts[0]?.trim() || '';
        return {
            mode: mode,
            expression: encodeURIComponent(expression),
            result: encodeURIComponent(result)
        }
    }

    if (loading) {
        return (
            <div className="space-y-4">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
            </div>
        )
    }

    if (!history || history.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center text-center py-16">
                <History className="h-16 w-16 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">{t('historyPage.noHistory')}</h3>
            </div>
        )
    }

    return (
        <div className="space-y-4">
             <div className="flex justify-end">
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={isClearing}>
                            <Trash2 className="mr-2 h-4 w-4" />
                            {t('historyPage.clearAll')}
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>{t('historyPage.clearConfirmTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>{t('historyPage.clearConfirmDescription')}</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel>{t('historyPage.cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleClearAll} disabled={isClearing}>
                            {isClearing ? t('saving') : t('historyPage.confirm')}
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
            {history.map((item) => {
                const { mode: linkMode, expression, result } = parseCalculation(item as CalcHistoryItem);
                return (
                    <Card key={item.id} className="overflow-hidden">
                        <div className="flex items-center">
                             <Link href={`/?mode=${linkMode}&expression=${expression}&result=${result}`} className="flex-grow">
                                <div className="p-4 hover:bg-muted/50 cursor-pointer">
                                    <p className="font-mono text-lg font-semibold">{(item as CalcHistoryItem).calculation}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {(item as CalcHistoryItem).createdAt ? format((item as CalcHistoryItem).createdAt.toDate(), 'PPpp') : '...'}
                                    </p>
                                </div>
                            </Link>
                            <div className="p-4">
                                <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)}>
                                    <Trash2 className="h-5 w-5 text-destructive/70" />
                                    <span className="sr-only">{t('historyPage.delete')}</span>
                                </Button>
                            </div>
                        </div>
                    </Card>
                )
            })}
        </div>
    )
}

// Zakat History
type ZakatHistoryItem = {
    id: string;
    assets: { gold: string; silver: string; cash: string; stocks: string; business: string; };
    nisab: string;
    totalAssets: number;
    zakatAmount: number;
    isEligible: boolean;
    createdAt: any;
}

function ZakatHistoryList() {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const { t } = useTranslation();
    const [isClearing, setIsClearing] = useState(false);

    const historyQuery = useMemo(() => {
        if (user && firestore) {
            return query(collection(firestore, 'users', user.uid, 'zakat-history'), orderBy('createdAt', 'desc'));
        }
        return null;
    }, [user, firestore]);
    
    const { data: history, loading } = useCollection(historyQuery);
    
    const handleDelete = async (id: string) => {
        if (!user || !firestore) return;
        try {
            await deleteDoc(doc(firestore, 'users', user.uid, 'zakat-history', id));
            toast({ title: t('historyPage.itemDeleted'), description: t('historyPage.itemDeletedDesc') });
        } catch (error) {
            toast({ variant: 'destructive', title: t('historyPage.deleteFailed'), description: t('historyPage.deleteFailedDesc') });
        }
    };

    const handleClearAll = async () => {
        if (!user || !firestore) return;
        setIsClearing(true);
        try {
            const historyRef = collection(firestore, 'users', user.uid, 'zakat-history');
            const batch = writeBatch(firestore);
            const snap = await getDocs(historyRef);
            snap.forEach(doc => batch.delete(doc.ref));
            await batch.commit();
            toast({ title: t('historyPage.historyCleared'), description: t('historyPage.historyClearedDesc') });
        } catch (error) {
            toast({ variant: 'destructive', title: t('historyPage.clearFailed'), description: t('historyPage.clearFailedDesc') });
        } finally {
            setIsClearing(false);
        }
    };
    
    const formatCurrency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'BDT' }).format(value);

    if (loading) {
        return <div className="space-y-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}</div>;
    }
    
    if (!history || history.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center text-center py-16">
                <History className="h-16 w-16 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">{t('historyPage.noHistory')}</h3>
            </div>
        );
    }
    
    return (
        <div className="space-y-4">
             <div className="flex justify-end">
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={isClearing}><Trash2 className="mr-2 h-4 w-4" />{t('historyPage.clearAll')}</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>{t('historyPage.clearConfirmTitle')}</AlertDialogTitle>
                            <AlertDialogDescription>{t('historyPage.clearConfirmDescription')}</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>{t('historyPage.cancel')}</AlertDialogCancel>
                            <AlertDialogAction onClick={handleClearAll} disabled={isClearing}>{isClearing ? t('saving') : t('historyPage.confirm')}</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
             <Accordion type="single" collapsible className="w-full">
                 {history.map((item) => {
                     const typedItem = item as ZakatHistoryItem;
                     return (
                         <AccordionItem value={typedItem.id} key={typedItem.id}>
                             <div className='flex items-center'>
                                 <AccordionTrigger className="flex-1">
                                     <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center w-full pr-4 gap-2 sm:gap-0">
                                         <div className="text-left">
                                             <p className="font-semibold">{t('zakatCal.totalZakatDue')}: {formatCurrency(typedItem.zakatAmount)}</p>
                                             <p className="text-sm text-muted-foreground">{format(typedItem.createdAt.toDate(), 'PPpp')}</p>
                                         </div>
                                         <div className={`text-sm font-medium ${typedItem.isEligible ? 'text-green-600' : 'text-yellow-600'}`}>
                                             {typedItem.isEligible ? t('zakatCal.eligibleTitle') : t('zakatCal.notEligibleTitle')}
                                         </div>
                                     </div>
                                 </AccordionTrigger>
                                 <Button variant="ghost" size="icon" onClick={() => handleDelete(typedItem.id)} className="ml-2 shrink-0">
                                     <Trash2 className="h-5 w-5 text-destructive/70" />
                                     <span className="sr-only">{t('historyPage.delete')}</span>
                                 </Button>
                             </div>
                             <AccordionContent>
                                 <div className="p-4 bg-muted/50 rounded-md space-y-2">
                                     {Object.entries(typedItem.assets).map(([key, value]) => (
                                         <div key={key} className="flex justify-between text-sm">
                                             <span className="text-muted-foreground">{t(`zakatCal.assets.${key}`)}</span>
                                             <span>{formatCurrency(parseFloat(value as string) || 0)}</span>
                                         </div>
                                     ))}
                                     <div className="flex justify-between text-sm font-medium pt-2 border-t">
                                         <span className="text-muted-foreground">{t('zakatCal.totalAssets')}</span>
                                         <span>{formatCurrency(typedItem.totalAssets)}</span>
                                     </div>
                                     <div className="flex justify-between text-sm">
                                         <span className="text-muted-foreground">{t('zakatCal.nisabThreshold')}</span>
                                         <span>{formatCurrency(parseFloat(typedItem.nisab) || 0)}</span>
                                     </div>
                                 </div>
                             </AccordionContent>
                         </AccordionItem>
                     )
                 })}
             </Accordion>
        </div>
    );
}

function HistoryPageContent() {
    const { t } = useTranslation();
    const searchParams = useSearchParams();
    const searchParamMode = searchParams.get('mode');
    const mode = VALID_HISTORY_MODES.includes(searchParamMode as CalculatorMode) ? searchParamMode as CalculatorMode : null;


    const titles = {
        standard: t('historyPage.standardTitle'),
        scientific: t('historyPage.scientificTitle'),
        zakat: t('historyPage.zakatTitle'),
    };
    const descriptions = {
        standard: t('historyPage.description'),
        scientific: t('historyPage.scientificDescription'),
        zakat: t('historyPage.zakatDescription'),
    };

    const title = mode ? titles[mode] : t('historyPage.title');
    const description = mode ? descriptions[mode] : '';
    
    const translatedCalculatorModes = {
        standard: { label: t('calculators.standard'), icon: Calculator },
        scientific: { label: t('calculators.scientific'), icon: FlaskConical },
        zakat: { label: t('calculators.zakat'), icon: HandCoins },
    };

    return (
        <SidebarProvider defaultOpen={true}>
            <Sidebar variant="sidebar" collapsible="icon">
                <SidebarHeader className="p-4">
                <Link href="/">
                    <h2 className="font-headline text-2xl font-semibold text-primary group-data-[collapsible=icon]:hidden">
                        {t('calcMaster')}
                    </h2>
                </Link>
                </SidebarHeader>
                <SidebarContent>
                    <SidebarMenu>
                        {Object.entries(translatedCalculatorModes).map(([key, value]) => (
                            <SidebarMenuItem key={key}>
                                <Link href={`/history?mode=${key}`}>
                                    <SidebarMenuButton
                                        isActive={key === mode}
                                        tooltip={{
                                            children: value.label,
                                            className: "font-body"
                                        }}
                                    >
                                        <value.icon />
                                        <span>{value.label}</span>
                                    </SidebarMenuButton>
                                </Link>
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </SidebarContent>
            </Sidebar>
            <SidebarInset className="flex flex-col">
                <AppHeader title={title} />
                <main className="flex-1 overflow-auto p-4 sm:p-6 md:p-8">
                    <div className="mx-auto max-w-4xl">
                        <Card>
                            <CardHeader>
                                <CardTitle>{title}</CardTitle>
                                {description && <CardDescription>{description}</CardDescription>}
                            </CardHeader>
                            <CardContent>
                                { (mode === 'standard' || mode === 'scientific') && <CalculationHistoryList mode={mode} /> }
                                { mode === 'zakat' && <ZakatHistoryList /> }
                                { !mode && <p>{t('historyPage.noModeSelected')}</p> }
                            </CardContent>
                        </Card>
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    )
}

export default function HistoryPage() {
    return (
        <Suspense fallback={<div className="flex h-screen w-full items-center justify-center">Loading...</div>}>
            <HistoryPageContent />
        </Suspense>
    )
}
