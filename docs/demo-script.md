# Golden Sprout: 8-minute demo for the school owner

One app, two experiences. The app shows each person only what their role needs. Have two phones (or sign out between steps).

## Before you start
- API running (`npm run dev` in ApiDayCare), migration applied (`npm run migration:up`), demo data seeded (`npm run seed:ops`, keep the printed passwords).
- Phone and computer on the same Wi-Fi; `.env` `DEV_HOST` points at the API.

## 1. The owner runs the school from a phone (3 min)
1. Sign in with the owner account. The app opens on **Today**: who is in the building, who is still to arrive, who is absent.
2. Tap a **room**: the board shows every child with allergy and medicine flags. Tap **Sign in** on a child, **Absent** on another (pick a reason). The numbers on Today change.
3. **Pickup**: scan the parent's QR from their phone (or type the six-digit code), release the child. As owner/manager, show "Someone else": it asks for photo ID.
4. **Fees**: families sorted by who owes most. Open one, **Record payment**, see the receipt number.
5. **Chat**: show the switch "Staff may message parents". Leave it off for step 3 below.

## 2. A teacher does the day from a phone (2 min)
1. Sign in as a teacher. The app is smaller: **Room, Day, Chat, More**. Only their own room appears.
2. **Day**: select children, add *Lunch · Ate most*, add a *Nap · 1h*. Open one child, set a mood, write a note, **Send to the family**.
3. **Report an incident** on one child.
4. **Chat**: there is no "+" button: the owner's switch is off, so the teacher can reply but not start. Now turn the switch on as the owner: the "+" appears.

## 3. A parent sees it at once (2 min)
1. Sign in as the parent. **Today** shows the meals, the nap and the note the teacher just sent.
2. **Chat → New message**: "Message the teacher". Reply from the teacher's phone and show it arrive.
3. Pickup pass, fees, calendar, Kids games: the parent app is unchanged.

## What to say
- Nothing the teacher can do reaches another room: the server checks, not just the app.
- Parents can always write. The owner decides whether staff may start a conversation.
- A switched-off account is signed out within minutes.

## Not in this version (say so if asked)
- Camera and QR scanner were built but not yet tried on a real phone: rehearse once before the demo.
- No signal: sign-ins and absences are saved on the phone and sent when the signal returns (try it with flight mode). Releasing a child, messages, money and photos need a connection. The roster must have been opened once while online.
- Push notifications to staff phones.
