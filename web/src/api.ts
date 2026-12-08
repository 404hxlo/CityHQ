export type ServerState = 'online' | 'starting' | 'stopping' | 'restarting' | 'restoring' | 'stopped' | 'panel-only' | 'unreachable';

/** A server rented from a host, reached through its panel's API or SFTP instead of this PC. */
export interface HostedInfo {
  type: 'panel' | 'sftp';
  label: string;
  panelUrl: string | null;
  host: string | null;
  address: { ip: string; port: number } | null;
  /**
   * What players type after "connect"; sure is false when it's CityHQ's best guess. listed says
   * whether FiveM's server list has the server (null: not known), and link is its cfx.re link.
   */
  join: { text: string; sure: boolean; listed?: boolean | null; link?: string | null } | null;
  capabilities: { power: boolean; stats: boolean; liveConsole: boolean };
  /** Why it can't be reached at all, such as a key that can't be unlocked on this Windows account. */
  problem: string | null;
}
export interface HostedServerChoice {
  id: string; name: string; description: string; node: string | null;
  address: { ip: string; port: number } | null; sftp: { host: string; port: number } | null; suspended: boolean; installing: boolean;
}
export interface HostedCheck {
  found: boolean; type: 'panel' | 'sftp'; serverName: string | null; canKeepSecrets: boolean;
  dataPath?: string; cfgPath?: string; framework?: Framework | null; gamePort?: number;
  address?: { ip: string; port: number } | null;
  database?: { host: string; port: number; user: string; name: string; hasPassword: boolean } | null;
  problems: { level: 'bad' | 'warn' | 'info'; text: string }[];
}
/** A hosted server's backups: the host's own (panel) and CityHQ's database copies on this PC. */
export interface HostedBackups {
  kind: 'panel' | 'sftp';
  host: { id: string; name: string; bytes: number; done: boolean; ok: boolean; locked: boolean; createdAt: number | null; completedAt: number | null }[] | null;
  limit: number | null;
  hostError: string | null;
  local: { id: string; createdAt: number; size: number; parts: string[] }[];
  canOpenFolder: boolean;
}

/** Moving the server on this PC to a host. */
export type MoveLogin = HostedLogin & {
  sftpPassword?: string;
  databaseId?: string;
  /** The host's database address, typed in when its panel doesn't share it (name:port). */
  databaseHost?: string;
  /** Its password, typed in when the panel keeps it back or the one it gave doesn't work. */
  databasePassword?: string;
  database?: { host: string; port: number; name: string; username: string; password: string };
  copyPlayersDb?: boolean;
};
export interface MoveCheck {
  ok: boolean;
  items: { level: 'ok' | 'warn' | 'bad'; text: string }[];
  target: { type: 'panel' | 'sftp'; name: string | null; address: { ip: string; port: number } | null; dataPath: string | null };
  resources: { bytes: number; files: number };
  databases: { id: string; name: string; host: string; port: number; username: string }[];
  database: {
    name: string; host: string | null; port: number; create: boolean; reachable: boolean | null; tables: number | null; needsAddress?: boolean; passwordMissing?: boolean; askPassword?: boolean;
  } | null;
  alreadyUploaded: boolean;
}
export interface MoveStatus {
  phase: null | 'moving' | 'paused' | 'stopped' | 'ready' | 'finishing' | 'done';
  running?: boolean;
  step?: string | null;
  error?: string | null;
  /** False when txAdmin's records of players couldn't be copied (the move still finished). */
  playersDbCopied?: boolean;
  playersDbNote?: string;
  target?: { type: 'panel' | 'sftp'; name: string | null; panelUrl: string | null; host: string | null } | null;
  database?: { name: string; host: string } | null;
  steps?: {
    pack: { done: boolean; size?: number | null; packed?: number | null };
    upload: { done: boolean; sent?: number; total?: number | null; rate?: number };
    unpack: { done: boolean; files?: number; folders?: number; localFolders?: number; setAside?: string };
    files: { done: boolean; sent?: string[] };
  };
}

export type HostedLogin =
  | { type: 'panel'; url: string; key: string; serverId?: string }
  | { type: 'sftp'; host: string; port: number; username: string; password: string };

export interface ProblemLink { kind: 'doc' | 'video' | 'forum'; label: string; url: string }
export type ProblemAction =
  | { kind: 'open-file'; label: string; path: string; line?: number }
  | { kind: 'open-resource'; label: string; name: string }
  | { kind: 'install'; label: string; url: string; name: string }
  | { kind: 'run-sql'; label: string; name: string; file: string }
  /** A one-click fix: the server plans and checks it again from the problem id when pressed. */
  | { kind: 'fix'; label: string; confirm: string };
export interface FixResult { message: string; fixId: string; undoable: boolean }
/** A one-click fix offered on the Health page; the server plans it again from the item's id. */
export interface PlannedFix { label: string; confirm: string }
export interface HealthFinding {
  id: string; status: 'ok' | 'warn' | 'bad' | 'info'; title: string; detail: string; steps: string[];
  fix?: PlannedFix; goTo?: string;
}
export interface DoctorIncident {
  id: string; at: number; kind: 'paused' | 'planned' | 'crash' | 'license' | 'stuck-script' | 'hang' | 'other';
  title: string; detail: string; advice?: string; suspect?: string | null; fix?: PlannedFix;
}
export interface DoctorReport { summary: string; incidents: DoctorIncident[] }
/** Server profile: what server.cfg still controls, and where the server-list details now live. */
export interface ServerProfile { maxClients: number | null; gameBuild: number | null; gameBuildName: string | null; portalUrl: string }
/** Friends can't join? Everything between the server and players outside the home network. */
export interface ReachReport {
  port: number; localIp: string | null; gateway: string | null; profile: string | null; listening: boolean;
  firewall: { tcp: boolean; udp: boolean; ok: boolean } | null;
  listing: { status: 'ok' | 'blocked' | 'pending'; publicIp: string | null; lastFailed?: boolean };
  firewallCommand: string; local: boolean;
}
/** The install check for one script: what it needs to work here, with fixes where safe. */
export interface ScriptCheck extends HealthFinding {
  install?: { label: string; url: string };
  openFile?: { path: string; line: number; label: string };
}
export interface ScriptReport {
  name: string; checks: ScriptCheck[];
  docs: { url: string; label: string } | null;
  notes: { file: string; text: string } | null;
}
/** One change made through CityHQ, newest first, with Undo when there's a way back. */
export interface ChangeRecord {
  id: string; at: number; kind: string; title: string; detail: string; undoHint: string;
  undone: boolean; undoneAt?: number; undoable: boolean;
}
export interface FixRecord {
  id: string; at: number; problemId: string; title: string; label: string; message: string;
  undone: boolean; undoneAt?: number; undoable: boolean;
}
export interface Problem {
  id: string; rule: string; severity: 'error' | 'warning'; resource?: string | null; count: number;
  title: string; what: string; fix: string[]; actions: ProblemAction[]; links: ProblemLink[]; raw: string;
}
export interface AppEvent { id: string; at: number; level: 'alert' | 'info'; title: string; detail: string; seen: boolean }
export interface ScheduleInfo {
  pendingRestart: { at: number; reason: string } | null;
  nextRestart: number | null;
  nextBackup: number | null;
  backupRunning: { id: string; reason: string; step: string } | null;
}
/**
 * txAdmin's page on a hosted server: its port (from the host's settings), whether the host opened
 * that port (open), its address (url) and whether the page answers. sftp: CityHQ can't tell.
 */
export interface HostedTxAdmin {
  sftp?: boolean; port: number | null; enabled?: boolean | null; guessed?: boolean; open: boolean; url: string | null; answers?: boolean | null;
}
/** Crash alerts in a Discord channel: whether a webhook is saved (never the link itself). */
export interface DiscordAlerts { set: boolean; canKeep: boolean; lastError: string | null }
export interface Automation {
  backups: { enabled: boolean; time: string; keep: number; lastAuto: number };
  restarts: { enabled: boolean; times: string[] };
  autoStartServer: boolean;
  autoRecover: boolean;
  openAtLogin: boolean | null;
  /** Ask Windows not to sleep while the server runs; the rest is what's happening right now. */
  keepAwake: {
    enabled: boolean; screenOnBattery: boolean;
    supported: boolean; holding: 'off' | 'system' | 'display'; active: boolean; serverRunning: boolean; onBattery: boolean;
  };
}
export type BackupPart = 'database' | 'settings' | 'scripts';
export interface ServerBackup { id: string; createdAt: number; reason: string; parts: BackupPart[]; size: number; tables?: number; skipped: string[] }
export interface BackupList { backups: ServerBackup[]; running: ScheduleInfo['backupRunning']; folder: string | null; canOpenFolder: boolean }
export interface InstallStatus { phase: string | null; detail?: string }
export interface RestartResult { ok: boolean; state: string; problems: Problem[] }

export interface HistoryPoint { t: number; cpu: number | null; mem: number | null; running: boolean }

export interface Overview {
  state: ServerState;
  message: string | null;
  deployed: boolean;
  folderFound: boolean;
  helperOutdated: boolean;
  serverName: string;
  gamePort: number;
  txAdminPort: number;
  processes: { txAdmin: boolean; game: boolean; database: boolean };
  /** False when the database is the owner's own (XAMPP, MySQL...), which CityHQ doesn't start. */
  databaseManaged?: boolean;
  /** The private database's port, for txAdmin's setup; null for someone's own database. */
  databasePort?: number | null;
  /** How the server folder was found; 'saved' means it was chosen on the Welcome screen. */
  rootSource?: 'folder' | 'saved' | 'env' | null;
  /** The server folder CityHQ manages (only sent to the PC itself). */
  root?: string | null;
  /** The server's framework, or the one chosen for a new server; null when it isn't known. */
  framework?: Framework | null;
  /** Set for a hosted server (RocketNode and other hosts); missing for one on this PC. */
  hosted?: HostedInfo | null;
  /** CityHQ's database tools, for someone's own database: null when the server's own are used. */
  dbTools?: { ready: boolean; progress: { step: string; mb: number | null } | null } | null;
  /** A newer CityHQ that can be installed (only sent to the PC itself). */
  update?: { version: string } | null;
  status: null | {
    uptimeSec: number; players: number; maxClients: number; gameBuild: string; version: string;
    onesync: string; qbcore: boolean; framework?: Framework | null; resourcesStarted: number; resourcesTotal: number;
  };
  stats: { cpuPct: number | null; memBytes: number | null; sysCpuPct: number | null; sysMemUsed: number; sysMemTotal: number };
  history: HistoryPoint[];
  problems: Problem[];
  alerts: AppEvent[];
  schedule: ScheduleInfo;
}

export interface Resource {
  /** null for resources built into FiveM, which have no folder in resources/. */
  name: string; folder: string | null; category: string; version: string; description: string; author: string;
  state: string;
  /** source 'always': started by txAdmin itself (monitor), not by server.cfg. */
  boot: { enabled: boolean; source: 'line' | 'category' | 'none' | 'always'; turnedOffByApp: boolean };
  dependencies: string[]; missingDependencies: string[]; dependents: string[];
  installable: { name: string; url: string; from: string; resource?: string }[];
  canStop: boolean; canRemove: boolean; warnOnStop: boolean; hasEasyConfig: boolean;
  /** Ships inside FXServer (chat, monitor, yarn, webpack). */
  builtIn?: boolean;
  /** A server.cfg setting the "start with the server" switch also changes, such as resources_useSystemChat. */
  setting?: { key: string; on: boolean } | null;
  /** Why it can't be stopped, when it can't. */
  lockedReason?: string | null;
  /** A running resource that stands in for this one (its `provides`), such as um-clothing-qb for qb-clothing. */
  replacedBy?: string | null;
  problem: string | null;
}
export interface ResourceList { serverOnline: boolean; resources: Resource[] }

export interface InstalledResource {
  name: string; version: string; description: string; dependencies: string[];
  missingDependencies: string[]; sqlFiles: string[];
}

export interface FileEntry { path: string; editable: boolean; size: number }
export interface Field {
  id: string; line: number; key: string; label: string; group: string; help: string;
  type: 'boolean' | 'number' | 'string'; value: boolean | number | string;
}
export interface EditableFile {
  path: string; content: string; etag: string; fieldKind: string | null; fields: Field[];
  readOnly: boolean; readOnlyReason: string | null;
  backupId?: string | null; syntaxChecked?: boolean;
}
/**
 * Why something can't be changed on the Files page: the server folder itself ('root'), CityHQ's
 * helper ('helper'), a folder holding the helper or server.cfg, or a .cfg file (editor only).
 */
export type FileLock = 'root' | 'helper' | 'holds-helper' | 'holds-cfg' | 'cfg' | null;
export interface BrowseEntry {
  name: string; path: string; type: 'dir' | 'file'; size: number; modified: number;
  items?: number | null; kind?: 'text' | 'image' | 'audio' | 'video' | 'other';
  /** A folder that is a script (it has an fxmanifest.lua). */
  resource?: boolean;
  lock?: FileLock;
}
export interface BrowseFolder {
  path: string; entries: BrowseEntry[]; truncated: boolean;
  canChange?: boolean; lock?: FileLock;
  /** The folder is a script's own folder. */
  resource?: boolean;
}
export interface FileDetails {
  path: string; name: string; size: number; modified: number;
  kind: 'text' | 'image' | 'audio' | 'video' | 'binary' | 'large';
  editor: { scope: string; path: string };
  resourceRunning: boolean; canDownload: boolean;
  canChange?: boolean; lock?: FileLock;
}
/** The script a Files page change touched, so the page can offer to restart it. */
export interface ChangedScript { name: string; state: string; loadscreen: boolean; stream: boolean; canRestart: boolean }
export interface FileChangeResult {
  path: string;
  change: { id: string; title: string } | null;
  script: ChangedScript | null;
  note?: string | null;
  removedScript?: string;
}
export interface UploadCheck { files: { name: string; existing: string | null; problem: string | null }[]; problem: string | null }
export interface SearchHit { path: string; name: string; type: 'dir' | 'file'; line?: number; text?: string }
export interface SearchResponse { results: SearchHit[]; truncated: boolean; timedOut: boolean }
export interface FileVersion { id: string; savedAt: number; size: number }
export interface TrashItem { id: string; name: string; origin: string; removedAt: number }

export interface Player {
  id: number; name: string; ping: number; license?: string; citizenid?: string; character?: string;
  money?: Record<string, number>;
  job?: { name: string; label: string; grade: number; gradeName?: string; onduty?: boolean };
  gang?: { name: string; label: string; grade: number; gradeName?: string };
  frozen?: boolean; jailMonths?: number;
}
export interface InventoryItem { name: string; label: string; amount: number; slot?: number }
export interface Group { name: string; label: string; grades: { level: number; name: string }[] }
export interface VehicleModel { model: string; name: string; brand?: string; category?: string }
export interface Shared {
  jobs: Group[]; gangs: Group[]; items: { name: string; label: string }[]; moneyTypes: string[];
  vehicles?: VehicleModel[]; places?: { key: string; label: string }[];
  framework?: Framework | null;
  /** Tools that need a script the server may not have (missing from older helpers: assume yes). */
  features?: { revive: boolean; jail: boolean; weather: boolean; dynamicWeather: boolean; items: boolean };
}

export interface SeriesPoint { t: number; v: number | null }
export interface DayCount { unique: number; peak: number }
export interface ActivityItem { t: number; kind: 'join' | 'leave'; name: string; character: string | null }
export interface UpcomingItem { kind: 'countdown' | 'restart' | 'backup'; at: number; title: string; detail: string }
export interface Dashboard {
  day: SeriesPoint[]; week: SeriesPoint[];
  today: DayCount; yesterday: DayCount; days: ({ day: string } & DayCount)[];
  activity: ActivityItem[]; upcoming: UpcomingItem[];
  history: Record<string, { backup?: number; crash?: number; restart?: number }>;
  schedule: { restarts: string[]; backup: string | null };
  greetingName: string;
}
export interface World {
  weather: string; blackout: boolean; timeFrozen: boolean; dynamicWeather: boolean; hour: number; minute: number;
  /** False when the weather script keeps its own schedule (Renewed-Weathersync); missing from older helpers. */
  dynamicWeatherToggle?: boolean; script?: string;
}
export interface KnownPlayer { license: string; name: string; characters: { citizenid: string; name: string }[]; lastSeen: number; ids: string[] }
export interface Whitelist { enabled: boolean; entries: { id: string; name: string }[]; live: { enabled: boolean } | null; applied?: boolean }
export type AdminRole = 'god' | 'admin' | 'mod';
export interface AdminEntry { identifier: string; principal: string; role: AdminRole | 'full'; label: string; line: number; name: string | null }
export interface AdminsResponse {
  admins: AdminEntry[];
  /** QBCore has all three roles; Qbox has no owner level (god). */
  roles: Partial<Record<AdminRole, { principal: string; label: string; help: string }>>;
  framework?: Framework | null;
  players: KnownPlayer[];
  playersError: string | null;
}
export interface Ban { id: number; name: string; reason: string; expire: number; bannedby: string }

export interface ConsoleLine { text: string; level: 'info' | 'warn' | 'error' }
export interface ConsoleChunk { offset: number; lines: ConsoleLine[]; reset: boolean }

/** The network phone access listens on, as Windows sees it, and the part of Windows' settings that changes it. */
export interface NetworkInfo { category: 'Public' | 'Private' | 'Work'; name: string | null; page: 'wifi' | 'ethernet' }

/** A phone signed in over the home network. */
export interface PhoneSession { id: string; device: string; createdAt: number | null; lastUsed: number | null; expires: number }

export interface Settings {
  network?: NetworkInfo | null;
  local: boolean; lanEnabled: boolean; lanListening: boolean; appPort: number; gamePort: number; txAdminPort: number;
  paths: { root: string; fxserver: string; serverData: string | null } | null;
  urls: string[]; passcode: string | null; desktop: boolean;
  rootSource?: 'folder' | 'saved' | 'env' | null; databaseManaged?: boolean; hosted?: boolean;
}

/** One server found on this PC, or the folder someone picked, as the Welcome screen reads it. */
export interface ServerCandidate {
  folder: string; found: boolean; root: string; fxserverDir: string | null; txDataDir: string | null; profile: string;
  dataPath: string | null; cfgPath: string | null; gamePort: number; txAdminPort: number; qbcore: boolean; framework: Framework | null; cityhqMade: boolean;
  database: { host: string; port: number; user: string; name: string; hasPassword: boolean; managed: boolean } | null;
  problems: { level: 'bad' | 'warn' | 'info'; text: string }[];
  txAdminRunning?: boolean; databaseUp?: boolean;
}
/** The roleplay framework a server runs. Qbox is a QBCore fork that also runs QBCore scripts. */
export type Framework = 'qbcore' | 'qbox';
export const FRAMEWORK_NAME: Record<Framework, string> = { qbcore: 'QBCore', qbox: 'Qbox' };
/** "Qbox" or "QBCore"; QBCore when it isn't known. */
export const frameworkName = (f?: Framework | null) => FRAMEWORK_NAME[f ?? 'qbcore'];

export interface WelcomeInfo { folderFound: boolean; rootSource: string | null; root: string | null; desktop: boolean; suggestedNewFolder: string }
export interface NewServerJob { running: boolean; root: string; lines: string[]; ok: boolean | null; error: string | null; startedAt: number }
export interface DbToolsState { ready: boolean; running: boolean; progress: { step: string; mb: number | null } | null; error: string | null }
export interface WelcomeProgress { tools: DbToolsState; newServer: NewServerJob | null }

/** An error from the app that may carry details, like where a mistake in a file is. */
export class ApiError extends Error {
  status: number;
  data: { syntax?: { line?: number; message?: string; plain: string }; exists?: boolean } | null;
  constructor(message: string, status: number, data: ApiError['data']) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

const listeners = new Set<() => void>();
export const onSignedOut = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'x-qbc-client': '1' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new Error('Cannot reach CityHQ. Check that the app is open on your PC.');
  }
  let data: ({ error?: string } & ApiError['data']) | null = null;
  try { data = await res.json(); } catch { /* no JSON body */ }
  if (res.status === 401 && !url.endsWith('/login') && !url.endsWith('/pair')) listeners.forEach((fn) => fn());
  if (!res.ok) throw new ApiError(data?.error || `Request failed (${res.status})`, res.status, data);
  return data as T;
}

/** Uploads with progress, which fetch can't report and a big file really needs. */
function sendWithProgress<T>(method: string, url: string, file: File, onProgress: (fraction: number) => void) {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.setRequestHeader('x-qbc-client', '1');
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    xhr.onerror = () => reject(new Error('The upload could not finish. Check your connection and try again.'));
    xhr.onload = () => {
      let data: ({ error?: string } & ApiError['data']) | null = null;
      try { data = JSON.parse(xhr.responseText); } catch { /* handled below */ }
      if (xhr.status === 401) listeners.forEach((fn) => fn());
      if (xhr.status >= 200 && xhr.status < 300 && data) resolve(data as T);
      else reject(new ApiError(data?.error || `Upload failed (${xhr.status})`, xhr.status, data));
    };
    xhr.send(file);
  });
}

async function uploadWithProgress(url: string, file: File, onProgress: (fraction: number) => void) {
  const data = await sendWithProgress<{ installed?: InstalledResource[] }>('POST', url, file, onProgress);
  if (!data.installed) throw new Error('The upload could not finish. Try again.');
  return { installed: data.installed };
}

const q = encodeURIComponent;

export const api = {
  session: () => request<{ authed: boolean; local: boolean }>('GET', '/api/session'),
  login: (passcode: string) => request('POST', '/api/login', { passcode }),
  pair: (token: string) => request('POST', '/api/pair', { token }),
  logout: () => request('POST', '/api/logout'),

  overview: () => request<Overview>('GET', '/api/overview'),
  welcome: () => request<WelcomeInfo>('GET', '/api/welcome'),
  welcomeScan: () => request<ServerCandidate[]>('GET', '/api/welcome/scan'),
  welcomeCheck: (folder: string) => request<ServerCandidate>('POST', '/api/welcome/check', { folder }),
  welcomePick: () => request<{ folder?: string; cancelled?: boolean }>('POST', '/api/welcome/pick'),
  welcomeUse: (folder: string, txAdminPort?: number) => request<{ root: string; external: boolean; needsTools: boolean }>('POST', '/api/welcome/use', { folder, txAdminPort }),
  welcomeTools: () => request<DbToolsState>('POST', '/api/welcome/tools'),
  welcomeProgress: () => request<WelcomeProgress>('GET', '/api/welcome/progress'),
  hostedBackups: () => request<HostedBackups>('GET', '/api/hosted-backups'),
  createHostBackup: () => request<{ started: boolean }>('POST', '/api/hosted-backups'),
  hostBackupLink: (id: string) => request<{ url: string }>('GET', `/api/hosted-backups/${encodeURIComponent(id)}/download`),
  restoreHostBackup: (id: string) => request<{ restoring: boolean }>('POST', `/api/hosted-backups/${encodeURIComponent(id)}/restore`),
  deleteHostBackup: (id: string) => request<{ deleted: string }>('DELETE', `/api/hosted-backups/${encodeURIComponent(id)}`),
  createDatabaseBackup: () => request<{ id: string; tables: number | null }>('POST', '/api/hosted-backups/database'),
  deleteDatabaseBackup: (id: string) => request<{ deleted: string }>('DELETE', `/api/hosted-backups/database/${encodeURIComponent(id)}`),
  openDatabaseBackups: () => request<{ opened: boolean }>('POST', '/api/hosted-backups/database/open'),
  move: () => request<MoveStatus>('GET', '/api/move'),
  moveCheck: (login: MoveLogin) => request<MoveCheck>('POST', '/api/move/check', login),
  moveStart: (login: MoveLogin) => request<MoveStatus>('POST', '/api/move/start', login),
  moveContinue: () => request<MoveStatus>('POST', '/api/move/continue'),
  movePause: () => request<MoveStatus>('POST', '/api/move/pause'),
  moveFinish: (options: { stopLocal: boolean; playersOk?: boolean }) => request<MoveStatus & { relaunching: boolean }>('POST', '/api/move/finish', options),
  moveCancel: () => request<MoveStatus>('POST', '/api/move/cancel'),
  hostedServers: (url: string, key: string) => request<{ url: string; servers: HostedServerChoice[] }>('POST', '/api/welcome/hosted/servers', { url, key }),
  hostedCheck: (login: HostedLogin) => request<HostedCheck>('POST', '/api/welcome/hosted/check', login),
  hostedUse: (login: HostedLogin) => request<{ root: string; relaunching: boolean }>('POST', '/api/welcome/hosted/use', login),
  welcomeNew: (folder: string, framework: Framework) => request<NewServerJob>('POST', '/api/welcome/new', { folder, framework }),
  welcomeRelaunch: () => request<{ relaunching: boolean }>('POST', '/api/welcome/relaunch'),
  welcomeForget: () => request<{ relaunching: boolean }>('POST', '/api/welcome/forget'),
  startPanel: () => request<{ started?: boolean; alreadyRunning?: boolean }>('POST', '/api/server/start-panel'),
  txAdminPin: () => request<{ pin: string | null; panelUp: boolean }>('GET', '/api/server/pin'),
  start: () => request('POST', '/api/server/start', {}),
  stop: (reason?: string) => request('POST', '/api/server/stop', { reason }),
  restart: (reason?: string) => request('POST', '/api/server/restart', { reason }),
  restartLater: (minutes: number) => request<{ at: number }>('POST', '/api/server/restart-later', { minutes }),
  cancelRestartLater: () => request('DELETE', '/api/server/restart-later'),
  announce: (message: string) => request<{ players: number }>('POST', '/api/announce', { message }),
  problems: (fresh = false) => request<Problem[]>('GET', `/api/problems${fresh ? '?fresh=1' : ''}`),
  fixProblem: (id: string) => request<FixResult>('POST', '/api/problems/fix', { id }),
  profile: () => request<ServerProfile>('GET', '/api/profile'),
  setSlots: (maxClients: number) => request<ServerProfile>('PUT', '/api/profile/slots', { maxClients }),
  reach: () => request<ReachReport>('GET', '/api/reach'),
  reachFirewall: () => request<{ asked: boolean }>('POST', '/api/reach/firewall'),
  scriptCheck: (name: string) => request<ScriptReport>('GET', `/api/resources/${q(name)}/check`),
  scriptCheckFix: (name: string, id: string) => request<FixResult>('POST', `/api/resources/${q(name)}/check/fix`, { id }),
  history: () => request<ChangeRecord[]>('GET', '/api/history'),
  undoChange: (id: string) => request<{ message: string }>('POST', `/api/history/${q(id)}/undo`),
  health: () => request<HealthFinding[]>('GET', '/api/health'),
  healthFix: (id: string) => request<FixResult>('POST', '/api/health/fix', { id }),
  doctor: () => request<DoctorReport>('GET', '/api/health/doctor'),
  doctorFix: (id: string) => request<FixResult>('POST', '/api/health/doctor/fix', { id }),
  recentFixes: () => request<FixRecord[]>('GET', '/api/problems/fixes'),
  undoFix: (id: string) => request<{ message: string }>('POST', `/api/problems/fixes/${q(id)}/undo`),
  events: () => request<AppEvent[]>('GET', '/api/events'),
  markSeen: (id?: string) => request('POST', '/api/events/seen', { id }),

  backups: () => request<BackupList>('GET', '/api/backups'),
  createBackup: () => request<ServerBackup>('POST', '/api/backups'),
  restoreBackup: (id: string, parts: BackupPart[]) => request<{ safetyBackup: string; serverStarted: boolean }>('POST', `/api/backups/${q(id)}/restore`, { parts }),
  deleteBackup: (id: string) => request('DELETE', `/api/backups/${q(id)}`),
  openBackupsFolder: () => request('POST', '/api/backups/open-folder'),

  automation: () => request<Automation>('GET', '/api/automation'),
  setAutomation: (patch: Partial<Omit<Automation, 'backups' | 'keepAwake'>> & {
    backups?: Partial<Automation['backups']>;
    keepAwake?: { enabled?: boolean; screenOnBattery?: boolean };
  }) => request<Automation>('PUT', '/api/automation', patch),

  hostedTxAdmin: (fresh = false) => request<HostedTxAdmin>('GET', `/api/hosted-txadmin${fresh ? '?fresh=1' : ''}`),
  alerts: () => request<{ discord: DiscordAlerts }>('GET', '/api/alerts'),
  setDiscordWebhook: (url: string) => request<{ discord: DiscordAlerts }>('PUT', '/api/alerts/discord', { url }),
  forgetDiscordWebhook: () => request<{ discord: DiscordAlerts }>('DELETE', '/api/alerts/discord'),
  testDiscord: () => request<{ discord: DiscordAlerts }>('POST', '/api/alerts/discord/test'),

  console: (since?: number) => request<ConsoleChunk>('GET', `/api/console${since === undefined ? '' : `?since=${since}`}`),
  command: (command: string) => request('POST', '/api/console/command', { command }),

  resources: () => request<ResourceList>('GET', '/api/resources'),
  refresh: () => request<ResourceList>('POST', '/api/resources/refresh'),
  resourceAction: (name: string, action: string) => request<{ state: string }>('POST', `/api/resources/${q(name)}/action`, { action }),
  restartChecked: (name: string) => request<RestartResult>('POST', `/api/resources/${q(name)}/restart-checked`),
  sqlFiles: (name: string) => request<string[]>('GET', `/api/resources/${q(name)}/sql-files`),
  installStatus: () => request<InstallStatus>('GET', '/api/resources/install/status'),
  installPick: (type: 'file' | 'folder') => request<{ installed?: InstalledResource[]; cancelled?: boolean }>('POST', '/api/resources/install/pick', { type }),
  setBoot: (name: string, enabled: boolean) => request<{ stoppedNow?: boolean }>('POST', `/api/resources/${q(name)}/boot`, { enabled }),
  activate: (name: string, boot: boolean, start: boolean) => request('POST', `/api/resources/${q(name)}/activate`, { boot, start }),
  runSql: (name: string, file: string) => request('POST', `/api/resources/${q(name)}/sql`, { file }),
  removeResource: (name: string) => request('DELETE', `/api/resources/${q(name)}`),
  installGithub: (url: string) => request<{ installed: InstalledResource[] }>('POST', '/api/resources/install/github', { url }),
  installUpload: (file: File, onProgress: (fraction: number) => void) => uploadWithProgress(`/api/resources/install/upload?filename=${q(file.name)}`, file, onProgress),
  trash: () => request<TrashItem[]>('GET', '/api/trash'),
  restoreTrash: (id: string) => request('POST', `/api/trash/${q(id)}/restore`),

  files: (scope: string) => request<{ files: FileEntry[]; truncated: boolean }>('GET', `/api/files?scope=${q(scope)}`),
  file: (scope: string, path: string) => request<EditableFile>('GET', `/api/file?scope=${q(scope)}&path=${q(path)}`),
  saveFile: (scope: string, path: string, content: string, etag: string, force = false) => request<EditableFile>('PUT', '/api/file', { scope, path, content, etag, force }),
  saveFields: (scope: string, path: string, changes: { id: string; value: unknown }[], etag: string, force = false) => request<EditableFile>('PUT', '/api/file/fields', { scope, path, changes, etag, force }),
  versions: (scope: string, path: string) => request<FileVersion[]>('GET', `/api/file/versions?scope=${q(scope)}&path=${q(path)}`),
  restoreVersion: (scope: string, path: string, id: string) => request<EditableFile>('POST', '/api/file/restore', { scope, path, id }),

  browse: (path: string) => request<BrowseFolder>('GET', `/api/browse?path=${q(path)}`),
  fileDetails: (path: string) => request<FileDetails>('GET', `/api/browse/info?path=${q(path)}`),
  searchFiles: (query: string, mode: 'names' | 'text', path: string) => request<SearchResponse>('GET', `/api/browse/search?q=${q(query)}&mode=${mode}&path=${q(path)}`),
  rawUrl: (path: string, download = false) => `/api/browse/raw?path=${q(path)}${download ? '&download=1' : ''}`,
  /** A screen that broke, for CityHQ's log (and so for the technical details of a report). */
  clientError: (message: string, stack: string, page: string) => request<{ logged: boolean }>('POST', '/api/client-error', { message, stack, page }),
  uploadCheck: (folder: string, files: { name: string; size: number }[]) => request<UploadCheck>('POST', '/api/browse/upload-check', { folder, files }),
  addFile: (folder: string, file: File, onProgress: (fraction: number) => void) => sendWithProgress<FileChangeResult>('POST', `/api/browse/upload?folder=${q(folder)}&name=${q(file.name)}`, file, onProgress),
  replaceFile: (path: string, file: File, onProgress: (fraction: number) => void) => sendWithProgress<FileChangeResult>('PUT', `/api/browse/file?path=${q(path)}`, file, onProgress),
  makeFolder: (path: string, name: string) => request<FileChangeResult>('POST', '/api/browse/folder', { path, name }),
  renameItem: (path: string, name: string) => request<FileChangeResult>('POST', '/api/browse/rename', { path, name }),
  deleteItem: (path: string) => request<FileChangeResult>('POST', '/api/browse/delete', { path }),

  players: () => request<Player[]>('GET', '/api/players'),
  shared: () => request<Shared>('GET', '/api/shared'),
  inventory: (id: number) => request<InventoryItem[]>('GET', `/api/players/${id}/inventory`),
  playerAction: (id: number, action: string, extra: Record<string, unknown> = {}) => request<{ message: string }>('POST', `/api/players/${id}/action`, { action, ...extra }),
  bans: () => request<Ban[]>('GET', '/api/bans'),
  unban: (id: number) => request('DELETE', `/api/bans/${id}`),

  dashboard: () => request<Dashboard>('GET', '/api/dashboard'),
  setGreeting: (name: string) => request<{ greetingName: string }>('PUT', '/api/settings/greeting', { name }),
  world: () => request<World>('GET', '/api/city/world'),
  setWorld: (patch: Partial<World>) => request<World>('POST', '/api/city/world', patch),
  banner: (title: string, message: string, seconds: number, countdown: boolean) => request<{ players: number }>('POST', '/api/city/banner', { title, message, seconds, countdown }),
  reviveAll: () => request<{ revived: number }>('POST', '/api/city/revive-all'),
  clearVehicles: (seconds: number) => request<{ removed?: number; scheduled?: number }>('POST', '/api/city/clear-vehicles', { seconds }),
  whitelist: () => request<Whitelist>('GET', '/api/city/whitelist'),
  setWhitelist: (change: { enabled?: boolean; add?: { id: string; name: string }; remove?: string }) => request<Whitelist>('PUT', '/api/city/whitelist', change),
  knownPlayers: () => request<KnownPlayer[]>('GET', '/api/known-players'),
  admins: () => request<AdminsResponse>('GET', '/api/admins'),
  addAdmin: (identifier: string, role: AdminRole, name: string) => request<{ saved: boolean; live: boolean }>('POST', '/api/admins', { identifier, role, name }),
  removeAdmin: (identifier: string) => request<{ removed: number; live: boolean }>('DELETE', `/api/admins/${q(identifier)}`),

  settings: () => request<Settings>('GET', '/api/settings'),
  setLan: (enabled: boolean) => request<{ lanEnabled: boolean; lanListening: boolean; errors: string[] }>('POST', '/api/settings/lan', { enabled }),
  newPasscode: () => request<{ passcode: string }>('POST', '/api/settings/passcode'),
  pairing: (url?: string) => request<{ url: string; svg: string }>('POST', '/api/settings/pairing', { url }),
  phones: () => request<{ phones: PhoneSession[]; older: number }>('GET', '/api/settings/phones'),
  signOutPhone: (id: string) => request<{ signedOut: number }>('POST', `/api/settings/phones/${q(id)}/sign-out`),
  signOutPhones: () => request<{ signedOut: number }>('POST', '/api/settings/phones/sign-out-all'),
  openNetworkSettings: (page?: NetworkInfo['page']) => request<{ opened: boolean }>('POST', '/api/settings/network/open', { page }),

  report: (what: string, doing: string, includeDetails: boolean) => request<{ title: string; body: string; url: string; complete: boolean }>('POST', '/api/report', { what, doing, includeDetails }),

  updates: () => request<UpdateStatus>('GET', '/api/updates'),
  checkUpdates: () => request<UpdateStatus>('POST', '/api/updates/check'),
  installUpdate: () => request<UpdateStatus>('POST', '/api/updates/install'),
  setAutoUpdate: (enabled: boolean) => request<UpdateStatus>('PUT', '/api/updates/auto', { enabled }),
};

export interface UpdateStatus {
  current: string;
  available: boolean;
  latest: { version: string; notes: string; page: string; publishedAt: string | null; sizeMb: number | null } | null;
  checking: boolean;
  checkedAt: number | null;
  error: string | null;
  autoCheck: boolean;
  /** Why this copy can't install it by itself (then it's downloaded from GitHub instead). */
  cantInstall: string | null;
  job: { step: string; mb: number; totalMb: number | null; error: string | null; done: boolean } | null;
  lastLog: string | null;
}

export const SERVER_SCOPE = '__server__';
