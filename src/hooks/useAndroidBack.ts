import { useEffect } from 'react';
import { useLocation,useNavigate } from 'react-router-dom';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { NATIVE_BACK_EVENT } from '@/constants/nativeEvents';
import { isNative } from '@/services/storage';
export function useAndroidBack(){
 const {pathname}=useLocation(),navigate=useNavigate();
 useEffect(()=>{
  if(!isNative()||!Capacitor.isPluginAvailable('App'))return;
  const listener=App.addListener('backButton',()=>{
   if(document.querySelector('[role="dialog"],[role="menu"]')){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return;}
   if(document.fullscreenElement){void document.exitFullscreen().catch(error=>console.warn('[Docura] Could not close fullscreen',error));return;}
   if(!document.dispatchEvent(new Event(NATIVE_BACK_EVENT,{cancelable:true})))return;
   if(pathname!=='/')navigate(pathname.startsWith('/reader/')?'/library':'/');else void App.exitApp();
  });
  return()=>{void listener.then(handle=>handle.remove()).catch(error=>console.warn('[Docura] Native Back listener unavailable',error));};
 },[pathname,navigate]);
}
