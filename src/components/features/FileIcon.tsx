import { File } from 'lucide-react';
import type { ReaderKind } from '@/types/document';
interface Props { kind:ReaderKind; extension:string; }
export default function FileIcon({kind,extension}:Props){return <span className="file-icon" data-kind={kind} aria-hidden="true"><File/><span><b>{extension.slice(0,5).toUpperCase()||'FILE'}</b></span></span>;}
