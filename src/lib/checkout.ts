'use client';

// Razorpay Checkout in the browser. The amount and order come from the server; the
// browser's "success" is only a hint that the server verifies with Razorpay before
// anything is marked as paid.

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, cb: (r: { error?: { description?: string } }) => void) => void };
  }
}

export function loadCheckout(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export interface ServerOrder {
  id: string;
  gatewayOrderId: string;
  amountPaise: string;
  currency: string;
  description: string;
}
export interface CheckoutInfo {
  keyId: string;
  name: string;
  mobile: string;
  email: string | null;
}

/**
 * Open the payment window. onPaid runs after the server has been asked to verify
 * (whatever it says, the status page shows the truth); onClosed / onFailed let the
 * caller show a message and allow another try.
 */
export function openCheckout(args: {
  order: ServerOrder;
  checkout: CheckoutInfo;
  onPaid: (orderId: string) => void;
  onClosed: () => void;
  onFailed: (message: string) => void;
}) {
  if (!window.Razorpay) throw new Error('The payment window could not load. Check your connection or disable content blockers, then try again.');
  const { order, checkout } = args;
  const rzp = new window.Razorpay({
    key: checkout.keyId,
    order_id: order.gatewayOrderId,
    amount: Number(order.amountPaise),
    currency: order.currency,
    name: 'Moksha Wellness',
    description: order.description,
    image: `${window.location.origin}/logo-mark.png?v=2025-2`,
    prefill: { name: checkout.name, contact: `+91${checkout.mobile}`, email: checkout.email ?? undefined },
    notes: { order: order.id },
    theme: { color: '#093a18' },
    handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
      await fetch('/api/account/payments/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(r) }).catch(() => undefined);
      args.onPaid(order.id);
    },
    modal: { ondismiss: args.onClosed },
  });
  rzp.on('payment.failed', (r) => args.onFailed(r.error?.description ? `Payment failed: ${r.error.description}. You can try again.` : 'Payment failed. You can try again.'));
  rzp.open();
}
