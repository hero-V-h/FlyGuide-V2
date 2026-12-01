// Paystack adapter (OD-2 default once live). Hosted checkout with plan codes from the
// Paystack dashboard. Subscription creation, webhook signature checks, cancellation and
// refunds run on the backend (PAYMENT.backendUrl); the browser only holds the public key.
function _psCall(path, body){
  return fetch(PAYMENT.backendUrl.replace(/\/$/, '') + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
    .then(function(r){ if (!r.ok) throw new Error('Payment service error ' + r.status); return r.json(); });
}
PAYMENT_PROVIDERS.paystack = {
  id: 'paystack',
  ready: function(){ return PAYMENT.paystack.publicKey && PAYMENT.backendUrl ? _psCall('/payments/paystack/ping').then(function(){ return true; }, function(){ return false; }) : Promise.resolve(false); },
  // The backend initialises a transaction for the plan code and returns Paystack's authorization_url
  startCheckout: function(o){
    var plan = o.plan === 'annual' ? PAYMENT.paystack.planAnnual : PAYMENT.paystack.planMonthly;
    return _psCall('/payments/paystack/initialize', { email: o.email, userId: o.userId, plan: plan, currency: PAYMENT.currency, callbackUrl: location.href.split('#')[0] + '?payment=success' })
      .then(function(res){ try { window.open(res.authorization_url, '_blank', 'noopener'); return { status: 'popup', url: res.authorization_url }; } catch(e) { location.href = res.authorization_url; return { status: 'redirect', url: res.authorization_url }; } });
  },
  getStatus: function(userId){ return _psCall('/payments/status', { userId: userId, provider: 'paystack' }); },
  cancel: function(userId){ return _psCall('/payments/cancel', { userId: userId, provider: 'paystack', atPeriodEnd: true }); },
  requestRefund: function(userId, reason){ return _psCall('/payments/refund', { userId: userId, provider: 'paystack', reason: reason }); }
};
