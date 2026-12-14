const EXTENSION_MIME:Record<string,string>={zip:'application/zip',pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',xls:'application/vnd.ms-excel',csv:'text/csv',epub:'application/epub+zip',txt:'text/plain',md:'text/markdown',html:'text/html',htm:'text/html',json:'application/json',xml:'application/xml',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',bmp:'image/bmp',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',mp4:'video/mp4',webm:'video/webm'};
export function mimeFromFilename(name:string) {
 return EXTENSION_MIME[name.split('.').pop()?.toLowerCase()||''];
}
export function acceptToMimeTypes(accept:string) {
 if(!accept)return undefined;
 const types=accept.split(',').map(value=>value.trim()).map(value=>value.startsWith('.')?EXTENSION_MIME[value.slice(1).toLowerCase()]:value).filter((value):value is string=>!!value);
 return types.length?[...new Set([...types,'application/octet-stream'])]:undefined;
}
