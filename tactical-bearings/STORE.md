# Tactical Bearings: scrap, the shop and the garage

Everything that is sold is listed in `store.json` in this folder. Change the file and the game uses it on the next page load.

## How it works for a player

- Fights pay **scrap**. The amounts are under `"earn"` in `store.json` (an arcade win, a loss, the bonus for the first win of the day, and so on). Easy pays three quarters, Hard pays a quarter more. Arcade pays half with a rule-changing modifier switched on.
- The **shop** sells packs for scrap. Each entry under `"packs"` is one pack: its `"coins"` price and the `"items"` in it.
- The **garage** is where a bear is fitted with what has been bought: one weapon mod, one frame mod, a paint job and an impact effect.
- Arenas and match modifiers are chosen on the bear-choosing screen.

The four kinds of pack:

| Kind | What it is | Changes the fight? |
| --- | --- | --- |
| `mod` | Weapon mods and frame mods, and a Mk II special for each bear | Yes |
| `paint`, `fx` | Paint jobs and the colour of sparks, trails and flames | No |
| `rule` | Match modifiers such as Low Gravity and Sudden Death. Big Heads and Turbo are free. | Yes, for both bears alike |
| `arena` | Extra arenas. The first three are free. | No |

Anything that is in no pack is free.

## Where bought power counts (`"power"`)

`"power"` in `store.json` decides where weapon and frame mods count, for every player:

- `"off"`: nowhere. Paint, effects, modifiers and arenas still work.
- `"offline"`: against the computer and for two players on one device. Online duels stay even. This is the setting now.
- `"all"`: everywhere, online too. In an online duel the host's setting is the one used.

## Admin

Tap the game's title five times (or open the page with `?admin=1`) and type the admin passcode. Only the passcode's SHA-256 fingerprint is kept, as `adminHash` in `store.json`.

The admin panel can:

- move the power switch between nowhere, offline only and everywhere. This is saved **on that device**. It decides that device's own fights and every online room it hosts. To change it for all players, change `"power"` in `store.json`.
- unlock everything on that device, add test scrap, and put the shop on that device back to the start.

The passcode is checked in the browser. It keeps ordinary players out; it is not proof against someone who edits the page's code.

## Real money (`"products"`)

Scrap bundles, Double Scrap and The Whole Crate cost money. `"price"` is in cents. They can only be bought where the checkout service runs beside the site (the `functions/api` folder, on Cloudflare Pages, the same one Stuffery uses). See `stuffery/STORE.md` for how to switch that on. The secret Stripe key is typed into Cloudflare's own settings by the owner and nowhere else.

| Where the game is | What the shop does |
| --- | --- |
| The GitHub arcade (listed under `"hosts"` as `"coins"`) | Scrap is earned and spent. The money items say card payments are not open here. |
| A site where `/api` answers | The money items go to Stripe. With a test key the shop says so. |
| `"fallback": "demo"` | The money items are handed over and nothing is charged. For trying the shop out. |

If `store.json` cannot be fetched, nothing that is sold is unlocked, and the free things still work.

After paying, the buyer comes back with a purchase code in the address. A code for Double Scrap or The Whole Crate can be typed into the shop on another phone. A code for scrap works once, for an hour, where it was bought.

## What this does not do

- There are no accounts. Scrap and purchases are kept in the player's browser, so clearing the browser's data clears them (a lasting purchase comes back with its code; scrap does not).
- Nothing stops a player who edits the page's storage from giving himself scrap, and an online opponent's fittings are taken on trust.
- A refund is made in the Stripe dashboard. A refunded lasting purchase locks again within a day; scrap already spent is not taken back.
- Before taking real money the site needs a privacy policy, terms of sale with a way to ask for a refund, and a contact address. None is written yet.
- There is no iPhone app for this game.
