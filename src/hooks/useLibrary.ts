import { createContext,useContext } from 'react';
import type { LibraryContextValue } from '@/types/library';
export const LibraryContext=createContext<LibraryContextValue|null>(null);
export function useLibrary(){const value=useContext(LibraryContext);if(!value)throw new Error('Library provider is missing.');return value;}
