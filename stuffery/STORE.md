# Stuffery: the shop, sponsors and adverts

Everything that earns money is switched by two files in this folder. Change a file and the game uses it on the next page load.

- `store.json`: what is for sale, what is free, and the advert settings
- `sponsors.json`: who is sponsoring, and where they appear

## How a copy of the game behaves

| Mode | What happens | When |
| --- | --- | --- |
| free | Everything is open. No shop. | On any site listed under `"hosts"` as `"free"` (the GitHub arcade is listed). |
| live | Things are locked and the shop takes card payments through Stripe. | On any other site where the checkout service at `/api` answers. |
| closed | Things are locked. The shop says it cannot be reached, or sends buyers to `"storeUrl"` if that is filled in. | When the checkout service does not answer. |
| demo | Things are locked and the shop works, but it takes no money. | Only if `"fallback"` is set to `"demo"`. For trying the shop out. |

A slow or broken connection never makes a paid copy free: it makes it closed.

## What is for sale (`store.json`)

- `"freeLevels": 5` means levels 1 to 5 are free.
- Each entry in `"products"` is one thing to buy. `"price"` is in cents (299 is $2.99).
  - `"kind": "levels"` unlocks the levels from the first to the second number in `"levels"`, counting from 0 (so `[5, 15]` is levels 6 to 16).
  - `"kind": "outfits"` unlocks the outfits named in `"items"`. An outfit that is in no pack is free.
  - `"kind": "bundle"` gives everything named in `"includes"`.
  - `"noAds": true` means owning it turns advert breaks off.
- `"soon"` is the "coming soon" shelf. It sells nothing.

To sell a new level pack later: add the levels to the game, then add a `"levels"` product with their range, and take its entry off the `"soon"` shelf.

The outfit ids are: `hat_cap`, `hat_royal`, `face_aviators`, `face_round`, `face_ski`, `top_hoodie`, `top_varsity`, `top_leather`, `top_denim`, `back_cape`, `back_pack`, `feet_sneakers`, `feet_rain`, `feet_hiking`.

## Sponsors (`sponsors.json`)

Each sponsor is one entry:

    {
      "id": "corner-bakery-jan",
      "advertiser": "Corner Bakery",        40 characters at most
      "line": "Fresh bread daily",          60 characters at most
      "image": "sponsors/corner-bakery.png", optional picture, or an https:// address
      "link": "https://example.com",        optional; must start with https://
      "spots": ["banner", "card", "billboard", "badge", "level"],
      "level": 2,                            for the "level" spot: which level they present
      "from": "2027-01-01",                 optional first day
      "to": "2027-01-31",                   optional last day
      "active": true
    }

The five spots:

- `banner`: a strip on the main menu. Clickable.
- `card`: a card on the level-complete screen. Clickable.
- `billboard`: a hanging sign behind the path in every level, about 8:5. Not clickable.
- `badge`: a free badge with their picture or initials that players can pin on their bear.
- `level`: "Level 2 · presented by Corner Bakery" when that level starts.

Clickable spots are labelled "Sponsored" and open in a new tab. With several sponsors on one spot, they take turns. Views and clicks are not counted yet.

## Adverts (`store.json`, under `"ads"`)

Adverts are off until an ad account is entered. They use Google's H5 Games Ads (part of AdSense), which has to approve the site first.

- `"provider": "adsense"` and `"client": "ca-pub-…"` (your publisher id) turn them on.
- `"test": true` shows test adverts. Set it to `false` only once real players are coming.
- `"everyLevels": 2` puts one break after every second level.
- `"rewardTries": 3` is how many tries a player earns by watching an advert when a checkpoint runs out.
- `"childDirected": true` marks every advert request as for a young audience, so adverts are not personalised. Leave this on: a teddy-bear game will be played by children whatever category it is listed in.

Adverts never show on a free copy, and never to someone who has bought The Full Adventure.

## Going live with real payments

The GitHub arcade cannot take payments. The paid copy runs on Cloudflare Pages from this same repository, where the `functions/api` folder becomes the checkout service.

1. In Cloudflare, create a Pages project connected to this GitHub repository. No build command; the output folder is the repository root.
2. In that project's settings, add a secret called `STRIPE_SECRET_KEY`. Paste your Stripe **test** secret key (it starts `sk_test_`) there yourself. Never put it in a file, a chat or this repository.
3. Open the Cloudflare address, go to `/stuffery/`, and buy something with one of Stripe's test cards. The shop will say "Test payments are on".
4. When that works, replace the secret with your live key (`sk_live_`). The shop now takes real money.

After a purchase the buyer is shown a purchase code. Pasting it into the shop brings the purchase back on another phone or browser. Refunds are made in the Stripe dashboard; a refunded purchase locks again within a day.

Before taking real money you also need, on the site: a privacy policy, terms of sale with a way to ask for a refund, and a contact address. None of those are written yet.

## Not built yet

- Player accounts, or getting a purchase back by email (the purchase code is the only way).
- Sales reports (use the Stripe dashboard).
- Counts of sponsor views and clicks.
- Anything for the iPhone app: Apple requires its own in-app purchases there, which will read this same price list.

## Admin mode

Tap the game's title five times on the menu (or open the page with `?admin=1`) to open every level. Finishing a level in admin mode does not change saved progress. Tap the title five more times to turn it off.

- On a free copy such as the arcade there is no passcode.
- On any copy that sells levels it asks for the admin passcode. Only the passcode's SHA-256 fingerprint is kept, as `adminHash` in `store.json`. To change the passcode, replace `adminHash` with the fingerprint of the new one. With no `adminHash`, admin mode cannot be turned on there.
- The iPhone app has no admin mode.
- This keeps ordinary players out. It is checked in the browser, so it is not proof against someone who edits the page's code.
