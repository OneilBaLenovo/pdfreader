import { useEffect,useState,type ReactNode } from 'react';
import { useAppStartup } from '@/hooks/useAppStartup';
import LoadingScreen from '@/components/features/LoadingScreen';
interface Props { children:ReactNode; }
export default function StartupGate({children}:Props) {
 const {ready,progress,label,error,retry}=useAppStartup();
 const [opened,setOpened]=useState(false);
 useEffect(()=>{if(ready)setOpened(true);},[ready]);
 // Later background library refreshes must not unmount the user's reader.
 return opened||ready?<>{children}</>:<LoadingScreen progress={progress} label={label} error={error} onRetry={retry}/>;
}
