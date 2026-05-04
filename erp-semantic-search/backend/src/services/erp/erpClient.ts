import axios, { AxiosInstance } from 'axios';
import axiosRetry from 'axios-retry';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';

// ─── Types ──────────────────────────────────────────────────────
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
  items?: Array<{ item_code: string; item_name: string; qty: number; rate: number }>;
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
  items?: Array<{ item_code: string; item_name: string; qty: number; rate: number }>;
  modified: string;
}

// ─── Mock Data ───────────────────────────────────────────────────
const MOCK_INVOICES: FrappeInvoice[] = [
  { name: 'INV-2024-00001', customer: 'CUST-001', customer_name: 'Acme Corp', posting_date: '2024-01-15', due_date: '2024-02-15', grand_total: 45000, outstanding_amount: 45000, status: 'Overdue', currency: 'USD', modified: '2024-01-15 10:00:00' },
  { name: 'INV-2024-00002', customer: 'CUST-002', customer_name: 'TechStart Inc', posting_date: '2024-02-10', due_date: '2024-03-10', grand_total: 12500, outstanding_amount: 0, status: 'Paid', currency: 'USD', modified: '2024-02-10 09:30:00' },
  { name: 'INV-2024-00003', customer: 'CUST-003', customer_name: 'Global Traders', posting_date: '2024-03-05', due_date: '2024-04-05', grand_total: 89000, outstanding_amount: 89000, status: 'Unpaid', currency: 'USD', modified: '2024-03-05 11:00:00' },
  { name: 'INV-2024-00004', customer: 'CUST-001', customer_name: 'Acme Corp', posting_date: '2024-03-20', due_date: '2024-04-20', grand_total: 32000, outstanding_amount: 16000, status: 'Partly Paid', currency: 'USD', modified: '2024-03-20 14:00:00' },
  { name: 'INV-2024-00005', customer: 'CUST-004', customer_name: 'Sunrise Logistics', posting_date: '2024-04-01', due_date: '2024-05-01', grand_total: 7800, outstanding_amount: 7800, status: 'Unpaid', currency: 'USD', modified: '2024-04-01 08:00:00' },
];

const MOCK_CUSTOMERS: FrappeCustomer[] = [
  { name: 'CUST-001', customer_name: 'Acme Corp', customer_group: 'Commercial', territory: 'United States', customer_type: 'Company', email_id: 'billing@acme.com', mobile_no: '+1-555-0100', modified: '2024-01-01 00:00:00' },
  { name: 'CUST-002', customer_name: 'TechStart Inc', customer_group: 'Startup', territory: 'United States', customer_type: 'Company', email_id: 'finance@techstart.io', mobile_no: '+1-555-0200', modified: '2024-01-01 00:00:00' },
  { name: 'CUST-003', customer_name: 'Global Traders', customer_group: 'International', territory: 'Europe', customer_type: 'Company', email_id: 'accounts@globaltraders.eu', mobile_no: '+44-20-0001', modified: '2024-01-01 00:00:00' },
  { name: 'CUST-004', customer_name: 'Sunrise Logistics', customer_group: 'Logistics', territory: 'Asia', customer_type: 'Company', email_id: 'payables@sunrise.asia', mobile_no: '+91-98765-43210', modified: '2024-01-01 00:00:00' },
];

const MOCK_ORDERS: FrappeSalesOrder[] = [
  { name: 'SO-2024-00001', customer: 'CUST-001', customer_name: 'Acme Corp', transaction_date: '2024-01-10', delivery_date: '2024-01-30', grand_total: 55000, status: 'To Deliver and Bill', currency: 'USD', modified: '2024-01-10 09:00:00' },
  { name: 'SO-2024-00002', customer: 'CUST-003', customer_name: 'Global Traders', transaction_date: '2024-02-20', delivery_date: '2024-03-20', grand_total: 120000, status: 'Completed', currency: 'USD', modified: '2024-02-20 10:00:00' },
  { name: 'SO-2024-00003', customer: 'CUST-002', customer_name: 'TechStart Inc', transaction_date: '2024-03-01', delivery_date: '2024-03-15', grand_total: 9500, status: 'To Bill', currency: 'USD', modified: '2024-03-01 11:00:00' },
];

// ─── ERP Client ───────────────────────────────────────────────────
class ErpClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: env.ERPNEXT_URL,
      headers: {
        Authorization: `token ${env.ERPNEXT_API_KEY}:${env.ERPNEXT_API_SECRET}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    axiosRetry(this.client, {
      retries: 3,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: (err) =>
        axiosRetry.isNetworkOrIdempotentRequestError(err) ||
        err.response?.status === 429,
      onRetry: (count, err) => {
        logger.warn({ count, url: err.config?.url }, 'Retrying ERP request');
      },
    });
  }

  async getInvoices(modifiedAfter = '1970-01-01 00:00:00'): Promise<FrappeInvoice[]> {
    if (env.ERPNEXT_MOCK_MODE) {
      logger.debug('Mock: returning invoices');
      return MOCK_INVOICES.filter(i => i.modified > modifiedAfter);
    }

    const fields = ['name','customer','customer_name','posting_date','due_date','grand_total','outstanding_amount','status','currency','modified'];
    const filters = JSON.stringify([['modified', '>', modifiedAfter]]);
    const res = await this.client.get<FrappeListResponse<FrappeInvoice>>('/api/resource/Sales Invoice', {
      params: { fields: JSON.stringify(fields), filters, limit: 500 },
    });
    return res.data.data;
  }

  async getCustomers(modifiedAfter = '1970-01-01 00:00:00'): Promise<FrappeCustomer[]> {
    if (env.ERPNEXT_MOCK_MODE) {
      logger.debug('Mock: returning customers');
      return MOCK_CUSTOMERS.filter(c => c.modified > modifiedAfter);
    }

    const fields = ['name','customer_name','customer_group','territory','customer_type','email_id','mobile_no','modified'];
    const filters = JSON.stringify([['modified', '>', modifiedAfter]]);
    const res = await this.client.get<FrappeListResponse<FrappeCustomer>>('/api/resource/Customer', {
      params: { fields: JSON.stringify(fields), filters, limit: 500 },
    });
    return res.data.data;
  }

  async getSalesOrders(modifiedAfter = '1970-01-01 00:00:00'): Promise<FrappeSalesOrder[]> {
    if (env.ERPNEXT_MOCK_MODE) {
      logger.debug('Mock: returning orders');
      return MOCK_ORDERS.filter(o => o.modified > modifiedAfter);
    }

    const fields = ['name','customer','customer_name','transaction_date','delivery_date','grand_total','status','currency','modified'];
    const filters = JSON.stringify([['modified', '>', modifiedAfter]]);
    const res = await this.client.get<FrappeListResponse<FrappeSalesOrder>>('/api/resource/Sales Order', {
      params: { fields: JSON.stringify(fields), filters, limit: 500 },
    });
    return res.data.data;
  }

  async validateToken(apiKey: string, apiSecret: string): Promise<{ user: string; roles: string[] } | null> {
    if (env.ERPNEXT_MOCK_MODE) {
      // In mock mode, accept any token and return a demo user
      if (apiKey && apiSecret) {
        return { user: 'demo@example.com', roles: ['System Manager', 'Accounts User'] };
      }
      return null;
    }

    try {
      const client = axios.create({
        baseURL: env.ERPNEXT_URL,
        headers: { Authorization: `token ${apiKey}:${apiSecret}` },
      });
      const userRes = await client.get<{ message: string }>('/api/method/frappe.auth.get_logged_user');
      const userName = userRes.data.message;

      const rolesRes = await client.get<{ message: string[] }>(`/api/method/frappe.client.get_value`, {
        params: { doctype: 'User', fieldname: 'roles', filters: JSON.stringify({ name: userName }) },
      });

      return { user: userName, roles: rolesRes.data.message ?? [] };
    } catch {
      return null;
    }
  }
}

export const erpClient = new ErpClient();
