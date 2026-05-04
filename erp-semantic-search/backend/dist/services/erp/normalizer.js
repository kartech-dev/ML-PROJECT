"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeInvoice = normalizeInvoice;
exports.normalizeCustomer = normalizeCustomer;
exports.normalizeSalesOrder = normalizeSalesOrder;
exports.normalizeAll = normalizeAll;
const crypto_1 = require("crypto");
function sha256(text) {
    return (0, crypto_1.createHash)('sha256').update(text).digest('hex');
}
// All documents default to viewable by these roles unless restricted
const DEFAULT_ROLES = ['System Manager', 'Accounts Manager', 'Accounts User'];
const CUSTOMER_ROLES = ['System Manager', 'Accounts Manager', 'CRM Manager', 'Sales Manager', 'Sales User'];
const ORDER_ROLES = ['System Manager', 'Stock Manager', 'Sales Manager', 'Sales User'];
// ─── Invoice Normalizer ───────────────────────────────────────────
function normalizeInvoice(inv) {
    const text = [
        `Invoice ${inv.name}`,
        `Customer: ${inv.customer_name}`,
        `Status: ${inv.status}`,
        `Amount: ${inv.currency} ${inv.grand_total}`,
        `Outstanding: ${inv.currency} ${inv.outstanding_amount}`,
        `Posted: ${inv.posting_date}`,
        `Due: ${inv.due_date}`,
        inv.items?.map(i => `${i.item_name} (${i.qty} x ${i.rate})`).join(', ') ?? '',
    ]
        .filter(Boolean)
        .join('. ');
    return {
        erpId: inv.name,
        type: 'invoice',
        title: `${inv.name} — ${inv.customer_name} (${inv.status})`,
        text,
        metadata: {
            customer: inv.customer,
            customerName: inv.customer_name,
            postingDate: inv.posting_date,
            dueDate: inv.due_date,
            grandTotal: inv.grand_total,
            outstandingAmount: inv.outstanding_amount,
            status: inv.status,
            currency: inv.currency,
        },
        roles: DEFAULT_ROLES,
        checksum: sha256(text),
    };
}
// ─── Customer Normalizer ─────────────────────────────────────────
function normalizeCustomer(cust) {
    const text = [
        `Customer ${cust.customer_name}`,
        `Group: ${cust.customer_group}`,
        `Territory: ${cust.territory}`,
        `Type: ${cust.customer_type}`,
        `Email: ${cust.email_id}`,
        `Phone: ${cust.mobile_no}`,
    ]
        .filter(Boolean)
        .join('. ');
    return {
        erpId: cust.name,
        type: 'customer',
        title: `${cust.customer_name} (${cust.customer_group})`,
        text,
        metadata: {
            customerName: cust.customer_name,
            customerGroup: cust.customer_group,
            territory: cust.territory,
            customerType: cust.customer_type,
            email: cust.email_id,
            phone: cust.mobile_no,
        },
        roles: CUSTOMER_ROLES,
        checksum: sha256(text),
    };
}
// ─── Sales Order Normalizer ──────────────────────────────────────
function normalizeSalesOrder(order) {
    const text = [
        `Sales Order ${order.name}`,
        `Customer: ${order.customer_name}`,
        `Status: ${order.status}`,
        `Total: ${order.currency} ${order.grand_total}`,
        `Date: ${order.transaction_date}`,
        `Delivery: ${order.delivery_date}`,
        order.items?.map(i => `${i.item_name} (${i.qty} x ${i.rate})`).join(', ') ?? '',
    ]
        .filter(Boolean)
        .join('. ');
    return {
        erpId: order.name,
        type: 'order',
        title: `${order.name} — ${order.customer_name} (${order.status})`,
        text,
        metadata: {
            customer: order.customer,
            customerName: order.customer_name,
            transactionDate: order.transaction_date,
            deliveryDate: order.delivery_date,
            grandTotal: order.grand_total,
            status: order.status,
            currency: order.currency,
        },
        roles: ORDER_ROLES,
        checksum: sha256(text),
    };
}
// ─── Master Normalizer ───────────────────────────────────────────
function normalizeAll(invoices, customers, orders) {
    return [
        ...invoices.map(normalizeInvoice),
        ...customers.map(normalizeCustomer),
        ...orders.map(normalizeSalesOrder),
    ];
}
//# sourceMappingURL=normalizer.js.map