import { useState } from 'react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { MoreHorizontal,Star,Pencil,Trash2,FolderInput,MinusCircle,ChevronDown,Check } from 'lucide-react';
import { useLibrary } from '@/hooks/useLibrary';
import { cn } from '@/lib/utils';
import type { DocumentRecord } from '@/types/document';
import NameDialog from '@/components/features/NameDialog';
import ConfirmDialog from '@/components/features/ConfirmDialog';
interface Props { document:DocumentRecord; }
export default function DocumentMenu({document:record}:Props){
 const {update,removeDocument,folders}=useLibrary(),[dialog,setDialog]=useState(''),[foldersOpen,setFoldersOpen]=useState(false);
 // The folder list opens inside the same menu instead of as a side flyout, so it can never run off a narrow screen.
 return <><Dropdown.Root dir="rtl" onOpenChange={open=>{if(!open)setFoldersOpen(false);}}><Dropdown.Trigger className="icon-button" aria-label={`گزینه‌های ${record.name}`}><MoreHorizontal size={21}/></Dropdown.Trigger><Dropdown.Portal><Dropdown.Content className="menu-content" align="end" sideOffset={6} collisionPadding={16}>
  <Dropdown.Item className="menu-item" onSelect={()=>void update(record.id,{favorite:!record.favorite})}><Star size={17}/>{record.favorite?'حذف از علاقه‌مندی‌ها':'افزودن به علاقه‌مندی‌ها'}</Dropdown.Item>
  <Dropdown.Item className="menu-item" onSelect={()=>setDialog('rename')}><Pencil size={17}/>تغییر نام</Dropdown.Item>
  <Dropdown.Item className="menu-item" aria-expanded={foldersOpen} onSelect={event=>{event.preventDefault();setFoldersOpen(open=>!open);}}><FolderInput size={17}/>انتقال به پوشه<ChevronDown size={16} className={cn('ms-auto shrink-0 transition-transform duration-200',foldersOpen&&'rotate-180')}/></Dropdown.Item>
  {foldersOpen&&<div role="group" aria-label="پوشه‌ها" className="ms-4 my-0.5 ps-1 border-s">
   <Dropdown.Item className="menu-item" onSelect={()=>void update(record.id,{folder:undefined})}><span className="min-w-0 flex-1">بدون پوشه</span>{!record.folder&&<Check size={16} className="shrink-0 text-primary"/>}</Dropdown.Item>
   {folders.map(folder=><Dropdown.Item className="menu-item" key={folder.id} onSelect={()=>void update(record.id,{folder:folder.id})}><span className="min-w-0 flex-1">{folder.name}</span>{record.folder===folder.id&&<Check size={16} className="shrink-0 text-primary"/>}</Dropdown.Item>)}
   {!folders.length&&<p className="caption text-xs px-3 py-2">هنوز پوشه‌ای ساخته نشده است.</p>}
  </div>}
  <Dropdown.Separator className="border-t my-1"/><Dropdown.Item className="menu-item" onSelect={()=>setDialog('remove')}><MinusCircle size={17}/>حذف از کتابخانه</Dropdown.Item><Dropdown.Item className="menu-item text-destructive" onSelect={()=>setDialog('delete')}><Trash2 size={17}/>حذف نسخهٔ برنامه</Dropdown.Item>
 </Dropdown.Content></Dropdown.Portal></Dropdown.Root>
 <NameDialog open={dialog==='rename'} title="تغییر نام در کتابخانه" initial={record.name} onClose={()=>setDialog('')} onSave={name=>update(record.id,{name})}/>
 <ConfirmDialog open={dialog==='delete'||dialog==='remove'} title={dialog==='delete'?'نسخهٔ برنامه حذف شود؟':'از کتابخانه حذف شود؟'} description={dialog==='delete'?`نسخهٔ «${record.name}» در Docura و نشانک‌هایش حذف می‌شوند. فایل اصلی دستگاه هرگز حذف نمی‌شود.`:'نسخهٔ برنامه و نشانک‌ها باقی می‌مانند. بازیابی از بخش «تنظیمات ← مدیریت فایل‌های افزوده‌شده» ممکن است.'} action={dialog==='delete'?'حذف نسخه':'حذف از کتابخانه'} onClose={()=>setDialog('')} onConfirm={()=>removeDocument(record,dialog==='delete')}/></>;
}
