# Waymark: ride-hailing platform (concept demo)

A website and three connected apps, built with plain HTML, CSS and JavaScript. No build step, backend or API key.

| Page | What it does |
|---|---|
| `index.html` | Website with a live fare calculator |
| `rider.html` | Book, see the fare breakdown, track the car, pay, rate and tip, trip history, SOS |
| `driver.html` | Go online, accept requests, run the trip, earnings, driver application |
| `admin.html` | Live map, rides, refunds, driver approval, payouts, busy-time pricing |

## Run it
Live at <https://andrews369369.github.io/waymark/>. To run it locally, serve the repository root with any static server:

```
python -m http.server 5190
```

then open <http://localhost:5190/waymark/>.

## Try it
1. Open `rider.html` and `driver.html` in two tabs.
2. In the driver tab, press **Go online**.
3. Request a ride in the rider tab, then accept it in the driver tab and step through the trip.
4. Open `admin.html` to watch it on the live map.

With only the rider tab open, a simulated driver takes the trip. With only the driver tab open, a sample request arrives after a few seconds.

## Honest status
- The people, rides and prices are made up, and the map is an invented street grid.
- Sign-in, payments, SOS and payouts are simulated. Nothing is charged or sent.
- Data is saved in your browser (localStorage). **Reset demo** restores it.

## What production would need
A backend with accounts and a database, real maps and routing, GPS tracking over WebSockets, a payment provider, push notifications and document checks.
