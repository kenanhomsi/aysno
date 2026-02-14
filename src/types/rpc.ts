import type { Contact, Quote } from './database';

export type SearchContactsCountRpcResponse = number | null;

export type SearchContactsPageRpcResponse = Contact[];

export type SearchQuotesCountRpcResponse = number | null;

export type SearchQuotesPageRpcResponse = Quote[];

export interface GetDashboardStatsRpcResponse {
  companies: number;
  contacts: number;
  quotes: number;
  acceptedQuotes: number;
}
