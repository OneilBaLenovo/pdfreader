import * as Dialog from '@radix-ui/react-dialog';
import { X,AlertCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
const schema=z.object({name:z.string().trim().min(1,'یک نام وارد کنید.').max(200,'نام باید حداکثر ۲۰۰ نویسه باشد.')});
interface Props { title:string; initial?:string; open:boolean; onClose:()=>void; onSave:(name:string)=>Promise<void>; }
export default function NameDialog({title,initial='',open,onClose,onSave}:Props){
 const {register,handleSubmit,formState:{errors,isSubmitting}}=useForm<z.infer<typeof schema>>({resolver:zodResolver(schema),values:{name:initial}});
 return <Dialog.Root open={open} onOpenChange={value=>!value&&!isSubmitting&&onClose()}><Dialog.Portal><Dialog.Overlay className="dialog-overlay"/><Dialog.Content className="dialog-content" onEscapeKeyDown={event=>{if(isSubmitting)event.preventDefault();}} onPointerDownOutside={event=>{if(isSubmitting)event.preventDefault();}}><div className="flex justify-between items-start gap-3"><Dialog.Title className="text-xl font-semibold">{title}</Dialog.Title><Dialog.Close className="icon-button shrink-0" disabled={isSubmitting} aria-label="بستن"><X size={20}/></Dialog.Close></div><Dialog.Description className="caption mb-5">این تغییر فقط در کتابخانه انجام می‌شود، نه در فایل اصلی.</Dialog.Description><form onSubmit={handleSubmit(values=>onSave(values.name).then(onClose).catch(error=>toast.error(String(error))))}><label htmlFor="entry-name" className="block text-sm font-medium mb-2">نام</label><input id="entry-name" className="field" autoFocus {...register('name')}/>{errors.name&&<p className="text-destructive text-sm flex gap-2 mt-2"><AlertCircle size={16}/>{errors.name.message}</p>}<div className="flex flex-wrap justify-end gap-3 mt-6"><Dialog.Close className="secondary-button" type="button" disabled={isSubmitting}>انصراف</Dialog.Close><button className="primary-button" disabled={isSubmitting}>ذخیره</button></div></form></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
