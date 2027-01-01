// Unlocks SoundCloud Go+ by rewriting the plan and feature flags of the iOS configuration,
// and, when the "hide_upsells" argument is on (default), empties the upgrade entry points
// (Upgrade tab, "listen without ads" badge) it lists in upsells.
// Recent app versions load those entry points from the GraphQL API instead: see soundcloud-upsells.js.
// The feature flags the server sends and this script does not know are kept, except the ad ones.
// Any unexpected response (error status, empty body, not JSON, not a configuration) is passed
// through unchanged.

const plan = {
  vendor: "apple",
  id: "high_tier",
  manageable: true,
  plan_upsells: [],
  plan_id: "go-plus",
  upsells: [],
  plan_name: "SoundCloud Go+",
};

const features = [
  { name: "offline_sync", enabled: true, plans: ["mid_tier", "high_tier"] },
  { name: "no_audio_ads", enabled: true, plans: ["mid_tier", "high_tier"] },
  { name: "hq_audio", enabled: true, plans: ["high_tier"] },
  { name: "system_playlist_in_library", enabled: true, plans: [] },
  { name: "ads_krux", enabled: false, plans: [] },
  { name: "new_home", enabled: true, plans: [] },
  { name: "spotlight", enabled: false, plans: [] },
];

// Ad feature flags this script does not know (ads_*, *_ad, ...): left out, they could turn ads on.
const AD_FEATURE = /(?:^|_)(?:ads|ad(?:_|$))/;

function isObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

// An error response is JSON too, but carries neither the plan nor the feature list.
function isConfiguration(obj) {
  const status = $response.status;
  if (status !== undefined && Number(status) !== 200) return false;
  return isObject(obj) && (isObject(obj.plan) || Array.isArray(obj.features));
}

// The flags above win over the server ones with the same name.
function mergeFeatures(current) {
  const known = new Set(features.map((f) => f.name));
  const others = (Array.isArray(current) ? current : []).filter(
    (f) => isObject(f) && !known.has(f.name) && !AD_FEATURE.test(String(f.name))
  );
  return features.concat(others);
}

function hideUpsells() {
  const value = typeof $argument === "object" && $argument ? $argument.hide_upsells : undefined;
  return value === undefined || value === true || value === "true";
}

try {
  const obj = JSON.parse($response.body);
  if (!isConfiguration(obj)) {
    console.log("SoundCloud: response left unchanged (not a configuration)");
    $done({});
  } else {
    obj.plan = plan;
    obj.features = mergeFeatures(obj.features);
    if (hideUpsells()) obj.upsells = {};
    $done({ body: JSON.stringify(obj) });
  }
} catch (e) {
  console.log(`SoundCloud: response left unchanged (${e})`);
  $done({});
}
