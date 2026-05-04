export interface FrappeListResponse<T> {
    data: T[];
}
export interface FrappeInvoice {
    name: string;
    customer: string;
    customer_name: string;
    posting_date: string;
    due_date: string;
    grand_total: number;
    outstanding_amount: number;
    status: string;
    currency: string;
    items?: Array<{
        item_code: string;
        item_name: string;
        qty: number;
        rate: number;
    }>;
    modified: string;
}
export interface FrappeCustomer {
    name: string;
    customer_name: string;
    customer_group: string;
    territory: string;
    customer_type: string;
    email_id: string;
    mobile_no: string;
    modified: string;
}
export interface FrappeSalesOrder {
    name: string;
    customer: string;
    customer_name: string;
    transaction_date: string;
    delivery_date: string;
    grand_total: number;
    status: string;
    currency: string;
    items?: Array<{
        item_code: string;
        item_name: string;
        qty: number;
        rate: number;
    }>;
    modified: string;
}
declare class ErpClient {
    private client;
    constructor();
    getInvoices(modifiedAfter?: string): Promise<FrappeInvoice[]>;
    getCustomers(modifiedAfter?: string): Promise<FrappeCustomer[]>;
    getSalesOrders(modifiedAfter?: string): Promise<FrappeSalesOrder[]>;
    validateToken(apiKey: string, apiSecret: string): Promise<{
        user: string;
        roles: string[];
    } | null>;
}
export declare const erpClient: ErpClient;
export {};
//# sourceMappingURL=erpClient.d.ts.map