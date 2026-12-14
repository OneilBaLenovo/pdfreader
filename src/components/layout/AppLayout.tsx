import { NavLink,useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import appIcon from '@/assets/app-icon.png';
import { Home,FolderOpen,Compass,Bookmark,Settings,ShieldCheck } from 'lucide-react';
import { useAndroidBack } from '@/hooks/useAndroidBack';
import { useLibrary } from '@/hooks/useLibrary';
import { cn } from '@/lib/utils';
const ITEMS=[{path:'/',label:'خانه',Icon:Home},{path:'/library',label:'کتابخانه',Icon:FolderOpen},{path:'/browse',label:'مرور فایل‌ها',Icon:Compass},{path:'/bookmarks',label:'نشانک‌ها',Icon:Bookmark},{path:'/settings',label:'تنظیمات',Icon:Settings}];
interface Props { children:ReactNode; }
export default function AppLayout({children}:Props){
 const {pathname}=useLocation(),{busy}=useLibrary();useAndroidBack();const reader=pathname.startsWith('/reader/');
 return <div className="min-h-screen min-w-0">{!reader&&<><aside className="desktop-sidebar hidden lg:flex fixed inset-y-0 right-0 w-56 bg-card border-l flex-col px-5 py-8 overflow-y-auto"><NavLink to="/" className="flex items-center gap-3 px-2 mb-12"><img src={appIcon} alt="" className="w-11 h-11 rounded-xl"/><span className="text-xl font-bold tracking-tight">Docura</span></NavLink><span className="caption uppercase tracking-widest text-[11px] px-4 mb-3">فضای مطالعهٔ شما</span><nav className="space-y-2">{ITEMS.map(({path,label,Icon})=><NavLink key={path} end to={path} className={({isActive})=>cn('flex items-center gap-3 rounded-xl px-4 py-3 font-medium text-sm min-h-12 hover:bg-secondary',isActive?'bg-brand-soft text-primary':'text-muted-foreground')}><Icon size={20}/>{label}</NavLink>)}</nav><div className="mt-auto px-3"><ShieldCheck className="text-primary mb-3" size={22}/><p className="text-sm font-semibold">برای مطالعهٔ آفلاین.</p><p className="caption mt-1">فایل‌های شما، فقط برای شما.<br/>بدون حساب. بدون بارگذاری.</p><p className="text-xs text-muted-foreground mt-6">Docura · نسخهٔ ۱.۰.۰</p></div></aside><nav aria-label="منوی اصلی" className="mobile-nav lg:hidden fixed bottom-0 inset-x-0 bg-card border-t z-40 grid grid-cols-5 px-2 pt-2 pb-[max(8px,env(safe-area-inset-bottom))]">{ITEMS.map(({path,label,Icon})=><NavLink key={path} end to={path} className={({isActive})=>cn('flex flex-col items-center justify-center gap-1 min-h-14 rounded-xl text-[11px] font-medium',isActive?'text-primary bg-brand-soft':'text-muted-foreground')}><Icon size={21}/>{label}</NavLink>)}</nav></>}
 <main className={cn('min-w-0',!reader&&'lg:mr-56')}>{children}</main>{busy&&<div role="status" className="import-status fixed left-1/2 -translate-x-1/2 z-50 surface px-5 py-3 text-sm max-w-[calc(100%-32px)] w-max text-center">در حال خواندن فایل‌های انتخاب‌شده روی دستگاه…</div>}</div>;
}
