import { useEffect,useState } from 'react';
import { useLibrary } from '@/hooks/useLibrary';
import { preloadApp,STARTUP_TASK_COUNT } from '@/services/startup';
export function useAppStartup() {
 const {loading,loadingError,retryLoading}=useLibrary();
 const [attempt,setAttempt]=useState(0),[completed,setCompleted]=useState(0),[modulesReady,setModulesReady]=useState(false),[error,setError]=useState(''),[label,setLabel]=useState('آماده‌سازی فضای مطالعه');
 useEffect(()=>{
  let active=true;setCompleted(0);setModulesReady(false);setError('');
  let timer:ReturnType<typeof setTimeout>;
  const delay=new Promise(resolve=>{timer=setTimeout(resolve,600);});
  void Promise.all([delay,preloadApp((count,status)=>{if(active){setCompleted(count);setLabel(status);}})])
   .then(()=>{if(active)setModulesReady(true);})
   .catch(reason=>{if(active)setError(reason instanceof Error?reason.message:'منابع همراه برنامه بارگذاری نشدند.');});
  return()=>{active=false;clearTimeout(timer);};
 },[attempt]);
 const retry=()=>{setError('');if(loadingError)void retryLoading().catch(reason=>setError(reason instanceof Error?reason.message:'باز کردن دوبارهٔ فضای ذخیره‌سازی ممکن نشد.'));setAttempt(value=>value+1);};
 const progress=Math.round((completed+(!loading&&!loadingError?1:0))/(STARTUP_TASK_COUNT+1)*100);
 return {ready:modulesReady&&!loading&&!loadingError,progress,error:error||loadingError,label:completed===STARTUP_TASK_COUNT?(loading?'باز کردن کتابخانهٔ دستگاه':'آمادهٔ مطالعه'):label,retry};
}
