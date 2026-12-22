# Backstage

Order food for your whole college event in one go.

Backstage is a prototype for students who run campus events. The organizer types the event in one line, and Backstage:

1. Plans the food: three costed plans from restaurants that deliver to the campus gate, with veg, non-veg and Jain counted separately and the budget treated as a hard limit.
2. Collects RSVPs and each guest's share through one link, and gives every guest a meal token.
3. Writes the delivery request for the faculty coordinator, who approves it from a link. Security gets a gate slip.
4. Sizes the order from real RSVPs and the club's no-show history, builds the Swiggy cart (plus plates and water from Instamart) and places one order.
5. Closes the books: meal tokens become the attendance sheet, and the bill, payments and approval become a printable reimbursement pack.

Restaurants, menus, coupons, carts, bills and tracking come from Swiggy's MCP servers. Every call shows in the app's activity panel.

Built for Swiggy's Food for Thought 2.0 case competition. Not an official Swiggy product.

## Run it

Needs Node 22 or later (the app stores data with the built-in `node:sqlite`).

```bash
npm install
cp .env.local.example .env.local   # optional: add free Gemini or Groq keys
npm run dev
```

Open http://localhost:3000. Guests' phones on the same Wi-Fi can open the RSVP and token links directly.

## Three data modes

Switch in **Settings**.

| Mode | What it uses |
| --- | --- |
| Sample data | Built-in invented restaurants and prices. Works offline, no login. |
| Replay | Swiggy replies recorded during an earlier live session. |
| Live | Real Swiggy MCP calls after you log in with your phone and OTP on Swiggy's own page. |

Placing an order stays simulated unless `ALLOW_REAL_ORDERS=true` is set, because real Swiggy orders cannot be cancelled. Guest payments are always simulated.

## Reading the brief

With `GEMINI_API_KEY` (or `GROQ_API_KEY` as a fallback) set, a free-tier model reads the one-line brief and sorts dishes into mains, sides and drinks. Without a key, built-in rules do the same job. Only the brief and dish names are sent.

## Project layout

| Path | What is in it |
| --- | --- |
| `src/app/page.tsx` | Landing page |
| `src/app/studio` | Organizer app: events, the five-step event page, sponsors, settings |
| `src/app/r`, `t`, `a`, `g`, `c` | Phone pages: RSVP, meal token, coordinator approval, gate slip, volunteer check-in |
| `src/app/pack` | Printable reimbursement pack |
| `src/lib/swiggy` | Swiggy MCP client, OAuth login, sample fixtures and the gateway that switches modes |
| `src/lib/planner.ts` | Builds and costs the three plans, and sizes the final order |

Media credits are in [MEDIA_CREDITS.md](MEDIA_CREDITS.md).
