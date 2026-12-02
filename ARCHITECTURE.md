# Parent app — architecture and design

React Native 0.88 · TypeScript only (no .js/.jsx in `src/`) · Domain-Driven Design · light and dark from the phone's theme.

## Layers (dependency arrows point inward)

```
presentation  →  application  →  domain
      ↘ infrastructure ↗            (domain knows nothing about the others)
```

- `src/domain/` — the language of the daycare, in pure TypeScript. Entities, value objects, repository
  *interfaces*, and domain services. No React, no fetch, no storage. Bounded contexts:
  - `child`        Child, Room, Guardian, KeyCarer
  - `dailySheet`   DailySheet, SheetEntry (Arrival, Feed, Nap, Nappy, Activity, Mood, Note)
  - `media`        Photo (with consent scope)
  - `messaging`    Thread, Message, Recipient (room lead / office)
  - `billing`      Money (Leone, integer minor units), Invoice, Receipt, PaymentMethod
  - `identity`     Session, OtpRequest
  - `shared`       Result<T, E>, branded Ids, Clock
- `src/application/` — use cases. One class per intent (`GetTodaySheet`, `SendMessage`, `PayInvoice`…),
  each depending only on domain interfaces. DTOs cross this boundary; screens never touch entities directly.
- `src/infrastructure/` — repository implementations. Today: `InMemory*` with realistic seed data so the app
  runs without a backend. Later: `Http*` against the API, swapped in `app/container.ts` with no UI change.
  Also device adapters (AsyncStorage for theme preference).
- `src/presentation/` — React. `design/` (tokens, theme, primitives), `screens/`, `components/`, `state/`.
- `src/app/` — composition root: providers, the DI container, navigation.

## Design tokens (`presentation/design/tokens.ts`)

Same identity as the website: lagoon teal brand, one sun-yellow accent, deep teal dark surfaces.
Every colour has a light and a dark value; the theme resolves from `useColorScheme()` unless the person
overrides it in Settings. Spacing on a 4pt grid; radii 12 / 20 / 28; type styles follow iOS Dynamic Type.

## Navigation

Root stack: `Auth` (phone → code) or `Main` (bottom tabs: Today · Photos · Messages · Fees · More).
Each tab has its own native stack with a large title; sheets for focused tasks (pay, absence notice).


## Care features (health, insights, offline)

- `domain/health`, `domain/insights`, `domain/outbox`, `domain/notifications`: plain types and rules (fever threshold, vaccine status, allergen clash, trend detection, safety alerts that cannot be switched off).
- `application/careUseCases.ts`: `GetHealthHub`, `AcknowledgeIncident`, `SignConsent`, `GetInsights`, `ReplyToEvent`, `NotificationSettings`, and `Outbox`, which sends a command now when online or stores it and sends it, oldest first, when the connection returns.
- `infrastructure/device`: AsyncStorage outbox and preference stores, and `ManualConnectivity` (a stand-in until NetInfo is added).
- Screens: Health, Insights, Notifications; `OfflineBanner` floats above the tab bar.

## Learning and Kid Mode

- `domain/learning/Learning.ts`: all game rules as pure functions (question generators for counting, colours, shapes and first sounds; memory-pairs state machine; stars; level unlocking; the grown-up gate; screen-time break). Seeded RNG makes rounds reproducible in tests.
- `application/learningUseCases.ts`: `GetLearningHome`, `StartRound`, `FinishRound`, `ToggleHomeActivity`, `SetSessionLength`, `NewGate`.
- `infrastructure`: `AsyncStorageLearningStore` (progress per child, screen-time setting; stays on the phone) and `InMemoryLearningRepository` (four rotating weekly themes until the office can publish them).
- Presentation: `LearnScreen` (parent tab), `KidsScreen` (full-screen Kid Mode with its own timer and gate), `presentation/kids/*` (game components).

### Voice, word bank and practice (Learning v2)
- `domain/learning/Words.ts` is the word bank (categories, emoji pictures). `Mastery.ts` is a Leitner-style box (0–4; known at 3+) that weights which words come up next, so harder words appear more often. `Random.ts` gives seeded rounds that can be replayed in tests. `Speech.ts` defines the `Speaker` port and the phrases it says.
- `application/learningUseCases.ts`: `Narrator` (say, queue, mute) sits over `Speaker`; `GetWordLibrary` feeds Name it; `FinishRound` returns stars, streak and whether the daily goal was met; `ChangeKidsSettings` stores voice, goal and session length. The weekly parent report is built in the domain from stored rounds.
- `infrastructure/device/TtsSpeaker.ts` is the only file that knows about `react-native-tts`. It never throws, so if there is no voice the app stays silent and keeps working.
- Games: Listen and tap, Name it (touch a picture to hear it, with a Slowly button), and the existing games, which now speak too. Progress stays on the phone.
