// Payment provider abstraction (§5.17, §19.6). PAYMENT.provider picks the adapter.
// PaymentProvider = { id, ready(), startCheckout({plan,email,userId}), getStatus(userId), cancel(userId), requestRefund(userId, reason) }
// Never a secret key in client code: live providers talk to PAYMENT.backendUrl.
var PAYMENT_PROVIDERS = {};
var _providerWarned = false;
function getProvider(){
  var id = PAYMENT.provider, p = PAYMENT_PROVIDERS[id];
  var live = id !== 'simulate';
  var unusable = !p || (live && (!PAYMENT.backendUrl || (id === 'paystack' && !PAYMENT.paystack.publicKey)));
  if (unusable){
    if (!_providerWarned){ _providerWarned = true; try { console.warn('[FlyGuide] Payment provider "' + id + '" is not configured (' + (!p ? 'unknown provider' : 'no backend or key') + '); using simulate.'); } catch(e) {} }
    return PAYMENT_PROVIDERS.simulate;
  }
  return p;
}
function paymentsLive(){ return getProvider().id !== 'simulate'; }
// Days since the first payment, for the ECTA s44 cooling-off window
function daysSince(iso, now){ if (!iso) return Infinity; return ((now || Date.now()) - new Date(iso).getTime()) / 86400000; }
function inRefundWindow(user, now){ return !!user && !!user.firstPaidAt && daysSince(user.firstPaidAt, now) <= PAYMENT.refundWindowDays; }
