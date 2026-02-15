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
import { Button } from '@/components/ui/button';
import {
  Calculator,
  FlaskConical,
  Cake,
  HandCoins,
  Banknote,
  Image as ImageIcon,
  Languages,
} from 'lucide-react';
import { useUser, useAuth, useFirestore, type AppUser } from '@/firebase';
import { updateProfile } from 'firebase/auth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useRef, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Skeleton } from '@/components/ui/skeleton';
import { AppHeader } from '@/components/layout/AppHeader';
import { useTranslation } from '@/lib/i18n/use-translation';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const profileSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters' }),
  phoneNumber: z.string().optional(),
});
type ProfileFormData = z.infer<typeof profileSchema>;


function ProfileForm() {
    const { user, loading } = useUser();
    const auth = useAuth();
    const firestore = useFirestore();
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);
    const { t } = useTranslation();

    const { register, handleSubmit, reset, formState: { errors, isSubmitting, isDirty } } = useForm<ProfileFormData>({
        resolver: zodResolver(profileSchema),
        defaultValues: {
            name: '',
            phoneNumber: '',
        }
    });

    useEffect(() => {
        if (user) {
            reset({
                name: user.displayName || '',
                phoneNumber: user.phoneNumber || '',
            });
        }
    }, [user, reset]);


    const handleAvatarClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !user || !auth?.currentUser || !firestore) return;

        setIsUploading(true);
        try {
            const storage = getStorage();
            const storageRef = ref(storage, `avatars/${user.uid}/profile.jpg`);
            const snapshot = await uploadBytes(storageRef, file);
            const downloadURL = await getDownloadURL(snapshot.ref);

            await updateProfile(auth.currentUser, { photoURL: downloadURL });
            await auth.currentUser.reload(); // Force reload of auth user

            const userDocRef = doc(firestore, 'users', user.uid);
            const photoData = { photoURL: downloadURL };
            updateDoc(userDocRef, photoData)
                .catch((serverError) => {
                    const permissionError = new FirestorePermissionError({
                        path: userDocRef.path,
                        operation: 'update',
                        requestResourceData: photoData,
                    });
                    errorEmitter.emit('permission-error', permissionError);
                });
            
            toast({ title: t('profilePicUpdated'), description: t('profilePicUpdatedDesc') });
        } catch (error: any) {
            console.error("Profile picture upload error:", error);
            toast({ variant: 'destructive', title: t('uploadFailed'), description: error.message });
        } finally {
            setIsUploading(false);
        }
    };

    const onSubmit = (data: ProfileFormData) => {
        if (!auth?.currentUser || !firestore || !user) return;
        
        const promises = [];

        if (auth.currentUser.displayName !== data.name) {
            promises.push(
                updateProfile(auth.currentUser, { displayName: data.name })
                    .then(() => auth.currentUser?.reload()) // Reload after update
                    .catch(error => {
                        toast({ variant: 'destructive', title: t('updateFailed'), description: error.message });
                        throw error; // Propagate error to stop Promise.all
                    })
            );
        }

        const userDocRef = doc(firestore, 'users', user.uid);
        const userData = {
            name: data.name,
            phoneNumber: data.phoneNumber,
        };

        promises.push(
            updateDoc(userDocRef, userData)
                .catch((serverError) => {
                    const permissionError = new FirestorePermissionError({
                      path: userDocRef.path,
                      operation: 'update',
                      requestResourceData: userData,
                    });
                    errorEmitter.emit('permission-error', permissionError);
                    throw serverError; // Propagate error
                })
        );

        Promise.all(promises)
            .then(() => {
                toast({ title: t('profileUpdated'), description: t('profileUpdatedDesc') });
                reset(data, { keepValues: true, keepDirty: false }); 
            })
            .catch(() => {
                // Errors are already toasted inside the individual catch blocks
            });
    };
    
    if (loading) {
        return <Skeleton className="h-96 w-full" />
    }

    if (!user) return null;

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <Card>
                <CardHeader>
                    <CardTitle>{t('accountInformation')}</CardTitle>
                    <CardDescription>{t('updateYourPersonalDetails')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                        <div className="relative">
                            <Avatar className="h-20 w-20 cursor-pointer" onClick={handleAvatarClick}>
                                <AvatarImage src={user.photoURL || ''} />
                                <AvatarFallback>{user.displayName?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="absolute bottom-0 right-0 rounded-full h-7 w-7"
                                onClick={handleAvatarClick}
                                disabled={isUploading}
                                aria-label={t('uploadPhoto')}
                            >
                                {isUploading ? <Skeleton className="h-4 w-4 rounded-full" /> : <ImageIcon className="h-4 w-4" />}
                            </Button>
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                accept="image/png, image/jpeg"
                                className="hidden"
                            />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold">{user.displayName}</h3>
                            <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="name">{t('name')}</Label>
                        <Input id="name" {...register('name')} placeholder={t('namePlaceholder')} />
                        {errors.name && <p className="text-xs text-destructive">{t('nameMinChar')}</p>}
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="phoneNumber">{t('phoneNumberOptional')}</Label>
                        <Input id="phoneNumber" type="tel" {...register('phoneNumber')} placeholder={t('phoneNumberPlaceholder')}/>
                        {errors.phoneNumber && <p className="text-xs text-destructive">{errors.phoneNumber.message}</p>}
                    </div>
                </CardContent>
                <CardFooter>
                     <Button type="submit" disabled={isSubmitting || !isDirty || isUploading}>
                        {isSubmitting ? t('saving') : t('saveChanges')}
                    </Button>
                </CardFooter>
            </Card>
        </form>
    );
}

function LanguageSettings() {
    const { user, loading } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const { t, lang } = useTranslation();
    
    const handleLanguageChange = (newLang: string) => {
        if (!user || !firestore || newLang === lang) return;

        const userDocRef = doc(firestore, 'users', user.uid);
        const langData = { language: newLang };
        updateDoc(userDocRef, langData)
          .then(() => {
            toast({ title: t('languageUpdated'), description: t('languageUpdatedDesc') });
          })
          .catch((error) => {
            const permissionError = new FirestorePermissionError({
              path: userDocRef.path,
              operation: 'update',
              requestResourceData: langData,
            });
            errorEmitter.emit('permission-error', permissionError);
          });
    };
    
    if (loading) {
        return <Skeleton className="h-48 w-full" />
    }

    if (!user) return null;

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Languages /> {t('languageSettings')}</CardTitle>
                <CardDescription>{t('chooseYourLanguage')}</CardDescription>
            </CardHeader>
            <CardContent>
                <RadioGroup value={lang} onValueChange={handleLanguageChange}>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="en" id="lang-en" />
                        <Label htmlFor="lang-en">{t('english')}</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="bn" id="lang-bn" />
                        <Label htmlFor="lang-bn">{t('bengali')}</Label>
                    </div>
                </RadioGroup>
            </CardContent>
        </Card>
    )
}

export default function AccountPage() {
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
            <AppHeader title={t('account')} />
            <main className="flex-1 overflow-auto p-4 sm:p-6 md:p-8">
                <div className="mx-auto max-w-2xl space-y-6">
                    <ProfileForm />
                    <LanguageSettings />
                </div>
            </main>
        </SidebarInset>
        </SidebarProvider>
    )
}
