export interface User {
  id: number
  username: string
  email: string
  location: string
  state: string
  email_confirmed: boolean
  alert_digest_email_enabled: boolean
  rare_sightings_email_enabled: boolean
  push_watchlist_enabled: boolean
  push_notable_enabled: boolean
  push_notable_batched: boolean
  push_first_of_season: boolean
  /** When the short post-signup setup was finished or skipped; null until then. */
  onboarded_at?: string | null
  push_lifer_enabled?: boolean
  migration_email_enabled: boolean
  push_quiet_start: number | null
  push_quiet_end: number | null
  timezone: string | null
  /** BCP-47 ('es-MX', 'fr-CA'); null follows the browser. Bird names follow it now, the rest of the app once its catalog exists. */
  locale?: string | null
  created_at: string
  updated_at: string
  /** Whether any passkey is on the account. */
  hasPasskey?: boolean
  /** How far rare-bird and lifer alerts reach past the county (0, 15 or 30 mi), and from where (null: the county's center). */
  range_mi?: number
  home_lat?: number | null
  home_lng?: number | null
  /** Rare-bird alerts (push and email) wait until a report has proof: a reviewer's OK, a photo, or a second birder. */
  rare_alerts_need_proof?: boolean
  /** Rare-bird alerts (the notable push and the uncommon sightings email) leave out birds already on the life list; starred birds still come through. */
  notable_skip_seen?: boolean
  /** The saved place the person switched to by hand ("I'm here now"); null at home. */
  activePlace?: ActivePlace | null
  /** While away at a place, whether the home area keeps alerting too. */
  keep_home_alerts?: boolean
  /** Emails when an event starts and the day before it ends. */
  trip_emails_enabled?: boolean
  /** An event happening today (a Big Day, solo or with friends), for the home banner and the tally. */
  activeEvent?: ActiveEvent | null
  /** An event starting within the week, for "Chiricahuas in 3 days · Plan it". */
  upcomingEvent?: { id: Id; name: string; starts_on: string } | null
  /** An event that just ended and hasn't been welcomed home yet. */
  lastEvent?: { id: Id; name: string; ended_on: string } | null
}

export type Id = number | string

/** Dates at a saved place (YYYY-MM-DD, both days included); the place switches on by itself between them. */
export interface PlaceTrip {
  id: Id
  starts_on: string
  ends_on: string
  active: boolean
  /** A Big Day is one date; an ordinary trip a span. */
  kind?: 'trip' | 'bigday'
  /** A daily scouting report of the place's target birds, from scout_days before the trip. */
  scout?: boolean
  scout_days?: number
  /** The day scouting starts (from the server). */
  scout_from?: string | null
}

/** What a trip form sends. */
export interface PlaceTripInput {
  starts_on: string
  ends_on: string
  kind?: 'trip' | 'bigday'
  scout?: boolean
  scout_days?: number
}

/** A place the person goes besides home ("Colorado (work)"), with its own area, reach and target birds. */
export interface SavedPlace {
  id: Id
  name: string
  state: string
  location: string
  range_mi: number
  home_lat: number | null
  home_lng: number | null
  targets: string[]
  /** Trips are events now; older answers may still carry them. */
  trips?: PlaceTrip[]
  /** How many birds are on the place's own seen list (like a state list). */
  seenCount?: number
  /** What counts as new for target suggestions and Lifers first there: new in life, or new at this place. */
  lifers_scope?: LifersScope
}

export type LifersScope = 'life' | 'place'

export interface PlaceInput {
  name: string
  state: string
  location: string
  range_mi?: number
  lifers_scope?: LifersScope
}

export interface ActivePlace {
  id: Id
  name: string
  state: string
  location: string
  via: 'trip' | 'manual' | 'event'
  trip?: { starts_on: string; ends_on: string }
}

/** Suggested target birds for a place: species codes, or records that carry their names too. */
export type PlaceSuggestion = string | { speciesCode: string; comName?: string; days?: number; sampled?: number }

export type EmailPreference = 'alert_digest_email_enabled' | 'rare_sightings_email_enabled' | 'migration_email_enabled'
export type PushPreference = 'push_watchlist_enabled' | 'push_notable_enabled' | 'push_first_of_season' | 'push_lifer_enabled'

export interface UserPatch {
  active_place_id?: Id | null
  keep_home_alerts?: boolean
  trip_emails_enabled?: boolean
  event_return_seen?: boolean
  range_mi?: number
  rare_alerts_need_proof?: boolean
  notable_skip_seen?: boolean
  home_lat?: number | null
  home_lng?: number | null
  email?: string
  state?: string
  location?: string
  alert_digest_email_enabled?: boolean
  rare_sightings_email_enabled?: boolean
  push_watchlist_enabled?: boolean
  push_notable_enabled?: boolean
  push_notable_batched?: boolean
  push_first_of_season?: boolean
  push_lifer_enabled?: boolean
  migration_email_enabled?: boolean
  push_quiet_start?: number | null
  push_quiet_end?: number | null
  timezone?: string
  locale?: string | null
  onboarded?: true
}

/** A bird as stored in our database, or as assembled from eBird taxonomy plus image and wiki lookups. */
/** Where a species lives, how to find it, and the time of day that pays. */
export interface BirdTips {
  habitat: string
  look: string
  time: string
}

export interface Bird {
  id?: number
  speciesCode: string
  comName: string
  sciName: string
  category?: string
  order?: string
  familyCode?: string
  familyComName?: string
  familySciName?: string
  birdImg?: string | null
  wikiURL?: string | null
  taxonOrder?: number | null
  /** Set on the saved view only: most recent nearby observation date. */
  lastObserved?: string
  /** On the life list page: the day it went on the list. */
  firstSeen?: string | null
  /** Field craft for the species, from the API; null for species we have none for. */
  tips?: BirdTips | null
  /** ABA Checklist code (3-5 are shown), or null. */
  aba?: number | null
}

/** One row from eBird's recent observations endpoints. */
export interface Observation {
  speciesCode: string
  comName: string
  sciName: string
  locId: string
  locName: string
  obsDt: string
  howMany?: number
  lat: number
  lng: number
  obsValid: boolean
  obsReviewed: boolean
  locationPrivate: boolean
  subId: string
  /** ABA Checklist code, on notable sightings (3, 4 and 5 are shown); null when not on the list. */
  aba?: number | null
  /** What a notable report rests on, when the server says. */
  evidence?: Evidence | null
}

/** Whether an eBird reviewer has confirmed a report, whether it has a photo or recording, and how many birders reported it. */
export interface Evidence {
  /** null for an ordinary report eBird never flagged for review: no label either way. */
  confirmed: boolean | null
  media: boolean
  birders: number
}

export interface Region {
  code: string
  name: string
  /** The province itself, standing in as the one area where eBird has no counties for it. */
  whole?: boolean
}

/** A country eBird covers. */
export interface Place {
  code: string
  name: string
}

/** A province, with the code the app keeps for it ('GA', 'GB-ENG') and eBird's own ('US-GA', 'GB-ENG'). */
export interface Province {
  code: string
  region: string
  name: string
}

/** Where someone birds: an eBird county-level area, its kept state, and how eBird names it. */
export interface Area {
  location: string
  state: string
  country: string
  name: string
  /** "San Mateo, California, United States". */
  label: string
  countyWord: string
  /** The town or address it was found by, for a search. */
  place?: string
}

/** A species expected about now, judged by this time last year, that has not been reported in the last two weeks. */
export interface Arrival {
  speciesCode: string
  comName: string
  sciName: string
  birdImg?: string | null
  wikiURL?: string | null
  /** Days it was reported on, out of `windowDays`, in the two weeks around today's date last year. */
  daysLastYear: number
  windowDays: number
  /** Its earliest report around this date last year. */
  firstLastYear: string | null
  migrant: boolean
}

export interface Arrivals {
  arrivals: Arrival[]
  /** True while the region's history is too thin to tell migrants from under-reported residents. */
  learning: boolean
}

/** One month of a species' year in the region: days with a report, out of days on file. */
export interface SeasonMonth {
  month: number
  reported: number
  covered: number
}

/** The latest push the server sent this user, and what became of it (see notificationHandoff.ts). */
export interface PendingPush {
  title: string
  url: string
  sentAt: string
  tappedAt: string | null
  offeredAt: string | null
  openedAt: string | null
}

export type EmailPreviewKind = 'watchlist' | 'rare' | 'migration'
export type EmailPreviewResult = { sent: true; items: number } | { sent: false; reason: 'nothing' | 'unconfirmed' | 'location' }

/** One representative xeno-canto recording for a species, as /api/sound answers. */
export interface BirdSound {
  speciesCode: string
  found: boolean
  xcId?: number
  url?: string
  page?: string
  type?: string | null
  quality?: string | null
  length?: number | null
  recordist?: string | null
  license?: string | null
  licenseName?: string
  country?: string | null
}

/** A place a species has been reported lately, with the chance a visit pays off and the evidence. */
export type PlaceBand = 'High' | 'Good' | 'Fair' | 'Long shot'
export interface PlaceNote { day: string; time: string | null; observer: string | null; text: string; subId: string | null }
export interface Place {
  locId: string
  locName: string | null
  lat: number | null
  lng: number | null
  /** true for an eBird hotspot, false for someone's personal location, null when unknown. */
  isHotspot?: boolean | null
  /** Personal locations within a few hundred metres that were folded into this hotspot. */
  merged?: { locId: string; locName: string | null }[]
  /** The place's own busiest two hours, once it has five timed reports. */
  bestTime?: { label: string; share: number; samples: number } | null
  /** The chance (0-100) that a visit finds the bird; the band is a threshold on it. */
  chance?: number
  band: PlaceBand
  score: number
  days: number
  lastSeen: { day: string; time: string | null; subId: string | null; daysAgo: number }
  effort: { checklists: number; withSpecies: number; detection: number | null }
  notes: PlaceNote[]
}
export type PersistenceClass = 'resident' | 'seasonal' | 'passage' | 'rare'
/** How a band has fared lately: graded predictions and how often the bird was there. */
export interface BandGrade { n: number; hits: number; rate: number | null; enough: boolean }
export interface WhereToFind {
  speciesCode: string
  class: PersistenceClass
  halfLifeDays: number
  bestTime: { label: string; source: 'reports' | 'typical'; share?: number; samples?: number }
  asOf: string
  places: Place[]
  grades?: Partial<Record<PlaceBand, BandGrade>>
}

/** A bird a place offers, within the watch list's where-to-go answer. */
export interface PlaceBird { speciesCode: string; comName: string; chance: number; band: PlaceBand; lastSeen: Place['lastSeen']; note: PlaceNote | null }
export interface GoPlace {
  locId: string
  locName: string | null
  lat: number | null
  lng: number | null
  isHotspot: boolean | null
  merged: { locId: string; locName: string | null }[]
  birds: PlaceBird[]
  /** How many watch-list birds a visit can expect: the sum of the chances. */
  expected: number
  bestTime: string | null
  seenToday: boolean
}
export interface GoStop { locId: string; locName: string | null; lat: number; lng: number; expected: number; bestTime: string | null; birds: PlaceBird[] }
export interface WhereToGo {
  region: string
  asOf: string
  species: { speciesCode: string; comName: string; class: PersistenceClass; bestTime: WhereToFind['bestTime']; places: number; best: { locId: string; locName: string | null; chance: number } | null }[]
  places: GoPlace[]
  /** How each band has held up lately; a band is shown once `enough` predictions are graded. */
  grades?: WhereToFind['grades']
  /** Opened checklists on file for the area's last two weeks; few means the area was chosen only lately. */
  onFile?: { checklists: number }
  route: { stops: GoStop[]; covers: number; url: string | null; drive?: Drive | null; origin?: { lat: number; lng: number } | null }
}

/** A county's hotspots ranked by species reported over the last `days`, from the checklists on file. */
export interface BestHotspots {
  region: string
  days: number
  since: string
  /** What the ranking rests on: checklists on file in the window, how many have their species, and the first day on file. */
  onFile: { checklists: number; detailed: number; firstDay: string | null }
  hotspots: BestHotspot[]
}

/** The same, for one bird: the hotspots where it was reported, ranked by how reliably (a cautious share of checklists). */
export interface SpeciesHotspots extends Omit<BestHotspots, 'hotspots'> {
  species: { code: string; comName: string }
  hotspots: SpeciesHotspot[]
}

export interface SpeciesHotspot {
  locId: string
  name: string
  lat: number
  lng: number
  /** Every checklist at the hotspot in the window; `detailed` have their species, `reports` of those have the bird. */
  checklists: number
  detailed: number
  reports: number
  /** reports / detailed, 0..1 */
  frequency: number
  lastSeen: { day: string; subId: string; howMany: number | null } | null
}

export interface BestHotspot {
  locId: string
  name: string
  lat: number
  lng: number
  species: number
  checklists: number
  bestList: { species: number; subId: string; day: string } | null
}

/** Public land near a point: eBird hotspots with their all-time effort, and parks eBird does not list. */
/** The drive by road: minutes, miles and the road itself as [lat, lng] points for the map. */
export interface Drive { minutes: number; miles: number; geometry: [number, number][]; legs?: { minutes: number; miles: number }[] }
export interface NearbyHotspot { locId: string; name: string; lat: number; lng: number; /** The hotspot's county, when eBird says. */ region?: string | null; miles: number; checklists: number | null; species: number | null; latest: string | null; lightlyBirded: boolean; drive?: Drive | null }
export interface NearbyPark { name: string; lat: number; lng: number; miles: number; type?: string; drive?: Drive | null }
/** A stop or start found by name: an eBird hotspot anywhere in the state, or a town or address. */
export interface FoundHotspot { kind: 'hotspot'; locId: string; name: string; county: string | null; lat: number; lng: number; species: number | null; checklists: number | null; latest: string | null }
/** The route kept on the account: this county's stops (null follows the suggestion) and the start. */
export interface SavedRoute { region: string; stops: SavedPoint[] | null; start: SavedPoint | null; updatedAt: string | null }
export interface SavedPoint { locId: string | null; name: string; lat: number; lng: number; note?: string | null }
/** A bird on the life list: tapped "Seen it", or brought in from an eBird export. */
export interface SeenBird { speciesCode: string; firstSeen: string | null; source: 'tap' | 'import'; comName?: string | null; taxonOrder?: number | null }
/** What an eBird import did; rows left out say why, and offer the species to mark by hand where there is a choice. */
export interface SplitChoice { speciesCode: string; comName: string }
export interface LifeListImport { added: number; already: number; total: number; skipped: { name: string; reason: string; choices?: SplitChoice[]; where?: { locId: string | null; region: string | null; day: string } }[] }
/** Which of a slash it likely was, from identified reports around that place and date. */
export interface SplitEvidence { area: string; areaKind: 'county' | 'state'; from: string; to: string; sampled: number; lean: string | null; strength: 'clear' | 'mixed' | 'thin'; ranked: (SplitChoice & { days: number })[] }
/** A read-only link to a route or a sighting, as anyone opening it sees it. */
export interface SharedRoute {
  id: string; kind: 'route'; createdAt: string; regionName: string | null; title: string | null; covers: string | null
  stops: { name: string; lat: number; lng: number; locId: string | null; detail: string | null; birds: string[] }[]
  drive: { minutes: number; miles: number; legs: ({ minutes: number; miles: number } | null)[]; geometry: [number, number][] } | null
}
export interface SharedSighting {
  id: string; kind: 'sighting'; createdAt: string; speciesCode: string; comName: string; sciName: string | null; birdImg: string | null
  locName: string; lat: number; lng: number; obsDt: string | null; howMany: number | null; subId: string | null; regionName: string | null
  /** The eBird place; links shared before late October 2026 don't have it. */
  locId?: string | null
  /** ABA Checklist code (3-5 are shown), or null. */
  aba?: number | null
}
export type Share = SharedRoute | SharedSighting
/** Whether a bird is still at a place: the newest sighting, checklists filed since, and what they say. */
export interface Chase {
  locId: string; speciesCode: string; lastSeen: string | null; hoursAgo: number | null
  checkedSince: number; foundSince: number; missesSince: number
  /** Percent: the bird is still there; a visit now finds it. */
  stillThere: number; chance: number
  verdict: 'fresh' | 'likely' | 'maybe' | 'gone' | 'unknown'
}
/** A passkey on the account: the device it was made on and the site it belongs to. */
export interface Passkey { id: string; name: string | null; site: string; createdAt: string; lastUsedAt: string | null }
export interface FoundAddress { kind: 'address'; name: string; lat: number; lng: number }
export interface PlaceSearch { hotspots: FoundHotspot[]; addresses: FoundAddress[] }
export interface NearbyPublic { hotspots: NearbyHotspot[]; parks: NearbyPark[]; fetchedAt?: string }

/** Someone in a group event, by the name the group knows them by. */
export interface EventMember {
  /** Null until the person invites or joins (a solo event's organizer has no group name yet). */
  display_name: string | null
  role: 'organizer' | 'member'
  /** This is the person looking. */
  you?: boolean
}

/** A bird the group is after, and whose lifer it would be. */
export interface EventTarget {
  code: string
  lifer_for?: string[]
  lifer_for_you?: boolean
}

/** A bird on the day's shared tally, and who got it. */
export interface EventTallyEntry {
  /** The server's row id (absent on a bird still waiting to be sent). */
  id?: Id
  code: string
  client_id?: string | null
  added_by_name?: string | null
  added_by_you?: boolean
  /** When it reached the server. */
  added_at: string
  /** When it was seen (the phone's clock at the tap); added_at for older rows. */
  observed_at?: string | null
  lat?: number | null
  lng?: number | null
  /** 0-based in the group's saved route: the stop within 2 km of where it was added. */
  stop_index?: number | null
  stop_name?: string | null
  /** You ticked it as on your own eBird checklist. */
  marked_by_me?: boolean
}

/** One bird in the group log: every bird put on the tally, removed ones too, in the order seen. */
export interface EventLogEntry {
  id: Id
  speciesCode: string
  comName?: string | null
  by_name?: string | null
  observed_at: string
  stop_index?: number | null
  stop_name?: string | null
  removed?: boolean
}

/** How an event went: species on the tally, and how many of its targets. */
export interface EventRecap {
  species: number
  targets_got: number
  targets_total: number
}

/** A dated outing, solo or with a small group: one plan, one target list, one tally on the day. */
export interface GroupEvent {
  id: Id
  name: string
  state: string
  location: string
  range_mi: number
  home_lat?: number | null
  home_lng?: number | null
  /** The place it was planned from, if any. */
  place_id?: Id | null
  starts_on: string
  ends_on: string
  kind?: 'trip' | 'bigday'
  scout?: boolean
  scout_days?: number
  scout_from?: string | null
  active: boolean
  /** Its last day is behind us. */
  past?: boolean
  /** Put away by this person (archiving is each member's own). */
  archived?: boolean
  role: 'organizer' | 'member'
  /** The name the group knows this person by; null until they invite or join. */
  display_name?: string | null
  recap?: EventRecap | null
  members: EventMember[]
  targets: EventTarget[]
  tally: EventTallyEntry[]
  /** The event area's time zone (IANA), for anything that asks whether it's the day. */
  timezone?: string | null
  /** The tally takes adds until 3 AM local the morning after the last day. */
  tally_open?: boolean
  invite_url?: string | null
  view_url?: string | null
}

export interface EventInput {
  name?: string
  state?: string
  location?: string
  range_mi?: number
  /** Creating from a place copies its area, range, spot and targets. */
  place_id?: Id
  starts_on?: string
  ends_on?: string
  kind?: 'trip' | 'bigday'
  scout?: boolean
  scout_days?: number
}

/** The event happening today, as the session carries it. */
export interface ActiveEvent {
  id: Id
  name: string
  count?: number
  /** The event's area (sent with /me since events stood alone). */
  state?: string
  location?: string
  kind?: 'trip' | 'bigday'
}

/** What an invite link shows before joining. */
export interface EventPreview {
  name: string
  area?: string | null
  starts_on: string
  ends_on: string
  kind?: 'trip' | 'bigday'
  members?: number | string[] | EventMember[]
}

/** The view-only page: the plan and the day's tally, no names. */
export interface EventView {
  name: string
  area?: string | null
  starts_on: string
  ends_on: string
  kind?: 'trip' | 'bigday'
  active?: boolean
  targets: { code: string; comName?: string }[]
  tally: { code: string; comName?: string; added_at: string }[]
  count: number
  /** The group's route, when it has one (no start: the meeting point stays private). */
  route?: { start: null; stops: EventRoutePlan['stops'] } | null
}

/** The group's own route for an event, kept on the event so every member sees and edits the same one. */
export interface EventRoutePlan {
  /** The meeting point, and when the group meets there ('05:30', 24 h, the event's local time). */
  start: { name: string; lat: number; lng: number; time?: string | null } | null
  /** null follows the suggestion. */
  stops: RoutePlanStop[] | null
  version: number
  updated_at?: string | null
  /** The member's display name for this event, or null. */
  updated_by_name?: string | null
  updated_by_you?: boolean
  /** The drive into each stop (from the one before, or the start); the first is null with no start. */
  legs?: ({ min: number; mi: number } | null)[]
  totals?: { drive_min: number | null; stay_min: number; total_min: number }
  /** Drive times came from the road router. */
  routed?: boolean
  /** Where the group is: the last "We're here" anyone tapped (stop -1: the meeting point), the latest tap winning. */
  position?: RoutePosition | null
}

/** The group's place on its route, shared: whoever tapped last, and when. */
export interface RoutePosition {
  /** 0-based in the saved stops; -1 is the meeting point. */
  stop: number
  /** When it was tapped. */
  at: string
  by_name?: string | null
  by_you?: boolean
}

/** A stop on the group's route. */
export interface RoutePlanStop {
  locId: string | null
  name: string
  lat: number
  lng: number
  /** Minutes the group means to spend here, 0–480; null (or absent) takes the suggestion. */
  stay_min?: number | null
  /** What the server suggests for this place, from its targets. */
  suggested_stay_min?: number | null
  targets_here?: number
  /** Kept at its place in the order when "Shortest route" reorders the rest. */
  locked?: boolean
}

/** An event's scouting picture: its target birds (or likely lifers) reported lately in its area, and those not. */
export interface EventScouting {
  checked_at?: string | null
  days_to_go?: number | null
  window?: { from: string; to: string } | null
  using: 'targets' | 'likely_lifers'
  reported: {
    code: string
    speciesCode?: string
    comName?: string
    locName?: string
    locId?: string
    lat?: number | null
    lng?: number | null
    obsDt: string
    birders?: number | null
    confirmed?: boolean | null
    media?: boolean | string | null
    subId?: string | null
  }[]
  unreported: { code: string; speciesCode?: string; comName?: string }[]
  /** Target reports new since yesterday, rarest first (the morning push's news). */
  fresh?: ScoutingFresh[]
  /** The one report the morning push led with, or null on a quiet day. */
  bird_of_day?: ScoutingBirdOfDay | null
  /** The same line the morning push used. */
  headline?: string | null
  /** Each target's standing this week: reported (around), reported before but not lately (quiet), or not at all (missing). */
  targets?: ScoutingTarget[]
}

export interface ScoutingFresh {
  code: string
  speciesCode?: string
  comName?: string
  locName?: string | null
  locId?: string | null
  obsDt: string
  aba?: number | null
  /** Flagged by eBird for review. */
  flagged?: boolean | null
}

export interface ScoutingBirdOfDay {
  code: string
  speciesCode?: string
  comName?: string
  locName?: string | null
  obsDt: string
  aba?: number | null
  /** The reviewer line the email shows (a flagged report only); older shapes may send the evidence itself. */
  evidence?: string | Evidence | null
  /** A photo URL (or the photo with its credit). */
  photo?: string | { url: string; credit?: string | null } | null
}

export interface ScoutingTarget {
  code: string
  speciesCode?: string
  comName?: string
  status: 'around' | 'missing' | 'quiet'
  last_obs_dt?: string | null
  last_loc_name?: string | null
  aba?: number | null
  lifer?: boolean
}

/** A drive through the fewest places that cover the most reported targets, in drive order. */
export interface EventRoute {
  from: { lat: number; lng: number } | null
  stops: {
    n: number
    locId: string
    locName: string
    lat: number
    lng: number
    /** Targets first reached at this stop. */
    new_birds: { code: string; speciesCode?: string; comName?: string }[]
    /** From the stop before (or the start); null when drive times aren't available. */
    leg_min: number | null
    leg_mi: number | null
    /** A personal spot (not an eBird hotspot). */
    private?: boolean
    /** Personal spots nearby whose reports were folded into this place. */
    merged?: { locId: string; locName: string }[]
    /** Every target reported here, for working out what a route of the viewer's own covers. */
    species?: string[]
    /** Minutes to spend here: the server's suggestion, and on the group's route the group's own (null: the suggestion). */
    suggested_stay_min?: number | null
    stay_min?: number | null
    targets_here?: number
  }[]
  /** Optional stops that add birds but cost a lot of driving, best value first. */
  extras?: {
    locId: string
    locName: string
    lat: number
    lng: number
    new_birds: { code: string; speciesCode?: string; comName?: string }[]
    /** Extra driving it adds; null when drive times aren't available. */
    add_min: number | null
    add_mi: number | null
    private?: boolean
    merged?: { locId: string; locName: string }[]
    species?: string[]
  }[]
  covered_with_extras?: number
  /** Some eBird reports couldn't be loaded, so the plan may change on refresh. */
  incomplete?: boolean
  /** Target names by code, for the birds of a route of the viewer's own. */
  names?: Record<string, string>
  total_min: number | null
  total_mi: number | null
  /** The suggested minutes at all the stops together. */
  stay_min_total?: number
  covered: number
  reported: number
  /** Places with reports whose birds the stops already cover. */
  skipped: number
  /** Along the roads when routed, straight lines otherwise. */
  geometry: [number, number][]
  routed: boolean
}


// ---- An event's recap (GET /api/saved?kind=event-recap) ----

/** A bird with the moment it went on the tally. */
export interface RecapBird {
  speciesCode: string
  comName: string
  at: string
}

/** One species on the curve, in the order found (`n` is its place in the count). */
export interface RecapTimelineRow extends RecapBird {
  n: number
  stopIndex: number | null
  /** Null on the public view when it was at a personal spot. */
  place: string | null
  lifer: boolean
  /** Members only; null on the public view. */
  liferFor: string[] | null
}

export interface RecapLifer extends RecapBird {
  place: string | null
  /** Members only. */
  who: string | null
  /** Their life list count with this bird, when known. */
  number: number | null
}

/** A found bird the scouting emails had named: the day it first came up, and how often. */
export interface RecapScoutBird extends RecapBird {
  /** Where it was found; null on the public view at a personal spot. */
  place: string | null
  /** 'YYYY-MM-DD': the first scouting email that named it. */
  firstScouted: string
  timesScouted: number
  lifer: boolean
  aba: number | null
}

/** The scouted bird that mattered most: a lifer, a rarity (ABA 2 or higher) or a bird of the day. */
export interface RecapScoutStar extends Omit<RecapScoutBird, 'lifer'> {
  why: 'lifer' | 'rarity' | 'bird_of_the_day'
  /** Members only; null on the public view. */
  liferFor: string[] | null
  /** Where the scouting placed it; null on the public view at a personal spot. */
  scoutedAt: string | null
  birdOfTheDay: boolean
}

/** What the scouting emails called and the day found: the star, the rest (up to 12), and how many in all. */
export interface RecapScouting {
  /** How many scouting emails there were. */
  reports: number
  star: RecapScoutStar | null
  others: RecapScoutBird[]
  othersTotal: number
}

export interface RecapStop {
  index: number
  name: string
  lat: number
  lng: number
  arrive: string | null
  stayMin: number | null
  /** The same as `added`: the tally keeps each bird at its first stop. */
  species: number
  /** New to the day's count here. */
  added: number
}

/**
 * The recap of an event once it's over: `open` while the tally still takes fixes (until
 * `fixesUntil`), then `sealed`. The public view (`audience: 'public'`, by share code) has no names
 * and no personal spots.
 */
export interface Recap {
  audience: 'members' | 'public'
  status: 'open' | 'sealed'
  fixesUntil: string | null
  shareCode?: string
  event: { id: Id; name: string; kind: 'big_day' | 'bigday' | 'trip' | string; area: string | null; startsOn: string; endsOn: string; timezone: string | null; lat: number | null; lng: number | null }
  members?: { id: Id; name: string; organizer: boolean }[]
  totals: {
    species: number
    stops: number
    miles: number | null
    fieldMinutes: number | null
    firstBird: RecapBird | null
    lastBird: RecapBird | null
    /** Its name is null on the public view when it was a personal spot. */
    bestStop: { index: number; name: string | null; species: number } | null
    bestHour: { start: string; added: number } | null
  }
  timeline: RecapTimelineRow[]
  lifers: RecapLifer[]
  highlights: {
    rarest: (RecapBird & { aba: number; place: string | null }) | null
    scoutingCalled: RecapScouting | null
  }
  targets: { total: number; found: number; missed: string[] }
  stops: RecapStop[]
  route: { miles: number | null; line: [number, number][] | null }
  byMember?: { name: string; count: number; only: string[] }[]
  together?: number | null
  candidates?: { speciesCode: string; comName: string }[]
}
