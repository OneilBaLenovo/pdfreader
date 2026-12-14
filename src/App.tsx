import { lazy,Suspense } from 'react';
import { Toaster } from 'sonner';
import { QueryClient,QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter,Route } from 'react-router-dom';
import LibraryProvider from '@/components/features/LibraryProvider';
import AppLayout from '@/components/layout/AppLayout';
import AnimatedRoutes from '@/components/layout/AnimatedRoutes';
import NotFound from '@/pages/NotFound';
import { PAGE_LOADERS } from '@/constants/appModules';
import StartupGate from '@/components/features/StartupGate';
import LoadingScreen from '@/components/features/LoadingScreen';
const Home=lazy(PAGE_LOADERS.home);
const Library=lazy(PAGE_LOADERS.library);
const Browse=lazy(PAGE_LOADERS.browse);
const Bookmarks=lazy(PAGE_LOADERS.bookmarks);
const Settings=lazy(PAGE_LOADERS.settings);
const Reader=lazy(PAGE_LOADERS.reader);
const client=new QueryClient({defaultOptions:{queries:{retry:1,refetchOnWindowFocus:false}}});
export default function App(){return <QueryClientProvider client={client}><BrowserRouter><LibraryProvider><StartupGate><AppLayout><Suspense fallback={<LoadingScreen progress={100} label="فضای مطالعهٔ شما آماده است"/>}><AnimatedRoutes><Route path="/" element={<Home/>}/><Route path="/library" element={<Library/>}/><Route path="/browse" element={<Browse/>}/><Route path="/bookmarks" element={<Bookmarks/>}/><Route path="/settings" element={<Settings/>}/><Route path="/reader/:id" element={<Reader/>}/><Route path="*" element={<NotFound/>}/></AnimatedRoutes></Suspense></AppLayout></StartupGate><Toaster dir="rtl" position="top-center" closeButton toastOptions={{className:'surface',style:{background:'hsl(var(--card))',color:'hsl(var(--foreground))',borderColor:'hsl(var(--border))',fontFamily:'"Vazirmatn Variable", Tahoma, sans-serif'}}}/></LibraryProvider></BrowserRouter></QueryClientProvider>;}
