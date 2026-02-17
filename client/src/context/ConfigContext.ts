import { createContext } from 'react';
import type { TConfigContextValue } from '../types';

export const ConfigContext = createContext<TConfigContextValue | null>(null);
