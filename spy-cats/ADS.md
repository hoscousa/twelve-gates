# Spy Cats ads

Ads come from `ads.json` in this folder. Change that file and the game shows the new ads on the next page load.

Each ad is one entry:

    {
      "id": "corner-bakery-dec",          any short name, unique per ad
      "advertiser": "Corner Bakery",      shown on every spot (40 characters at most)
      "line": "Fresh bread daily",        second line (60 characters at most)
      "image": "ads/corner-bakery.png",   a picture in the ads/ folder, or an https:// address. Optional.
      "link": "https://example.com",      where a tap on the banner or sponsor card goes. Must start with https://
      "spots": ["poster", "banner", "card"],
      "from": "2027-01-01",               optional first day
      "to": "2027-01-31",                 optional last day
      "active": true                      set to false to pause the ad
    }

The three spots:

- `poster`: the framed poster on the wall of every room, seen all match long. Pictures are drawn at 8:5 (for example 448 x 280). Posters are not clickable.
- `banner`: the strip on the main menu. Clickable. Picture is shown at 3:2.
- `card`: the sponsor card on the result screen, plus the "brought to you by" line when a match starts. Clickable.

With several ads on one spot, rooms take turns for posters and the banner and card pick one at random each time.
Every clickable ad is labelled "Sponsored". An empty spot says the space is open.

Not built yet: the sign-in admin page, picture upload, and counts of views and clicks. The game already asks `/api/ads` first, so that admin can take over without changing the game.

Online play uses PeerJS (MIT licence) in `peerjs.min.js`.
