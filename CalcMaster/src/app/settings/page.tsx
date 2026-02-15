'use client';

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
} from 'lucide-react';
import Link from 'next/link';
import { AppHeader } from '@/components/layout/AppHeader';
import { useTranslation } from '@/lib/i18n/use-translation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default function SettingsPage() {
    const { t } = useTranslation();

    const translatedCalculatorModes = {
      standard: { label: t('calculators.standard'), icon: Calculator },
      scientific: { label: t('calculators.scientific'), icon: FlaskConical },
      age: { label: t('calculators.age'), icon: Cake },
      zakat: { label: t('calculators.zakat'), icon: HandCoins },
      mfs: { label: t('calculators.mfs'), icon: Banknote },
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
                    <Link href="/">
                      <SidebarMenuButton
                        isActive={false} // none are active on this page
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
            <AppHeader title={t('settings')} />
            <main className="flex-1 overflow-auto p-4 sm:p-6 md:p-8">
                <div className="mx-auto max-w-4xl">
                    <Card>
                        <CardHeader>
                            <CardTitle>{t('settingsPage.title')}</CardTitle>
                            <CardDescription>{t('settingsPage.description')}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p>{t('settingsPage.comingSoon')}</p>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </SidebarInset>
        </SidebarProvider>
    )
}
