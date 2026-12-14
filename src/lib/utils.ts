import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export const cn = (...inputs:ClassValue[])=>twMerge(clsx(inputs));
export function formatBytes(size:number){const i=size>0?Math.max(0,Math.min(Math.floor(Math.log(size)/Math.log(1024)),3)):0;return `${new Intl.NumberFormat('fa-IR',{maximumFractionDigits:i?1:0}).format(size/1024**i)} ${['بایت','کیلوبایت','مگابایت','گیگابایت'][i]}`;} 
export const formatDate=(date:number)=>new Intl.DateTimeFormat('fa-IR',{month:'short',day:'numeric',year:'numeric'}).format(date);
