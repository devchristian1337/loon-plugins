// Lets the rewarded videos through and blocks every other ad requested by the Google Mobile Ads
// SDK, the one Badoo and Tinder load their ads with (pubads gampad/ads for Ad Manager, googleads
// mads/gma for AdMob). The request carries its parameters as a form body or in the URL; the
// rewarded ones have "rbv=1", which banners, native ads and interstitials do not have (verified
// on real requests of both apps). Blocked requests are answered locally with an empty 404, so the
// app goes on without the ad. A request that cannot be read is blocked too.

const TAG = "Badoo AdBlock";

function bodyToString(body) {
  if (body === undefined || body === null) return "";
  if (typeof body === "string") return body;
  // The parameters are percent-encoded, hence plain ASCII.
  let text = "";
  for (let i = 0; i < body.length; i++) text += String.fromCharCode(body[i]);
  return text;
}

function isRewarded(parameters) {
  return /(?:^|&)rbv=1(?:&|$)/.test(parameters);
}

const url = String($request.url || "");
const mark = url.indexOf("?");
const query = mark === -1 ? "" : url.slice(mark + 1);

if (isRewarded(query) || isRewarded(bodyToString($request.body))) {
  console.log(`${TAG}: rewarded video allowed`);
  $done({});
} else {
  console.log(`${TAG}: ad request blocked`);
  $done({ response: { status: 404, headers: { "Content-Type": "text/plain" }, body: "" } });
}
