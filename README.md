<div align="center">

# Backstage

**Order food for your whole college event in one go.**

Type your event in one line. Backstage plans the food, collects everyone's share,<br>
gets the delivery approved and places one Swiggy order.

<br>

<a href="https://backstage-y13i.onrender.com"><img src="https://img.shields.io/badge/Live%20demo-backstage--y13i.onrender.com-FF5200?style=for-the-badge" alt="Live demo"></a>

<br><br>

<img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs" alt="Next.js">
<img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React">
<img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
<img src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind">
<img src="https://img.shields.io/badge/Swiggy-MCP-FF5200?style=flat-square" alt="Swiggy MCP">
<img src="https://img.shields.io/badge/Node-22-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node 22">

<br><br>

**Team Creed** · Amrita Vishwa Vidyapeetham · Swiggy Food for Thought 2.0

<br>

<img src="docs/landing.jpg" alt="Backstage landing page" width="860">

</div>

<br>

## The problem

Every club event's food runs on one WhatsApp group and one tired organizer. They:

- ask who eats veg, non-veg or Jain
- chase everyone for ₹120 each, often after paying first
- guess how much food to order
- get the rider stopped at the gate on a closed campus
- wait weeks to get the money back from the college

Swiggy is built for one person ordering one meal. Backstage is built for the organizer.

## How it works

<table>
<tr>
<td align="center" width="20%"><h3>1. Plan</h3>Three costed plans from Swiggy restaurants, within budget, diet split counted</td>
<td align="center" width="20%"><h3>2. Collect</h3>One RSVP link. Each guest picks a meal, pays a share, gets a meal token</td>
<td align="center" width="20%"><h3>3. Permit</h3>The faculty coordinator approves in one tap. Security gets a gate slip</td>
<td align="center" width="20%"><h3>4. Order</h3>One Swiggy order for the people who paid, plus Instamart supplies</td>
<td align="center" width="20%"><h3>5. Close</h3>Meals handed out by code. The reimbursement pack writes itself</td>
</tr>
</table>

<div align="center">
<br>
<img src="docs/plans.jpg" alt="Three costed food plans for one brief" width="760">
<br><sub>Three plans for "Coding club meetup, Friday 6 pm, 45 people, ₹120 a head, half veg, 3 Jain"</sub>
</div>

## On the phone

<table>
<tr>
<td align="center"><img src="docs/token.jpg" width="190" alt="Meal token"><br><b>Guest</b><br><sub>meal token</sub></td>
<td align="center"><img src="docs/approve.jpg" width="190" alt="Approval letter"><br><b>Coordinator</b><br><sub>approves the delivery</sub></td>
<td align="center"><img src="docs/gate.jpg" width="190" alt="Gate slip"><br><b>Security</b><br><sub>checks the gate slip</sub></td>
<td align="center"><img src="docs/checkin.jpg" width="190" alt="Check-in"><br><b>Volunteers</b><br><sub>hand out meals by code</sub></td>
</tr>
</table>

## Built on Swiggy MCP

| Step | Swiggy MCP tools | What Backstage does |
| --- | --- | --- |
| Plan | `search_restaurants` `get_restaurant_menu` `fetch_food_coupons` | Finds bulk-pack restaurants near campus, prices three plans, counts the best coupon |
| Order | `update_food_cart` `apply_food_coupon` `get_food_cart` `place_food_order` | One cart for the people who paid, real bill, order only after the organizer confirms |
| Track | `track_food_order` | Live status on the organizer page and the gate slip |
| Supplies | `search_products` `update_cart` `get_cart` (Instamart) | Plates, spoons and water in the same delivery window |

Every call goes through one gateway and shows in the app's **Swiggy MCP** activity panel.

```
Phones and laptops  ──▶  Backstage web app  ──▶  Swiggy MCP
organizer, guests,       brief reader, planner,   Food + Instamart,
coordinator, security    ledger, letters          organizer's own account
```

## Data modes

Switch in **Settings**.

| Mode | What it uses |
| --- | --- |
| Sample data | Built-in restaurants and prices. Works offline, no login. This is what the live demo runs. |
| Replay | Swiggy replies recorded during an earlier live session. |
| Live | Real Swiggy MCP calls after logging in with phone and OTP on Swiggy's own page. |

Placing an order stays simulated unless `ALLOW_REAL_ORDERS=true`, because real Swiggy orders cannot be cancelled. Guest payments are always simulated.

The one-line brief is read by the free Gemini tier, then Groq as a backup, then built-in rules if neither key is set. Menus, prices and coupons always come from Swiggy, never from the AI.

## Run it locally

Needs Node 22.5 or later (data is stored with the built-in `node:sqlite`).

```bash
npm install
cp .env.local.example .env.local   # optional: free Gemini or Groq keys
npm run dev
```

Open http://localhost:3000.

## Deploy

The live demo runs on Render's free plan: build `npm install && npm run build`, start `npm run start`, and set `NODE_VERSION=22.16.0`. The free plan sleeps when idle, so the first load can take a minute, and demo data resets on restart.

## Project layout

| Path | What is in it |
| --- | --- |
| `src/app/page.tsx` | Landing page |
| `src/app/studio` | Organizer app: events, the five-step event page, sponsors, settings |
| `src/app/r`, `t`, `a`, `g`, `c` | Phone pages: RSVP, meal token, coordinator approval, gate slip, volunteer check-in |
| `src/app/pack` | Printable reimbursement pack |
| `src/lib/swiggy` | Swiggy MCP client, OAuth login, sample data and the mode-switching gateway |
| `src/lib/planner.ts` | Builds and costs the three plans, and sizes the final order |

<br>

<div align="center">
<sub>A student concept for Swiggy Food for Thought 2.0. Not an official Swiggy product.<br>Photos and video are free stock from Pexels, see <a href="MEDIA_CREDITS.md">MEDIA_CREDITS.md</a>.</sub>
</div>
