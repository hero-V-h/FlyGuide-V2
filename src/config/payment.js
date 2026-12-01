// OD-2: payment provider. 'simulate' reproduces the v19 trial and Pro flow locally.
// Never put a secret key here: subscription creation, webhooks, cancellation and refunds
// run on the backend (backendUrl). With backendUrl empty, a live provider falls back to simulate.
var PAYMENT = {
  provider: 'simulate',                 // 'paystack' | 'payfast' | 'stripe'
  backendUrl: '',                       // same small backend as the chat proxy
  currency: 'ZAR',
  paystack: { publicKey: '', planMonthly: '', planAnnual: '' },   // plan codes from the Paystack dashboard
  payfast: { merchantId: '', merchantKey: '' },                   // stub only; the passphrase lives on the backend
  stripe: { key: STRIPE_KEY, monthlyLink: STRIPE_MONTHLY_LINK, annualLink: STRIPE_ANNUAL_LINK },  // v19 placeholders
  refundWindowDays: 7                   // ECTA s44
};
// OD-4: an Open-Meteo key for the paid plan. Empty uses the free (non-commercial) endpoint.
var OPEN_METEO_API_KEY = '';
