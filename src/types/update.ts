export interface UpdateEntry {
  id: string;
  date: string;
  title: string;
  summary: string;
  addedPinIds: number[];
  highlights?: string[];
}
