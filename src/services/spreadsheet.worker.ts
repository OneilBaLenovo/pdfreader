/// <reference lib="webworker" />
import * as XLSX from '@/lib/spreadsheet';
self.onmessage=async(event:MessageEvent<ArrayBuffer>)=>{const result=await Promise.resolve().then(()=>{const workbook=XLSX.read(event.data,{type:'array',cellStyles:true,cellNF:true,sheetRows:100000});let count=0;for(const sheet of Object.values(workbook.Sheets)){count+=Object.keys(sheet).length;if(count>1000000)throw new Error('تعداد سلول‌های جدول از محدودیت یک میلیون بیشتر است.');}return workbook;}).then(workbook=>({workbook})).catch(error=>({error:String(error)}));self.postMessage(result);};
