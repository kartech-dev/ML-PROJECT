import { FrappeInvoice, FrappeCustomer, FrappeSalesOrder } from './erpClient';
export interface SearchDocument {
    erpId: string;
    type: 'invoice' | 'customer' | 'order';
    title: string;
    text: string;
    metadata: Record<string, unknown>;
    roles: string[];
    checksum: string;
}
export declare function normalizeInvoice(inv: FrappeInvoice): SearchDocument;
export declare function normalizeCustomer(cust: FrappeCustomer): SearchDocument;
export declare function normalizeSalesOrder(order: FrappeSalesOrder): SearchDocument;
export declare function normalizeAll(invoices: FrappeInvoice[], customers: FrappeCustomer[], orders: FrappeSalesOrder[]): SearchDocument[];
//# sourceMappingURL=normalizer.d.ts.map