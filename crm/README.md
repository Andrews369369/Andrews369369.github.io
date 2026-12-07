# Leadflow: AI lead CRM for any service business (concept demo)

A single-page demo of an AI front desk that works across **8 industries**. New leads from WhatsApp, Instagram, the website, email and phone calls land in one inbox:
- the AI replies in seconds, scores the lead with visible reasons, and offers real calendar slots
- customers book themselves
- complaints are handed to a person

| Industry | Fictional business | What gets booked | Urgent trigger |
|---|---|---|---|
| Dental clinic | Northwind Dental | Appointment | Tooth pain, swelling |
| Real estate | Skyline Realty | Site visit | Loan approved, ready to move |
| Salon & spa | Velvet Salon & Spa | Appointment | Last-minute (tonight, ASAP) |
| Gym & fitness | PulseFit | Free trial session | Ready to join today |
| Coaching institute | Brightpath Academy | Counselling session | Admission deadline |
| Car dealership | Torque Motors | Test drive | Ready to buy, loan approved |
| Law firm | Mehta & Associates | Consultation | Notice, hearing date |
| Home services | FixRight | Technician visit | Leak, no cooling, sparking |

Each industry has its own pipeline wording (e.g. *Site visit* and *Closed* for real estate), services and prices (including lakh/crore values), urgent rules, call scripts, demo leads and colour theme. All of them run on the same lead engine.

**Open `index.html` in a browser.** There is no build, no backend and no API key. Pick an industry on first visit, or switch anytime from the sidebar. You can deep-link to one with a hash, e.g. `index.html#law` or `#realestate`. Each industry's data is saved separately in your browser (localStorage); the ↻ button resets the current one.

## What to click
1. **Simulate lead** (or turn on **Live demo**): watch a lead arrive, get an AI reply, turn hot, pick a slot and move to the booked stage.
2. **Inbox → Test as customer:** type anything a customer might say. Some examples:
   - "Price for a 3 BHK? Can we visit Saturday morning?" (real estate)
   - "Fees? Can we meet Friday after 5?" (law)

   You'll see the reply, the price and matching slots. Then reply "2nd one please" and the booking is made.
3. **Open any lead:**
   - the score breakdown (why it's hot or cold)
   - the next best action
   - the call summary with action items (on phone-call leads)
   - the timeline
4. **Pipeline:** drag cards between stages.
5. **Calendar / Automations / Analytics:** all numbers are calculated live from the demo data.

## How the "AI" works (and what production would change)
This demo uses a small, readable rule engine so every decision can be explained, and it runs offline for free:
- `analyze()` and `draftReply()` are in `index.html`.
- Per-industry knowledge (services, prices, keywords, hours, reply templates) is in `industries.js`.

The engine detects:
- **intent:** urgent, complaint, booking, pricing, info
- **the service asked about**
- **timeframe and day/time preferences** ("Saturday morning", "after 7")
- **sentiment**

The score is the sum of the listed reasons (0–99). The demo leads are created by replaying customer messages through the same engine, so every seeded reply is real output, not hand-written.

**Adding a new industry** means adding one config object to `industries.js`. No engine changes are needed.

In production I would:
- **Replies:** use an LLM (Claude or OpenAI), grounded on the business's price list and FAQ, with the same guardrails kept in code: no final prices without an inspection or consultation, no legal or medical advice, and complaints go to a human.
- **Channels:** connect the WhatsApp Business API, Instagram, a website form webhook and email.
- **Calls:** transcribe them with a speech-to-text service.
- **Bookings:** sync with Google Calendar or the business's own booking system.
- **Data:** store everything in Postgres with a proper backend.

## Honest status
- Fictional businesses, people and prices. Not connected to any real service.
- The rules are tuned for the scripted scenarios plus common phrasings; unusual wording may get a generic reply. That is exactly the gap an LLM fills.

## Live
<https://andrews369369.github.io/crm/> (GitHub Pages). Deep-link an industry with a hash, e.g. `/crm/#realestate`.

## Portfolio description (for Freelancer / Upwork)
> **Leadflow: AI lead CRM for clinics, real estate, salons, gyms, coaching, car dealers, law firms and home services**
>
> Built an AI front-desk CRM with one engine and 8 industry setups. Leads from WhatsApp, Instagram, the website, email and calls arrive in one inbox:
> - The AI replies in seconds, answers price questions, and offers live calendar slots that match the customer's preferred day and time.
> - Customers book themselves (appointments, site visits, test drives, trial sessions), with reminders 24 h and 2 h before.
> - Every lead gets an explainable score (hot / warm / cold, with the reasons).
> - Calls become summaries with action items.
> - Complaints automatically pause the AI and alert a manager.
> - A drag-and-drop pipeline, automations and live analytics are included.
>
> Live demo: <https://andrews369369.github.io/crm/>
>
> Stack: HTML/CSS/JavaScript (demo). Production design: LLM (Claude/OpenAI) + WhatsApp Business API + Postgres + calendar sync.

## 90-second demo video script
1. (0–10 s) The industry picker: "One AI front desk for any service business." Pick **Dental clinic**.
2. (10–30 s) Click **Simulate lead**: a WhatsApp message about tooth pain arrives. The AI replies with same-day slots, the patient picks one, and the card moves to *Booked*.
3. (30–50 s) Switch to **Real estate**. Inbox → **Test as customer**: type a price + Saturday question, then show the reply and the site-visit booking.
4. (50–70 s) Switch to **Law firm** and open the phone-call lead: the score breakdown, then the call summary and action items.
5. (70–90 s) Simulate a complaint: the AI stops and a manager is alerted. End on Analytics.
