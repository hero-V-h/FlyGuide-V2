// Stripe adapter: the v19 code path (payment links + checkStripeReturn), kept behind the
// adapter and unused while Stripe is not available for SA sign-ups (OD-2).
PAYMENT_PROVIDERS.stripe = {
  id: 'stripe',
  ready: function(){ return Promise.resolve(STRIPE_MONTHLY_LINK !== 'https://buy.stripe.com/YOUR_MONTHLY_LINK'); },
  startCheckout: function(){ simulateStripePayment(); return Promise.resolve({ status: 'redirect' }); },
  getStatus: function(){ return PAYMENT_PROVIDERS.simulate.getStatus(); },
  cancel: function(){ return Promise.resolve({ ok: false }); },
  requestRefund: function(){ return Promise.resolve({ ok: false }); }
};
