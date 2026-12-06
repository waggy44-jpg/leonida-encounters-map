import updatesRaw from './updates.json';
import type { UpdateEntry } from '../types/update';

export const UPDATE_LOG: UpdateEntry[] = updatesRaw as UpdateEntry[];
