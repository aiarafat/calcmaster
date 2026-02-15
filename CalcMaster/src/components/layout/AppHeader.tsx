'use client';
import { useSidebar } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Menu, History, Share2 } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { UserProfile } from './UserProfile';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useToast } from '@/hooks/use-toast';

type AppHeaderProps = {
  title: string;
  mode?: string;
}

export function AppHeader({ title, mode }: AppHeaderProps) {
  const { isMobile, toggleSidebar } = useSidebar();
  const { t } = useTranslation();
  const { toast } = useToast();
  
  const showHistoryButton = mode && ['standard', 'scientific', 'zakat'].includes(mode);
  const historyTooltipText = t(`historyPage.${mode}Title`);

  const handleShare = async () => {
    const shareData = {
      title: t('share.title'),
      text: t('share.text'),
      url: window.location.href, // Use full URL for better context
    };

    // Use Web Share API if available (mostly mobile)
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        // AbortError is triggered when the user cancels the share dialog.
        // We don't want to show an error for that.
        if (error instanceof Error && error.name !== 'AbortError') {
          console.error('Error with navigator.share:', error);
          toast({
            variant: 'destructive',
            title: t('error'),
            description: t('share.shareFailed'), // A generic share error
          });
        }
      }
    } else if (navigator.clipboard?.writeText) {
      // Fallback for desktop browsers: copy to clipboard
      try {
        await navigator.clipboard.writeText(shareData.url);
        toast({
          title: t('share.linkCopiedTitle'),
          description: t('share.linkCopiedDesc'),
        });
      } catch (err) {
        console.error('Failed to copy link:', err);
        toast({
          variant: 'destructive',
          title: t('error'),
          description: t('share.copyFailed'),
        });
      }
    } else {
      // Final fallback for older browsers that support neither
      toast({
        variant: 'destructive',
        title: t('error'),
        description: t('share.notSupported'),
      });
    }
  };

  return (
    <header className="flex h-14 items-center gap-4 border-b bg-background/90 px-4 lg:h-[60px] lg:px-6 sticky top-0 z-30 backdrop-blur-xl">
      {isMobile && (
        <Button
          variant="outline"
          size="icon"
          className="shrink-0"
          onClick={toggleSidebar}
        >
          <Menu className="h-5 w-5" />
          <span className="sr-only">Toggle navigation menu</span>
        </Button>
      )}
      <div className="flex-1">
        <h1 className="font-headline text-lg font-semibold md:text-2xl">
          {title}
        </h1>
      </div>
      <div className="flex items-center gap-2 md:gap-4">
        <Button variant="outline" size="icon" aria-label={t('share.buttonAriaLabel')} onClick={handleShare}>
          <Share2 className="h-5 w-5" />
        </Button>
        {showHistoryButton && (
           <Button asChild variant="outline" size="icon" aria-label={historyTooltipText}>
              <Link href={`/history?mode=${mode}`}>
                <History className="h-5 w-5" />
              </Link>
           </Button>
        )}
        <ThemeToggle />
        <UserProfile />
      </div>
    </header>
  );
}
