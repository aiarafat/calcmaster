'use client';

import { useState } from 'react';
import { useAuth } from '@/firebase';
import { sendPasswordResetEmail } from 'firebase/auth';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/lib/i18n/use-translation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

const forgotPasswordSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const auth = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [isSent, setIsSent] = useState(false);

  const { register, handleSubmit, getValues, formState: { errors, isSubmitting } } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    if (!auth) {
        toast({
            variant: 'destructive',
            title: t('error'),
            description: t('firebaseNotInitialized'),
        });
        return;
    }

    try {
      await sendPasswordResetEmail(auth, data.email);
      setIsSent(true);
      toast({
        title: t('forgotPassword.emailSentTitle'),
        description: t('forgotPassword.emailSentDesc').replace('{email}', data.email),
      });
    } catch (error: any) {
      let description = t('forgotPassword.emailSendFailed');
      if (error.code === 'auth/user-not-found') {
        description = t('userNotFound');
      }
      toast({
        variant: 'destructive',
        title: t('error'),
        description: description,
      });
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t('forgotPassword.title')}</CardTitle>
          <CardDescription>{t('forgotPassword.description')}</CardDescription>
        </CardHeader>
        {isSent ? (
            <CardContent>
                 <div className="text-center text-green-600">
                    <p>{t('forgotPassword.emailSentDesc').replace('{email}', getValues('email'))}</p>
                    <p className="mt-2 text-sm text-muted-foreground">{t('forgotPassword.checkYourInbox')}</p>
                </div>
            </CardContent>
        ) : (
            <form onSubmit={handleSubmit(onSubmit)}>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                    <Label htmlFor="email">{t('email')}</Label>
                    <Input id="email" type="email" placeholder="m@example.com" {...register('email')} />
                    {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-4">
                    <Button className="w-full" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? t('forgotPassword.sending') : t('forgotPassword.sendResetLink')}
                    </Button>
                </CardFooter>
            </form>
        )}
        <CardFooter>
            <Button variant="link" asChild className="w-full">
                <Link href="/">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    {t('forgotPassword.backToLogin')}
                </Link>
            </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
