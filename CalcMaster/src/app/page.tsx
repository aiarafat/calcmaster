'use client';

import { useState, Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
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
import { useUser, useAuth, useFirestore } from '@/firebase';
import { GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, sendPasswordResetEmail } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';

import StandardCalculator from '@/components/calculators/standard-calculator';
import ScientificCalculator from '@/components/calculators/scientific-calculator';
import AgeCalculator from '@/components/calculators/age-calculator';
import ZakatCalculator from '@/components/calculators/zakat-calculator';
import MfsCalculator from '@/components/calculators/mfs-calculator';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/lib/i18n/use-translation';
import Link from 'next/link';

type CalculatorMode = 'standard' | 'scientific' | 'age' | 'zakat' | 'mfs';


const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(1, { message: 'Password is required' }),
});

type LoginFormData = z.infer<typeof loginSchema>;

function LoginForm() {
  const auth = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    if (!auth) return;
    try {
      await signInWithEmailAndPassword(auth, data.email, data.password);
    } catch (error: any) {
      let description = error.message || 'An unexpected error occurred.';
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
        description = 'Invalid email or password. Please try again.';
      } else if (error.code === 'auth/configuration-not-found') {
        description = 'Firebase configuration is missing or invalid. Please check your `src/firebase/config.ts` file and ensure the Email/Password provider is enabled in your Firebase console.';
      }
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: description,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">{t('email')}</Label>
          <Input id="email" type="email" placeholder="m@example.com" {...register('email')} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
             <Button
                asChild
                variant="link"
                className="h-auto p-0 text-xs"
              >
                <Link href="/forgot-password">
                  {t('forgotPassword.link')}
                </Link>
              </Button>
          </div>
          <Input id="password" type="password" {...register('password')} />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-4">
        <Button className="w-full" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Signing In...' : 'Sign In'}
        </Button>
      </CardFooter>
    </form>
  );
}


const signupSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters' }),
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

type SignupFormData = z.infer<typeof signupSchema>;

function SignUpForm() {
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (data: SignupFormData) => {
    if (!auth || !firestore) return;
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const user = userCredential.user;
      
      await updateProfile(user, { displayName: data.name });

      const userDocRef = doc(firestore, 'users', user.uid);
      const userData = {
        name: data.name,
        email: data.email,
        photoURL: user.photoURL,
        language: 'en',
        createdAt: serverTimestamp(),
        lastLogin: serverTimestamp(),
      };
      
      setDoc(userDocRef, userData)
        .catch((serverError) => {
            const permissionError = new FirestorePermissionError({
              path: userDocRef.path,
              operation: 'create',
              requestResourceData: userData,
            });
            errorEmitter.emit('permission-error', permissionError);
        });
      
    } catch (error: any) {
      let description = error.message || 'An unexpected error occurred.';
      if (error.code === 'auth/configuration-not-found') {
        description = 'Firebase configuration is missing or invalid. Please check your `src/firebase/config.ts` file and ensure the Email/Password provider is enabled in your Firebase console.';
      } else if (error.code === 'auth/email-already-in-use') {
        description = 'This email address is already in use by another account.';
      }
      toast({
        variant: 'destructive',
        title: 'Sign Up Failed',
        description: description,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" placeholder="John Doe" {...register('name')} />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="signup-email">Email</Label>
          <Input id="signup-email" type="email" placeholder="m@example.com" {...register('email')} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="signup-password">Password</Label>
          <Input id="signup-password" type="password" {...register('password')} />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>
      </CardContent>
      <CardFooter>
        <Button className="w-full" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating Account...' : 'Create Account'}
        </Button>
      </CardFooter>
    </form>
  );
}


function AuthPage() {
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const handleGoogleSignIn = async () => {
    if (!auth || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Firebase not initialized.' });
      return;
    }
    const provider = new GoogleAuthProvider();
    try {
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;
      const userDocRef = doc(firestore, 'users', user.uid);
      const userData = {
        name: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
        language: 'en',
        lastLogin: serverTimestamp(),
      };
      
      setDoc(userDocRef, userData, { merge: true })
        .catch((serverError) => {
            const permissionError = new FirestorePermissionError({
              path: userDocRef.path,
              operation: 'update',
              requestResourceData: userData,
            });
            errorEmitter.emit('permission-error', permissionError);
        });

    } catch (error: any) {
      let description = error.message || 'An unexpected error occurred.';
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        return; // Don't show a toast for these common scenarios
      }
       if (error.code === 'auth/configuration-not-found') {
        description = 'Firebase configuration is missing or invalid. Please check your `src/firebase/config.ts` file and ensure the Google provider is enabled in your Firebase console.';
      }
      toast({
        variant: 'destructive',
        title: 'Google Sign-In Failed',
        description: description,
      });
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <Tabs defaultValue="login" className="w-full max-w-md">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="login">Login</TabsTrigger>
          <TabsTrigger value="signup">Sign Up</TabsTrigger>
        </TabsList>
        <TabsContent value="login">
          <Card>
            <CardHeader>
              <CardTitle>Login</CardTitle>
              <CardDescription>Access your account to see your calculation history.</CardDescription>
            </CardHeader>
            <LoginForm />
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>
            <CardFooter>
               <Button variant="outline" className="w-full" onClick={handleGoogleSignIn}>Continue with Google</Button>
            </CardFooter>
          </Card>
        </TabsContent>
        <TabsContent value="signup">
          <Card>
            <CardHeader>
              <CardTitle>Sign Up</CardTitle>
              <CardDescription>Create an account to save your calculations.</CardDescription>
            </CardHeader>
            <SignUpForm />
             <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or sign up with</span>
              </div>
            </div>
            <CardFooter>
               <Button variant="outline" className="w-full" onClick={handleGoogleSignIn}>Sign up with Google</Button>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}


function CalculatorApp() {
  const [mode, setMode] = useState<CalculatorMode>('standard');
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const [initialData, setInitialData] = useState<any>(null);

  useEffect(() => {
    const modeParam = searchParams.get('mode');
    const resultParam = searchParams.get('result');
    const expressionParam = searchParams.get('expression');

    if (modeParam) {
      setMode(modeParam as CalculatorMode);
    }
    if (resultParam || expressionParam) {
      setInitialData({ result: resultParam, expression: expressionParam });
    }
  }, [searchParams]);

  const calculatorModes = {
    standard: {
      label: t('calculators.standard'),
      icon: Calculator,
      component: StandardCalculator,
    },
    scientific: {
      label: t('calculators.scientific'),
      icon: FlaskConical,
      component: ScientificCalculator,
    },
    age: {
      label: t('calculators.age'),
      icon: Cake,
      component: AgeCalculator,
    },
    zakat: {
      label: t('calculators.zakat'),
      icon: HandCoins,
      component: ZakatCalculator,
    },
    mfs: {
      label: t('calculators.mfs'),
      icon: Banknote,
      component: MfsCalculator,
    },
  };
  
  const ActiveCalculator = calculatorModes[mode].component;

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
            {Object.entries(calculatorModes).map(([key, value]) => (
                <SidebarMenuItem key={key}>
                    <SidebarMenuButton
                        onClick={() => setMode(key as CalculatorMode)}
                        isActive={mode === key}
                        tooltip={{
                            children: value.label,
                            className: "font-body"
                        }}
                    >
                        <value.icon />
                        <span>{value.label}</span>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset className="flex flex-col">
        <AppHeader title={calculatorModes[mode].label} mode={mode} />
        <main className="flex-1 overflow-auto p-4 sm:p-6 md:p-8">
          <div className="mx-auto max-w-4xl">
            <div
              key={mode}
              className="animate-in fade-in-50 duration-500"
            >
              <ActiveCalculator initialData={initialData}/>
            </div>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

function PageContent() {
  const { user, loading } = useUser();

  if (loading) {
    return <div className="flex h-screen w-full items-center justify-center">Loading...</div>
  }

  return (
    <>
      <FirebaseErrorListener />
      {user ? <CalculatorApp /> : <AuthPage />}
    </>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="flex h-screen w-full items-center justify-center">Loading...</div>}>
      <PageContent />
    </Suspense>
  )
}
