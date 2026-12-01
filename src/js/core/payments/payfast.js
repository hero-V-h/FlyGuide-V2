// PayFast adapter: stub (OD-2). The passphrase lives on the backend; nothing is live here.
PAYMENT_PROVIDERS.payfast = {
  id: 'payfast',
  ready: function(){ return Promise.resolve(false); },
  startCheckout: function(){ return Promise.resolve({ status: 'simulated' }); },
  getStatus: function(){ return Promise.resolve({ active: false, plan: null, renewsAt: null, provider: 'payfast', firstPaidAt: null }); },
  cancel: function(){ return Promise.resolve({ ok: false }); },
  requestRefund: function(){ return Promise.resolve({ ok: false }); }
};
