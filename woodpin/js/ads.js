/* WoodPin — ad bridge.
   The game only ever talks to window.WoodPinAds. On the web it runs a short
   "demo" rewarded ad; inside a Capacitor build the same calls land on AdMob.
   See store/listing.md → "AdMob checklist". */
(function (global) {
  'use strict';

  var demoPlayer = null;   // set by the UI: function (purpose) -> Promise<boolean>
  var bannerHost = null;

  function nativeBridge() {
    try {
      if (global.WoodPinNativeAds && global.WoodPinNativeAds.showRewarded) return global.WoodPinNativeAds;
    } catch (e) {}
    return null;
  }

  function admob() {
    try {
      var cap = global.Capacitor;
      if (cap && cap.Plugins && cap.Plugins.AdMob) return cap.Plugins.AdMob;
    } catch (e) {}
    return null;
  }

  /**
   * Show a rewarded ad.
   * @param {'hole'|'hammer'} purpose
   * @returns {Promise<{rewarded:boolean, source:string}>}
   */
  function showRewarded(purpose) {
    var br = nativeBridge();
    if (br) {
      return Promise.resolve(br.showRewarded(purpose)).then(function (ok) {
        return { rewarded: !!ok, source: 'native' };
      });
    }
    var am = admob();
    if (am && am.prepareRewardVideoAd) {
      return am.prepareRewardVideoAd({ adId: (global.WOODPIN_AD_IDS || {}).rewarded })
        .then(function () { return am.showRewardVideoAd(); })
        .then(function () { return { rewarded: true, source: 'admob' }; })
        .catch(function () { return { rewarded: false, source: 'admob' }; });
    }
    if (demoPlayer) {
      return demoPlayer(purpose).then(function (ok) {
        return { rewarded: !!ok, source: 'demo' };
      });
    }
    // nothing wired: grant anyway rather than blocking the player
    return Promise.resolve({ rewarded: true, source: 'fallback' });
  }

  function showBanner() {
    var br = nativeBridge();
    if (br && br.showBanner) { try { br.showBanner(); } catch (e) {} return; }
    var am = admob();
    if (am && am.showBanner) {
      am.showBanner({ adId: (global.WOODPIN_AD_IDS || {}).banner, position: 'bottom' }).catch(function () {});
    }
    if (bannerHost) bannerHost(true);
  }

  function hideBanner() {
    var br = nativeBridge();
    if (br && br.hideBanner) { try { br.hideBanner(); } catch (e) {} return; }
    var am = admob();
    if (am && am.hideBanner) am.hideBanner().catch(function () {});
    if (bannerHost) bannerHost(false);
  }

  global.WoodPinAds = {
    showRewarded: showRewarded,
    showBanner: showBanner,
    hideBanner: hideBanner,
    setDemoPlayer: function (fn) { demoPlayer = fn; },
    setBannerHost: function (fn) { bannerHost = fn; }
  };
})(window);
