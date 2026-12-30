# Prototype

A working demo of the museum's visitor app and its ticket automation, in English and Arabic.

Payment and email are simulated. Prices, visitors and sales are invented. The Artists section uses facts about real artists.

## Try it now

Open a file, press **Download raw file**, then double-click the downloaded file. You need only a browser.

| Demo | What it shows |
|---|---|
| [**museum-app.html**](open-in-browser/museum-app.html) | The full app: booking, events, art hunt, virtual tour, shop, artists and staff pages |
| [**ticket-automation-demo.html**](open-in-browser/ticket-automation-demo.html) | The short demo for class: one booking becomes a ticket, a sale record, a gate check and a result |

In the full app, the bar at the top opens the staff pages and starts the demo again. Data stays in your browser.

## What it looks like

![Home page of the app](screenshots/app-home.png)

### Visitor pages

| Booking | Ticket with QR code |
|---|---|
| ![Booking](screenshots/app-booking.png) | ![Ticket with QR code](screenshots/app-ticket.png) |

| Virtual tour | Art hunt |
|---|---|
| ![Virtual tour](screenshots/app-virtual-tour.png) | ![Art hunt](screenshots/app-art-hunt.png) |

| Events | Artists |
|---|---|
| ![Events](screenshots/app-events.png) | ![Artists](screenshots/app-artists.png) |

| Shop | The design before and after our changes |
|---|---|
| ![Shop](screenshots/app-shop.png) | ![The design before and after our changes](screenshots/design-before-and-after.png) |

### On a phone

<p>
<img src="screenshots/app-phone-english.png" width="300" alt="Home page on a phone, in English">
<img src="screenshots/app-phone-arabic.png" width="300" alt="Home page on a phone, in Arabic">
</p>

### Staff pages

| Results | Ticket desk |
|---|---|
| ![Results](screenshots/app-staff-results.png) | ![Ticket desk](screenshots/app-staff-desk.png) |

![Gate ticket check](screenshots/app-staff-gate.png)

### The short ticket demo

The middle column shows what the system does by itself.

| Before booking | After booking and the gate check |
|---|---|
| ![Before booking](screenshots/ticket-demo-1-booking.png) | ![After booking and the gate check](screenshots/ticket-demo-2-gate.png) |

## Folders

| Folder | What is in it |
|---|---|
| [open-in-browser/](open-in-browser/) | The two demos |
| [source-code/](source-code/) | The code of the full app |
| [build-kit/](build-kit/) | The prompts and sample files that built the app in Google AI Studio |
| [artists/](artists/) | 74 modern Egyptian artists, with sources |
| [screenshots/](screenshots/) | Pictures for slides and documents |

The [Prototype Guide](../deliverables/phase-2-strategy-development/2.6-Prototype-Guide.pdf) explains the demo and the workflows.

## Run the code

You need Node.js 22 or later.

```bash
cd prototype/source-code
cp firebase-applet-config.example.json firebase-applet-config.json
npm install --legacy-peer-deps
npm run dev        # opens on http://localhost:3000
npx vitest run     # 118 tests
```

- The app keeps its data in memory, so it needs no database. A restart begins again with the sample day.
- Visitor pages work with the example file. Staff sign-in needs your own Firebase project: put its values in `firebase-applet-config.json`, and put the staff emails in `STAFF_MANAGER_EMAILS`.
- Git ignores `firebase-applet-config.json`. Never commit the real one.

## What is not real yet

- Card payment, ticket emails and delivery.
- The n8n workflows. They are designed in the guide, but not built.
- Tests with many visitors at once, and a check of the Arabic by a native reader.
