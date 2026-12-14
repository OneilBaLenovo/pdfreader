import { Link } from 'react-router-dom';
import { FolderSearch } from 'lucide-react';
export default function NotFound(){return <div className="page-shell"><section className="surface p-10 max-w-2xl"><FolderSearch size={36} className="text-primary mb-5"/><h1 className="text-2xl font-semibold">این صفحه پیدا نشد</h1><p className="text-muted-foreground mt-3">ممکن است نشانی نادرست باشد. سندهای شما تغییری نکرده‌اند.</p><Link className="secondary-button mt-6" to="/">بازگشت به خانه</Link></section></div>;}
