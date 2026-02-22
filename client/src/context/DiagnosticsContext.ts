import { createContext } from 'react';
import type { TDiagnosticsContextValue } from '../types';

export const DiagnosticsContext = createContext<TDiagnosticsContextValue | null>(null);
