export const persianNumber=(value:number)=>new Intl.NumberFormat('fa-IR').format(value);
export function locationLabel(label?:string) {
 if(!label)return '';
 return label.replace(/^Page (\d+) of (\d+|…)/,(_,page,total)=>`صفحهٔ ${persianNumber(Number(page))} از ${total==='…'?total:persianNumber(Number(total))}`)
  .replace(/^Slide (\d+) of (\d+)/,(_,page,total)=>`اسلاید ${persianNumber(Number(page))} از ${persianNumber(Number(total))}`)
  .replace(/^Chapter page (\d+) of (\d+)/,(_,page,total)=>`صفحهٔ ${persianNumber(Number(page))} از ${persianNumber(Number(total))} در فصل`)
  .replace(/^Reading position/,'موقعیت مطالعه').replace(/^Sheet:/,'برگه:').replace(/ · row /,' · ردیف ')
  .replace(/^Chapter:/,'فصل:').replace(/^Image$/,'تصویر').replace(/^Media playback$/,'پخش رسانه');
}
