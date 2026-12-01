// Default provider: reproduces the v19 trial and Pro flow locally (simulateStripePayment).
PAYMENT_PROVIDERS.simulate = {
  id: 'simulate',
  ready: function(){ return Promise.resolve(true); },
  startCheckout: function(o){
    simulateStripePayment();
    if (currentUser && !currentUser.firstPaidAt) { currentUser.firstPaidAt = currentUser.trialStart || new Date().toISOString(); saveUser(); }
    return Promise.resolve({ status: 'simulated' });
  },
  getStatus: function(){
    var u = currentUser || {}, active = u.plan === 'trial' ? trialDaysLeft() > 0 : u.plan === 'pro_m' || u.plan === 'pro_y' || u.plan === 'owner';
    var renews = null;
    if (u.trialStart){ var d = new Date(u.trialStart); d.setDate(d.getDate() + (u.plan === 'trial' ? PRICING.trialDays : u.plan === 'pro_y' ? 365 : 30)); renews = d.toISOString(); }
    return Promise.resolve({ active: active, plan: u.plan === 'pro_y' ? 'annual' : u.plan === 'pro_m' || u.plan === 'trial' ? 'monthly' : null, renewsAt: renews, provider: 'simulate', firstPaidAt: u.firstPaidAt || null });
  },
  cancel: function(){ if (currentUser){ currentUser.cancelAtPeriodEnd = true; saveUser(); persistUserRecord(); } return Promise.resolve({ ok: true }); },
  requestRefund: function(userId, reason){ if (currentUser){ currentUser.plan = 'free'; currentUser.refunded = reason; delete currentUser.firstPaidAt; saveUser(); persistUserRecord(); } return Promise.resolve({ ok: true }); }
};
