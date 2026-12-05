// Composition root. Swap InMemory* for Http* here when the API exists; nothing else changes.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { config } from './config'
import { ApiClient, SessionEvents } from '../infrastructure/http/ApiClient'
import { HttpAlerts, NoAlerts } from '../infrastructure/http/HttpAlerts'
import { PushRegistration } from '../infrastructure/device/PushRegistration'
import { HttpBillingRepository } from '../infrastructure/http/HttpBillingRepository'
import { HttpChildRepository } from '../infrastructure/http/HttpChildRepository'
import { HttpDailySheetRepository } from '../infrastructure/http/HttpDailySheetRepository'
import { HttpCalendarRepository } from '../infrastructure/http/HttpCalendarRepository'
import { HttpPickupRepository } from '../infrastructure/http/HttpPickupRepository'
import { HttpCollectorRepository } from '../infrastructure/http/HttpCollectorRepository'
import { HttpPhotoRepository } from '../infrastructure/http/HttpPhotoRepository'
import { QueuedSchoolDesk } from '../infrastructure/http/QueuedSchoolDesk'
import { AsyncStorageQueueStore } from '../infrastructure/device/AsyncStorageQueueStore'
import { HttpHealthRepository } from '../infrastructure/http/HttpHealthRepository'
import { HttpMessageRepository } from '../infrastructure/http/HttpMessageRepository'
import { HttpNurseryRepository } from '../infrastructure/http/HttpNurseryRepository'
import * as none from '../infrastructure/http/NotAvailable'
import { HttpIdentityRepository } from '../infrastructure/http/HttpIdentityRepository'
import { KeychainBiometricLock } from '../infrastructure/device/KeychainBiometricLock'
import { KeychainTokenStore } from '../infrastructure/device/KeychainTokenStore'
import { systemClock } from '../domain/shared/Clock'
import * as mem from '../infrastructure/inMemory/repositories'
import { AsyncStorageThemeStore } from '../infrastructure/device/AsyncStorageThemeStore'
import { AsyncStorageOnboardingStore } from '../infrastructure/device/AsyncStorageOnboardingStore'
import { AsyncStorageOutboxStore } from '../infrastructure/device/AsyncStorageOutboxStore'
import { AsyncStorageNotificationPrefsStore } from '../infrastructure/device/AsyncStorageNotificationPrefsStore'
import { ManualConnectivity } from '../infrastructure/device/ManualConnectivity'
import { AcknowledgeIncident, GetHealthHub, GetInsights, ListEventsWithPending, NotificationSettings, Outbox, ReplyToEvent, SignConsent } from '../application/careUseCases'
import { AsyncStorageLearningStore } from '../infrastructure/device/AsyncStorageLearningStore'
import { InMemoryLearningRepository } from '../infrastructure/inMemory/learningRepository'
import { TtsSpeaker } from '../infrastructure/device/TtsSpeaker'
import { ChangeKidsSettings, FinishRound, GetLearningHome, GetWordLibrary, NewGate, Narrator, SetSessionLength, StartRound, ToggleHomeActivity } from '../application/learningUseCases'
import { HtmlPdfReceiptPrinter } from '../infrastructure/print/HtmlPdfReceiptPrinter'
import { Account, BuildReceipt, GetPickupPass, GetStory, PrintReceipt, GetBillingSummary, GetToday, ListChildren, ListCollectors, ListPhotos, ListThreads, PayInvoice, ReadThread, SendMessage, SignIn, StartThread, SubmitAbsenceNotice } from '../application/useCases'

export function buildContainer() {
  const clock = systemClock
  // Real sign-in, children, today's sheet, fees, calendar and nursery details from the API. What the server cannot serve yet shows nothing, never sample data (sample data only when config.demo).
  const events = new SessionEvents()
  const tokens = new KeychainTokenStore(AsyncStorage)
  const api = new ApiClient(config.apiBase, tokens, events)
  const children = config.demo ? new mem.InMemoryChildRepository() : new HttpChildRepository(api)
  const sheets = config.demo ? new mem.InMemoryDailySheetRepository() : new HttpDailySheetRepository(api)
  const notices = config.demo ? new mem.InMemoryAbsenceNoticeRepository() : new none.NoAbsenceNotices()
  const photos = config.demo ? new mem.InMemoryPhotoRepository() : new HttpPhotoRepository(api)
  const messages = config.demo ? new mem.InMemoryMessageRepository() : new HttpMessageRepository(api)
  const billing = config.demo ? new mem.InMemoryBillingRepository() : new HttpBillingRepository(api)
  const collectors = config.demo ? new mem.InMemoryCollectorRepository() : new HttpCollectorRepository(api)
  const identity = config.demo ? new mem.InMemoryIdentityRepository() : new HttpIdentityRepository(api, tokens, AsyncStorage)
  const lock = config.demo ? new mem.InMemoryBiometricLock() : new KeychainBiometricLock(tokens, AsyncStorage)
  const calendar = config.demo ? new mem.InMemoryCalendarRepository() : new HttpCalendarRepository(api)
  const development = config.demo ? new mem.InMemoryDevelopmentRepository() : new none.NoDevelopment()
  const nursery = config.demo ? new mem.InMemoryNurseryRepository() : new HttpNurseryRepository(api)
  const pickup = config.demo ? new mem.InMemoryPickupRepository() : new HttpPickupRepository(api)
  const health = config.demo ? new mem.InMemoryHealthRepository() : new HttpHealthRepository(api)
  const insights = config.demo ? new mem.InMemoryInsightsRepository() : new none.NoInsights()
  const connectivity = new ManualConnectivity()
  const outbox = new Outbox(new AsyncStorageOutboxStore(), connectivity, health, calendar)
  const learningStore = new AsyncStorageLearningStore()
  const healthHub = new GetHealthHub(health, outbox, clock)
  return {
    clock,
    themeStore: new AsyncStorageThemeStore(),
    onboardingStore: new AsyncStorageOnboardingStore(),
    getLearning: new GetLearningHome(new InMemoryLearningRepository(), learningStore, clock),
    startRound: new StartRound(learningStore, clock, Math.random),
    finishRound: new FinishRound(learningStore, clock),
    toggleHomeActivity: new ToggleHomeActivity(learningStore),
    setSessionLength: new SetSessionLength(learningStore),
    changeKidsSettings: new ChangeKidsSettings(learningStore),
    getWordLibrary: new GetWordLibrary(learningStore),
    narrator: new Narrator(new TtsSpeaker()),
    newGate: new NewGate(Math.random),
    connectivity,
    outbox,
    getHealth: healthHub,
    acknowledgeIncident: new AcknowledgeIncident(health, outbox, clock),
    signConsent: new SignConsent(health, outbox, clock),
    getInsights: new GetInsights(insights, clock),
    notifications: new NotificationSettings(new AsyncStorageNotificationPrefsStore()),
    nurseryProfile: () => nursery.profile(),
    listEvents: new ListEventsWithPending(calendar, outbox),
    respondToEvent: new ReplyToEvent(outbox, clock),
    getStory: new GetStory(development, clock),
    getPickupPass: new GetPickupPass(pickup),
    buildReceipt: new BuildReceipt(billing, nursery, children),
    printReceipt: new PrintReceipt(new HtmlPdfReceiptPrinter()),
    sessionEvents: events,
    signIn: new SignIn(identity, lock),
    account: new Account(identity, lock),
    listChildren: new ListChildren(children),
    getToday: new GetToday(sheets, clock),
    listPhotos: new ListPhotos(photos),
    alerts: config.demo ? new NoAlerts() : new HttpAlerts(api, AsyncStorage),
    push: new PushRegistration(api),
    /** The child's ID card pictures the front desk saved; null until they exist. */
    cardSource: (childId: string, side: 'front' | 'back') => (config.demo ? Promise.resolve(null) : api.imageSource(`/children/${childId}/card/${side}`)),
    listThreads: new ListThreads(messages),
    readThread: new ReadThread(messages),
    sendMessage: new SendMessage(messages),
    startThread: new StartThread(messages),
    getBilling: new GetBillingSummary(billing, clock),
    payInvoice: new PayInvoice(billing),
    submitAbsence: new SubmitAbsenceNotice(notices, clock),
    listCollectors: new ListCollectors(collectors),
    school: new QueuedSchoolDesk(api, new AsyncStorageQueueStore(), () => api.userId()),
  }
}
export type Container = ReturnType<typeof buildContainer>
