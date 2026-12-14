import { useParams } from 'react-router-dom';
import Reader from '@/pages/Reader';
import { useLibrary } from '@/hooks/useLibrary';
import LoadingScreen from '@/components/features/LoadingScreen';
export default function ReaderRoute(){const {id}=useParams(),{loading}=useLibrary();return loading?<LoadingScreen label="باز کردن کتابخانهٔ دستگاه"/>:<Reader key={id}/>;}
