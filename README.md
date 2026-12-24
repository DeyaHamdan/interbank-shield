# InterBank Shield

InterBank Shield is a frontend-only demonstration of a proposed Jordanian interbank fraud-screening service. The ten workspaces share a deterministic simulation of six banks named in the [Central Bank of Jordan directory](https://cbj.gov.jo/ar/Pages/Bankingsectorguide). All account histories, alerts, identities, and analyst records are fictional.

## Follow a transfer in the Command Center

The network opens on TX-48281. The upper banks supply context, and the foreground shows its sender, screening gateway, and recipient. Select the prior credit for the statement entry. The receipt shows how much reached the recipient. Open the checks to see which signals contributed to the score. The investigation graph and its numbered ledger open the underlying records. Changing the transaction updates the entire route. For Arabic, select العربية in the header or open index.html?lang=ar.

## Open the application

Open **dist/index.html** in a modern browser for the production application. The build embeds JavaScript, styles, icons, and the Latin font in that file. It can be copied to a disconnected computer and opened directly.

To develop from source, use **Node.js 24 LTS** and npm. Installing dependencies for the first time requires access to the npm registry.

```sh
npm ci
npm run dev
```

Open the localhost address printed by Vite. Use the language menu in the header to switch between English and Arabic. The simulation and notes live in browser memory. Reloading the application or confirming Reset restores the initial dataset.

## Run a demonstration

1. Open **Simulation controls** in the Command Center. Select a scenario, sending bank, receiving bank, and amount.
2. Click **Initiate simulated transfer**. Select **View route** for the gateway path or **Inspect screening** to follow the fourteen checks. Pause, step, and change speed in the control center.
3. For a held case, open **AI Investigation Lab**, select the transfer, and run the investigation playback. Expand a tool call to inspect its arguments, fixture response, and evidence ID. Select a graph node or payment edge to inspect its record.
4. Open the linked case and select **Begin review**. Add an analyst note. Release or reject the held transfer and inspect its outcome in the transfer feed and audit timeline.

| Scenario                    | Initial bank policy at default amount | Evidence                                                        |
| --------------------------- | ------------------------------------- | --------------------------------------------------------------- |
| Normal transfer             | Execute                               | Amount and activity within the profile                          |
| Rapid fund forwarding       | Hold                                  | Recent inbound credit followed by an onward attempt             |
| Cross-bank fraud connection | Block                                 | Recipient account linked to a verified sandbox report           |
| Legitimate merchant         | Hold for review                       | High volume explained by a documented merchant settlement batch |
| Transaction splitting       | Hold                                  | Similar historical payments distributed across four accounts    |
| Scam proceeds collection    | Hold                                  | Verified victim reports plus a national watchlist match         |

The Lab can replay a completed investigation without moving funds. A verified report confirms a record match. Intent and account control can remain unverified.

## Financial crime intelligence

Beyond per-transfer screening, the platform now covers the central-bank mandate of detecting and stopping fraud networks and money-laundering typologies (all simulated):

- **Fraud Networks** maps a detected scam ring (NET-07, "Golden Gate") as an interactive graph: victim accounts feed money mules, mules feed a collection hub, and the hub routes funds to cash-out points. Select any node for its dossier (role, bank, risk, watchlist link, inbound/outbound flows). Each AML typology card — scam proceeds, mule networks, cross-bank layering, structuring, rapid movement, merchant anomalies — counts matching transfers and loads the pattern into the simulator. **Disrupt network** executes a joint enforcement order: every account is restricted across the six banks, victim banks are notified, and an STR package is prepared for the FIU. The disruption is recorded in the audit timeline.
- **Watchlists** manages the national fraud watchlist shared with participating banks: bank accounts, phone numbers, device fingerprints, and entities with their source (FIU, bank, sanctions list, verified victim report). Suspend or reactivate entries, add new ones, and track simulated matches. Every change is written to the audit timeline.
- **Enforcement** completes the stop side of the loop: when an analyst rejects a held transfer, the case file lists the executed actions — a freeze order on the sender account, a suspicious-transaction report (STR) filed with the Financial Intelligence Unit, and, for scam proceeds, notification of the victims' banks.
- The **Command Center** adds a Financial crime defense panel linking live network, watchlist, and enforcement posture.

## Data and simulation

- The initial snapshot contains 1,284 monitored transfers spanning 30 simulated days. The clock starts at 14:32:18 on 27 November 2026 in Amman. Each engine step advances it by one simulated second.
- Each monitored transfer has one ID across the network, screening results, case file, analytics, and audit events. Case IDs link to their transfer. Archived account-statement legs use distinct history IDs. Their balances precede the monitored ledger and their amounts are excluded from monitored-transfer KPIs.
- Bank balances start at 10 million JOD before applying the monitored ledger. Only executed records affect balances. Incoming transfers on hold or blocked have no credit entry. New transfers validate funds, and analyst releases respect active sender reservations.
- Screening starts at 8 points and adds the maximum weight in each independent indicator group, capped at 99. A score below 35 clears the transfer. Scores from 35 to 84 open an investigation and hold the transfer. Scores of 85 or higher open an investigation and block it. These thresholds are experimental.
- Screening duration is an illustrative engine timing derived from the amount and triggered checks. Playback speed controls presentation timing. Unavailable identity, location, or income data stays marked unavailable.
- The dashboard draws recent monitored routes. The dedicated route view advances the active packet through the gateway, screening, and bank policy. A held or blocked packet stops at policy. Money-flow graphs draw completed legs as solid arrows and unexecuted attempts as dashed lines.
- Analytics groups monitored records by initiation time. Cases and transfer outcomes reflect their current state. The default ledger uses JOD amounts with up to two decimal places.

## Project layout

| Path                     | Responsibility                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------ |
| src/model/data.ts        | Jordanian bank names, bilingual labels, scenario profiles, and advisory text              |
| src/model/screening.ts   | Indicator checks, grouped risk assessment, account statements, and mock tool results |
| src/model/crime.ts       | AML typologies, national watchlist entries, and the NET-07 scam-ring fixture       |
| src/model/store.ts       | Typed reducer, policy decisions, analyst review, watchlist, enforcement, audit       |
| src/components           | Interactive network, reusable UI, controls, detail drawers, and progress indicators  |
| src/views                | Dashboard, screening, investigation lab, cases, fraud networks, watchlist, analytics, audit |
| scripts/offline.mjs      | Build-time packaging for single-file offline use                                     |
| tests/simulation.test.ts | Domain checks for routing, score grouping, replay, settlement, and resets            |

React, TypeScript, Vite, Tailwind CSS, local shadcn-style UI primitives, Lucide, React Flow, Recharts, and Framer Motion power the frontend. The gateway is a proposed integration. JoPACC operates CliQ. The sandbox has no connection to production payments, CBJ systems, real models, or external services.

## Validate and build

```sh
npm run typecheck
npm test
npm run build
```

The build produces **dist/index.html**. To serve the production build over loopback, run `npm run preview`.
