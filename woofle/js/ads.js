/* Woofle — ad bridge.
   The game only ever talks to window.WoofleAds. On the web it runs a short
   "demo" rewarded ad; inside a Capacitor build the same calls land on AdMob.
   See README.md → "Wiring AdMob". */
(function (global) {
  'use strict';

  var demoPlayer = null; // set by the UI: function (purpose) -> Promise<boolean>
  var pending = 0;

  function nativeAdapter() {
    try {
      if (global.WoofleNativeAds && global.WoofleNativeAds.showRewarded) return global.WoofleNativeAds;
    } catch (e) {}
    return null;
  }

  function nativeAdMob() {
    try {
      var cap = global.Capacitor;
      if (cap && cap.Plugins && cap.Plugins.AdMob) return cap.Plugins.AdMob;
    } catch (e) {}
    return null;
  }

  /**
   * Show a rewarded ad.
   * @param {'hint'|'hearts'} purpose
   * @returns {Promise<{rewarded:boolean, source:string}>}
   */
  function showRewarded(purpose) {
    var adapter = nativeAdapter();
    if (adapter) {
      return Promise.resolve(adapter.showRewarded(purpose)).then(function (ok) {
        return { rewarded: !!ok, source: 'native' };
      });
    }
    var admob = nativeAdMob();
    if (admob && admob.prepareRewardVideoAd) {
      return admob
        .prepareRewardVideoAd({ adId: global.WOOFLE_AD_IDS.rewarded })
        .then(function () { return admob.showRewardVideoAd(); })
        .then(function () { return { rewarded: true, source: 'admob' }; })
        .catch(function () { return { rewarded: false, source: 'admob' }; });
    }
    if (demoPlayer) {
      return demoPlayer(purpose).then(function (ok) {
        return { rewarded: !!ok, source: 'demo' };
      });
    }
    // no player wired: grant immediately rather than blocking the game
    return Promise.resolve({ rewarded: true, source: 'fallback' });
  }

  function showBanner() {
    var adapter = nativeAdapter();
    if (adapter && adapter.showBanner) {
      try { adapter.showBanner(); } catch (e) {}
      return;
    }
    var admob = nativeAdMob();
    if (admob && admob.showBanner) {
      try { admob.showBanner({ adId: global.WOOFLE_AD_IDS.banner, position: 'BOTTOM_CENTER' }); } catch (e) {}
    }
  }

  global.WOOFLE_AD_IDS = global.WOOFLE_AD_IDS || {
    // Replace with your real AdMob unit ids before shipping.
    banner: 'ca-app-pub-3940256099942544/6300978111',
    rewarded: 'ca-app-pub-3940256099942544/5224354917'
  };

  global.WoofleAds = {
    isNative: function () { return !!(nativeAdapter() || nativeAdMob()); },
    setDemoPlayer: function (fn) { demoPlayer = fn; },
    showRewarded: showRewarded,
    showBanner: showBanner,
    get pending() { return pending; }
  };
})(window);
