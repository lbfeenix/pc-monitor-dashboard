import { createContext } from 'react';
import type { THistoryContextValue } from '../types';

export const HistoryContext = createContext<THistoryContextValue | null>(null);
