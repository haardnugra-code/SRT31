import { UserAccount, UserAccountRole, UserAccountsJSONDatabase } from '../types';

export const USER_ACCOUNTS_STORAGE_KEY = 'sr_user_accounts_json';
export const INITIAL_SETUP_PASSWORD = '313131';
const LEGACY_SETUP_PASSWORD = 'sr31user';

interface SeedUserBlueprint {
  id: string;
  username: string;
  fullName: string;
  nip: string;
  role: UserAccountRole;
  jobTitle: string;
  assignedDorm: string;
  email?: string;
}

const DEFAULT_18_USER_BLUEPRINTS: SeedUserBlueprint[] = [
  {
    id: 'USR-01',
    username: 'yuni.arsi',
    fullName: 'YUNI ARSI, S.Pd',
    nip: '197206051999032002',
    role: 'admin',
    jobTitle: 'Kepala Sekolah',
    assignedDorm: 'Semua Asrama',
    email: 'kepala.sekolah@sekolahrakyat31.id'
  },
  {
    id: 'USR-02',
    username: 'hisnul.hashin',
    fullName: 'HISNUL HASHIN, SE',
    nip: '197406262025211027',
    role: 'admin',
    jobTitle: 'Wali Asrama Mandiri',
    assignedDorm: 'Semua Asrama',
    email: 'hisnul.hashin@sekolahrakyat31.id'
  },
  {
    id: 'USR-03',
    username: 'ardian.nugraha',
    fullName: 'M ARDIAN NUGRAHA',
    nip: '199202042026221001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama Dewantara'
  },
  {
    id: 'USR-04',
    username: 'ulpa.jayanti',
    fullName: 'ULPA JAYANTI',
    nip: '199412032026222001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama Cut Nyak Dien'
  },
  {
    id: 'USR-05',
    username: 'muhamad.isroni',
    fullName: 'Muhamad Isroni',
    nip: '199311082026221001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama Pattimura'
  },
  {
    id: 'USR-06',
    username: 'jepri.julianto',
    fullName: 'Jepri Julianto',
    nip: '200007292026221001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama Teuku Umar'
  },
  {
    id: 'USR-07',
    username: 'yuniarti.anggraini',
    fullName: 'Yuniarti Anggraini',
    nip: '199106092026222001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama RA Kartini'
  },
  {
    id: 'USR-08',
    username: 'sri.agustina',
    fullName: 'SRI AGUSTINA',
    nip: '199808262026222001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama Dewi Sartika'
  },
  {
    id: 'USR-09',
    username: 'yogi.antoni',
    fullName: 'Yogi Antoni',
    nip: '199208202026221002',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama Dewantara'
  },
  {
    id: 'USR-10',
    username: 'oktra.suhri',
    fullName: 'Oktra Suhri',
    nip: '199210172026221001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama Pattimura'
  },
  {
    id: 'USR-11',
    username: 'muhammad.irfan',
    fullName: 'Muhammad Irfan',
    nip: '199801202026221001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama Teuku Umar'
  },
  {
    id: 'USR-12',
    username: 'angginta.ginting',
    fullName: 'Angginta Christia Ginting',
    nip: '198611172026222001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama Cut Nyak Dien'
  },
  {
    id: 'USR-13',
    username: 'umi.kulsum',
    fullName: 'Umi Kulsum',
    nip: '199305112026222001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama RA Kartini'
  },
  {
    id: 'USR-14',
    username: 'denok.permatasari',
    fullName: 'Denok Permatasari Heri',
    nip: '199707202026222001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama Dewi Sartika'
  },
  {
    id: 'USR-15',
    username: 'vivin.oktasari',
    fullName: 'Vivin Dian Oktasari',
    nip: '199706162026222001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama Cut Nyak Dien'
  },
  {
    id: 'USR-16',
    username: 'nurul.huda',
    fullName: 'Nurul Huda',
    nip: '198903202026222001',
    role: 'admin',
    jobTitle: 'Wali Asuh',
    assignedDorm: 'Asrama RA Kartini'
  },
  {
    id: 'USR-17',
    username: 'guru.bk',
    fullName: 'Koordinator Guru BK',
    nip: '199001012026221017',
    role: 'guru',
    jobTitle: 'Guru Bimbingan & Konseling',
    assignedDorm: 'Semua Asrama'
  },
  {
    id: 'USR-18',
    username: 'guru.pengampu',
    fullName: 'Koordinator Guru Pengampu',
    nip: '199001012026221018',
    role: 'guru',
    jobTitle: 'Guru Pengampu Kelas',
    assignedDorm: 'Semua Asrama'
  }
];

function generateSalt(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Pure JS SHA-256 fallback if SubtleCrypto is unavailable on non-HTTPS origins
function sha256Fallback(ascii: string): string {
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));
  const maxWord = Math.pow(2, 32);
  let result = '';
  const words: number[] = [];
  const asciiBitLength = ascii.length * 8;
  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, number> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  let padded = ascii + '\x80';
  while ((padded.length % 64) - 56) padded += '\x00';
  for (let i = 0; i < padded.length; i++) {
    const j = padded.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }
    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const encoder = new TextEncoder();
      const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      return sha256Fallback(input);
    }
  }
  return sha256Fallback(input);
}

export async function hashPassword(password: string, existingSalt?: string): Promise<string> {
  const salt = existingSalt || generateSalt();
  const digest = await sha256Hex(`${salt}:${password}`);
  return `sha256$${salt}$${digest}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash || !storedHash.startsWith('sha256$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  const actualHex = await sha256Hex(`${salt}:${password}`);
  // Constant-time string comparison
  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i++) {
    diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

export function sanitizePhotoUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return undefined;
}

export function isSuperAdminUser(user?: UserAccount | null): boolean {
  if (!user || !user.isActive || user.role !== 'admin') return false;
  const id = String(user.id || '').trim().toUpperCase();
  const username = String(user.username || '').trim().toLowerCase();
  return id === 'USR-03' || username === 'ardian.nugraha';
}

export function formatUserNip(nip?: string): string {
  const clean = String(nip || '').trim();
  if (!clean || clean === '-') return '';
  return clean;
}

export function getUserInitials(fullName: string): string {
  const clean = String(fullName || '')
    .replace(/,.*$/, '')
    .trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function buildUserAccountsJSONDatabase(users: UserAccount[]): UserAccountsJSONDatabase {
  return {
    schemaVersion: '1.0.0',
    updatedAt: new Date().toISOString(),
    totalUsers: users.length,
    hashAlgorithm: 'SHA-256-SALTED',
    users
  };
}

export function loadUserAccountsJSONDatabase(): UserAccountsJSONDatabase | null {
  try {
    const raw = localStorage.getItem(USER_ACCOUNTS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.users) && parsed.users.length > 0) {
      return parsed as UserAccountsJSONDatabase;
    }
  } catch (err) {
    console.error('Failed to load user accounts JSON:', err);
  }
  return null;
}

export function saveUserAccountsJSONDatabase(users: UserAccount[]): UserAccountsJSONDatabase {
  const db = buildUserAccountsJSONDatabase(users);
  try {
    localStorage.setItem(USER_ACCOUNTS_STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Failed to save user accounts JSON:', err);
  }
  return db;
}

function verifyPasswordSyncFallback(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith('sha256$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  return sha256Fallback(`${salt}:${password}`) === expectedHex;
}

export function loadUserAccountsSync(): UserAccount[] {
  const db = loadUserAccountsJSONDatabase();
  if (db && Array.isArray(db.users) && db.users.length > 0) {
    let migrated = false;
    const upgradedUsers = db.users.map((u) => {
      if (u.mustChangePassword && verifyPasswordSyncFallback(LEGACY_SETUP_PASSWORD, u.passwordHash)) {
        migrated = true;
        const salt = generateSalt();
        const digest = sha256Fallback(`${salt}:${INITIAL_SETUP_PASSWORD}`);
        return {
          ...u,
          passwordHash: `sha256$${salt}$${digest}`,
          updatedAt: new Date().toISOString()
        };
      }
      return u;
    });
    if (migrated) {
      saveUserAccountsJSONDatabase(upgradedUsers);
    }
    return upgradedUsers;
  }
  // Synchronous first-boot seed using sha256Fallback so UI always has 18 users immediately
  const nowIso = new Date().toISOString();
  const seeded: UserAccount[] = DEFAULT_18_USER_BLUEPRINTS.map((bp) => {
    const salt = generateSalt();
    const digest = sha256Fallback(`${salt}:${INITIAL_SETUP_PASSWORD}`);
    return {
      ...bp,
      passwordHash: `sha256$${salt}$${digest}`,
      mustChangePassword: true,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso
    };
  });
  saveUserAccountsJSONDatabase(seeded);
  return seeded;
}

export async function resetSingleUserToDefaultPassword(user: UserAccount): Promise<UserAccount> {
  const passwordHash = await hashPassword(INITIAL_SETUP_PASSWORD);
  return {
    ...user,
    passwordHash,
    mustChangePassword: true,
    updatedAt: new Date().toISOString()
  };
}

export async function resetAllUsersToDefaultPassword(users: UserAccount[]): Promise<UserAccount[]> {
  const nowIso = new Date().toISOString();
  return Promise.all(
    users.map(async (u) => {
      const passwordHash = await hashPassword(INITIAL_SETUP_PASSWORD);
      return {
        ...u,
        passwordHash,
        mustChangePassword: true,
        updatedAt: nowIso
      };
    })
  );
}

export async function authenticateUserAccount(
  users: UserAccount[],
  identifier: string,
  password: string
): Promise<{ success: boolean; user?: UserAccount; error?: string }> {
  const cleanId = identifier.trim().toLowerCase();
  const cleanPwd = password.trim();

  if (!cleanId || !cleanPwd) {
    return { success: false, error: 'Username dan kata sandi wajib diisi.' };
  }

  const target = users.find(
    (u) =>
      u.username.toLowerCase() === cleanId ||
      u.id.toLowerCase() === cleanId ||
      (u.email && u.email.toLowerCase() === cleanId)
  );

  if (!target) {
    return { success: false, error: 'Akun tidak ditemukan. Periksa kembali username Anda.' };
  }

  if (!target.isActive) {
    return { success: false, error: 'Akun ini sedang dinonaktifkan oleh administrator.' };
  }

  const isMatch = await verifyPassword(cleanPwd, target.passwordHash);
  if (!isMatch) {
    return { success: false, error: 'Kata sandi salah. Silakan periksa kembali.' };
  }

  return { success: true, user: target };
}

export function downloadUserAccountsJSON(users: UserAccount[]): string {
  const db = buildUserAccountsJSONDatabase(users);
  const dateStr = new Date().toISOString().split('T')[0];
  const fileName = `Database_18_User_Sekolah_Rakyat_${dateStr}.json`;

  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return fileName;
}

export function parseImportedUserAccountsJSON(rawText: string): {
  success: boolean;
  users?: UserAccount[];
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && Array.isArray(parsed.users)
      ? parsed.users
      : null;

    if (!list || list.length === 0) {
      return { success: false, error: 'File JSON tidak berisi daftar user yang valid.' };
    }

    const nowIso = new Date().toISOString();
    const seenUsernames = new Set<string>();
    const sanitized: UserAccount[] = [];

    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || typeof item !== 'object') continue;
      const username = String(item.username || '').trim().toLowerCase();
      const fullName = String(item.fullName || '').trim();
      const passwordHash = String(item.passwordHash || '').trim();
      if (!username || !fullName || !passwordHash.startsWith('sha256$')) {
        continue;
      }
      if (seenUsernames.has(username)) continue;
      seenUsernames.add(username);

      sanitized.push({
        id: String(item.id || `USR-${String(i + 1).padStart(2, '0')}`),
        username,
        fullName,
        nip: String(item.nip || '-'),
        role: item.role === 'guru' ? 'guru' : 'admin',
        jobTitle: String(item.jobTitle || (item.role === 'guru' ? 'Guru Pengampu' : 'Wali Asuh')),
        assignedDorm: String(item.assignedDorm || 'Semua Asrama'),
        phone: item.phone ? String(item.phone).trim() : undefined,
        email: item.email ? String(item.email).trim() : undefined,
        photo: sanitizePhotoUrl(item.photo),
        passwordHash,
        mustChangePassword: Boolean(item.mustChangePassword),
        isActive: item.isActive !== false,
        lastLoginAt: item.lastLoginAt ? String(item.lastLoginAt) : undefined,
        createdAt: item.createdAt ? String(item.createdAt) : nowIso,
        updatedAt: nowIso
      });
    }

    if (sanitized.length === 0) {
      return {
        success: false,
        error: 'Tidak ada akun dengan format hash keamanan valid (sha256$) pada file JSON tersebut.'
      };
    }

    return { success: true, users: sanitized };
  } catch (err) {
    return { success: false, error: `Gagal membaca file JSON: ${String(err)}` };
  }
}
