import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BookOpen, Users, PlusCircle, FileText, BarChart3, Cloud,
  RefreshCw, LogOut, Trash2, Pencil, Check, X, Search,
  MessageCircle, Calendar, UserPlus, Eye, EyeOff, ChevronRight
} from 'lucide-react';
import {
  initGoogleAuth,
  requestDriveAccess,
  loadDatabaseFromDrive,
  saveDatabaseToDrive
} from './services/googleDrive';

const STORAGE_KEY_USER = 'mutabaah_pro_user_v1';
const STORAGE_KEY_USERS_LIST = 'mutabaah_pro_users_list_v1';
const STORAGE_KEY_LOCAL_DB = 'mutabaah_pro_cache_db_v1';
const STORAGE_KEY_DRIVE_SESSION = 'mutabaah_pro_drive_session_v1';

const PREDIKAT_OPTIONS = ['Mumtaz', 'Jayyid Jiddan', 'Jayyid', 'Maqbul'];

const SURAH_LIST = [
  { number: 1, name: "Al-Fatihah", juz: 1, verses: 7 },
  { number: 2, name: "Al-Baqarah", juz: 1, verses: 286 },
  { number: 3, name: "Ali 'Imran", juz: 3, verses: 200 },
  { number: 4, name: "An-Nisa'", juz: 4, verses: 176 },
  { number: 5, name: "Al-Ma'idah", juz: 6, verses: 120 },
  { number: 6, name: "Al-An'am", juz: 7, verses: 165 },
  { number: 7, name: "Al-A'raf", juz: 8, verses: 206 },
  { number: 8, name: "Al-Anfal", juz: 9, verses: 75 },
  { number: 9, name: "At-Taubah", juz: 10, verses: 129 },
  { number: 10, name: "Yunus", juz: 11, verses: 109 },
  { number: 11, name: "Hud", juz: 11, verses: 123 },
  { number: 12, name: "Yusuf", juz: 12, verses: 111 },
  { number: 13, name: "Ar-Ra'd", juz: 13, verses: 43 },
  { number: 14, name: "Ibrahim", juz: 13, verses: 52 },
  { number: 15, name: "Al-Hijr", juz: 14, verses: 99 },
  { number: 16, name: "An-Nahl", juz: 14, verses: 128 },
  { number: 17, name: "Al-Isra'", juz: 15, verses: 111 },
  { number: 18, name: "Al-Kahf", juz: 15, verses: 110 },
  { number: 19, name: "Maryam", juz: 16, verses: 98 },
  { number: 20, name: "Taha", juz: 16, verses: 135 },
  { number: 21, name: "Al-Anbiya'", juz: 17, verses: 112 },
  { number: 22, name: "Al-Hajj", juz: 17, verses: 78 },
  { number: 23, name: "Al-Mu'minun", juz: 18, verses: 118 },
  { number: 24, name: "An-Nur", juz: 18, verses: 64 },
  { number: 25, name: "Al-Furqan", juz: 18, verses: 77 },
  { number: 26, name: "Asy-Syu'ara'", juz: 19, verses: 227 },
  { number: 27, name: "An-Naml", juz: 19, verses: 93 },
  { number: 28, name: "Al-Qasas", juz: 20, verses: 88 },
  { number: 29, name: "Al-'Ankabut", juz: 20, verses: 69 },
  { number: 30, name: "Ar-Rum", juz: 21, verses: 60 },
  { number: 31, name: "Luqman", juz: 21, verses: 34 },
  { number: 32, name: "As-Sajdah", juz: 21, verses: 30 },
  { number: 33, name: "Al-Ahzab", juz: 21, verses: 73 },
  { number: 34, name: "Saba'", juz: 22, verses: 54 },
  { number: 35, name: "Fatir", juz: 22, verses: 45 },
  { number: 36, name: "Yasin", juz: 22, verses: 83 },
  { number: 37, name: "As-Saffat", juz: 23, verses: 182 },
  { number: 38, name: "Sad", juz: 23, verses: 88 },
  { number: 39, name: "Az-Zumar", juz: 23, verses: 75 },
  { number: 40, name: "Ghafir", juz: 24, verses: 85 },
  { number: 41, name: "Fussilat", juz: 24, verses: 54 },
  { number: 42, name: "Asy-Syura", juz: 25, verses: 53 },
  { number: 43, name: "Az-Zukhruf", juz: 25, verses: 89 },
  { number: 44, name: "Ad-Dukhan", juz: 25, verses: 59 },
  { number: 45, name: "Al-Jasiyah", juz: 25, verses: 37 },
  { number: 46, name: "Al-Ahqaf", juz: 26, verses: 35 },
  { number: 47, name: "Muhammad", juz: 26, verses: 38 },
  { number: 48, name: "Al-Fath", juz: 26, verses: 29 },
  { number: 49, name: "Al-Hujurat", juz: 26, verses: 18 },
  { number: 50, name: "Qaf", juz: 26, verses: 45 },
  { number: 51, name: "Az-Zariyat", juz: 26, verses: 60 },
  { number: 52, name: "At-Tur", juz: 27, verses: 49 },
  { number: 53, name: "An-Najm", juz: 27, verses: 62 },
  { number: 54, name: "Al-Qamar", juz: 27, verses: 55 },
  { number: 55, name: "Ar-Rahman", juz: 27, verses: 78 },
  { number: 56, name: "Al-Waqi'ah", juz: 27, verses: 96 },
  { number: 57, name: "Al-Hadid", juz: 27, verses: 29 },
  { number: 58, name: "Al-Mujadilah", juz: 28, verses: 22 },
  { number: 59, name: "Al-Hasyr", juz: 28, verses: 24 },
  { number: 60, name: "Al-Mumtahanah", juz: 28, verses: 13 },
  { number: 61, name: "As-Saff", juz: 28, verses: 14 },
  { number: 62, name: "Al-Jumu'ah", juz: 28, verses: 11 },
  { number: 63, name: "Al-Munafiqun", juz: 28, verses: 11 },
  { number: 64, name: "At-Tagabun", juz: 28, verses: 18 },
  { number: 65, name: "At-Talaq", juz: 28, verses: 12 },
  { number: 66, name: "At-Tahrim", juz: 28, verses: 12 },
  { number: 67, name: "Al-Mulk", juz: 29, verses: 30 },
  { number: 68, name: "Al-Qalam", juz: 29, verses: 52 },
  { number: 69, name: "Al-Haqqah", juz: 29, verses: 52 },
  { number: 70, name: "Al-Ma'arij", juz: 29, verses: 44 },
  { number: 71, name: "Nuh", juz: 29, verses: 28 },
  { number: 72, name: "Al-Jinn", juz: 29, verses: 28 },
  { number: 73, name: "Al-Muzzammil", juz: 29, verses: 20 },
  { number: 74, name: "Al-Muddassir", juz: 29, verses: 56 },
  { number: 75, name: "Al-Qiyamah", juz: 29, verses: 40 },
  { number: 76, name: "Al-Insan", juz: 29, verses: 31 },
  { number: 77, name: "Al-Mursalat", juz: 29, verses: 50 },
  { number: 78, name: "An-Naba'", juz: 30, verses: 40 },
  { number: 79, name: "An-Nazi'at", juz: 30, verses: 46 },
  { number: 80, name: "'Abasa", juz: 30, verses: 42 },
  { number: 81, name: "At-Takwir", juz: 30, verses: 29 },
  { number: 82, name: "Al-Infitar", juz: 30, verses: 19 },
  { number: 83, name: "Al-Mutaffifin", juz: 30, verses: 36 },
  { number: 84, name: "Al-Insyiqaq", juz: 30, verses: 25 },
  { number: 85, name: "Al-Buruj", juz: 30, verses: 22 },
  { number: 86, name: "At-Tariq", juz: 30, verses: 17 },
  { number: 87, name: "Al-A'la", juz: 30, verses: 19 },
  { number: 88, name: "Al-Gasyiyah", juz: 30, verses: 26 },
  { number: 89, name: "Al-Fajr", juz: 30, verses: 30 },
  { number: 90, name: "Al-Balad", juz: 30, verses: 20 },
  { number: 91, name: "Asy-Syams", juz: 30, verses: 15 },
  { number: 92, name: "Al-Lail", juz: 30, verses: 21 },
  { number: 93, name: "Ad-Duha", juz: 30, verses: 11 },
  { number: 94, name: "Asy-Syarh", juz: 30, verses: 8 },
  { number: 95, name: "At-Tin", juz: 30, verses: 8 },
  { number: 96, name: "Al-'Alaq", juz: 30, verses: 19 },
  { number: 97, name: "Al-Qadr", juz: 30, verses: 5 },
  { number: 98, name: "Al-Bayyinah", juz: 30, verses: 8 },
  { number: 99, name: "Az-Zalzalah", juz: 30, verses: 8 },
  { number: 100, name: "Al-'Adiyat", juz: 30, verses: 11 },
  { number: 101, name: "Al-Qari'ah", juz: 30, verses: 11 },
  { number: 102, name: "At-Takasur", juz: 30, verses: 8 },
  { number: 103, name: "Al-'Asr", juz: 30, verses: 3 },
  { number: 104, name: "Al-Humazah", juz: 30, verses: 9 },
  { number: 105, name: "Al-Fil", juz: 30, verses: 5 },
  { number: 106, name: "Quraisy", juz: 30, verses: 4 },
  { number: 107, name: "Al-Ma'un", juz: 30, verses: 7 },
  { number: 108, name: "Al-Kausar", juz: 30, verses: 3 },
  { number: 109, name: "Al-Kafirun", juz: 30, verses: 6 },
  { number: 110, name: "An-Nasr", juz: 30, verses: 3 },
  { number: 111, name: "Al-Lahab", juz: 30, verses: 5 },
  { number: 112, name: "Al-Ikhlas", juz: 30, verses: 4 },
  { number: 113, name: "Al-Falaq", juz: 30, verses: 5 },
  { number: 114, name: "An-Nas", juz: 30, verses: 6 }
];

const DEFAULT_DB = {
  institution: 'Pesantren Bina Salam Hidayatullah',
  musyrif: '',
  students: [],
  records: [],
  users: [],
  kepsekUsers: [],
  pengawasanPengampu: []
};

function mergeUsers(localUsers = [], cloudUsers = []) {
  const map = new Map();
  [...cloudUsers, ...localUsers].forEach((u) => {
    if (u && u.email) {
      map.set(u.email.toLowerCase().trim(), {
        ...u,
        email: u.email.toLowerCase().trim()
      });
    }
  });
  return Array.from(map.values());
}

function recalculateStudentsProgress(studentsList = [], recordsList = []) {
  return studentsList.map((student) => {
    const baseJuz =
      student.initialJuz !== undefined
        ? Number(student.initialJuz)
        : Math.max(
            0,
            Number(student.completedJuz || 0) -
              recordsList
                .filter(
                  (r) =>
                    (r.studentId === student.id || r.santriId === student.id) &&
                    r.type === 'Ziyadah' &&
                    r.inputMode === 'page'
                )
                .reduce(
                  (acc, r) =>
                    acc +
                    (Number(r.totalPagesSubmitted) ||
                      Math.max(0, (Number(r.pageTo) || 0) - (Number(r.pageFrom) || 0) + 1)),
                  0
                ) /
                20
          );

    const ziyadahPages = recordsList
      .filter(
        (r) =>
          (r.studentId === student.id || r.santriId === student.id) &&
          r.type === 'Ziyadah' &&
          r.inputMode === 'page'
      )
      .reduce(
        (acc, r) =>
          acc +
          (Number(r.totalPagesSubmitted) ||
            Math.max(0, (Number(r.pageTo) || 0) - (Number(r.pageFrom) || 0) + 1)),
        0
      );

    const totalPages = Math.max(0, Math.round(baseJuz * 20) + ziyadahPages);
    const totalJuz = Number((totalPages / 20).toFixed(1));

    return {
      ...student,
      initialJuz: Number(baseJuz.toFixed(1)),
      completedPages: totalPages,
      completedJuz: totalJuz
    };
  });
}

function formatRecordDetail(rec) {
  if (rec.inputMode === 'surah' && rec.surahName) {
    return `Juz ${rec.juz} • QS. ${rec.surahName} (${rec.ayahFrom}-${rec.ayahTo})`;
  }
  const pFrom = rec.pageFrom || 1;
  const pTo = rec.pageTo || pFrom;
  const count = Math.max(1, pTo - pFrom + 1);
  return `Juz ${rec.juz} • Hal. ${pFrom}–${pTo} (${count} Hal)`;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_USER);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [authMode, setAuthMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [authForm, setAuthForm] = useState({
    name: '',
    institution: 'Pesantren Bina Salam Hidayatullah',
    email: '',
    password: ''
  });
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [isRecoveringAuth, setIsRecoveringAuth] = useState(false);

  const [db, setDb] = useState(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY_LOCAL_DB);
      return cached ? { ...DEFAULT_DB, ...JSON.parse(cached) } : DEFAULT_DB;
    } catch {
      return DEFAULT_DB;
    }
  });

  const [driveSession, setDriveSession] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DRIVE_SESSION);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [driveConnected, setDriveConnected] = useState(() => Boolean(driveSession?.accessToken));
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  const [activeTab, setActiveTab] = useState('ringkasan');
  const [searchSantri, setSearchSantri] = useState('');
  const [expandedStudentId, setExpandedStudentId] = useState(null);

  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [studentForm, setStudentForm] = useState({
    name: '',
    nis: '',
    halaqah: 'Halaqah Abu Bakar',
    initialJuz: 0,
    targetJuz: 30,
    parentPhone: ''
  });

  const [recordForm, setRecordForm] = useState({
    studentId: '',
    date: new Date().toISOString().split('T')[0],
    type: 'Ziyadah',
    inputMode: 'page',
    juz: 30,
    pageFrom: 582,
    pageTo: 583,
    surahNumber: 78,
    ayahFrom: 1,
    ayahTo: 10,
    predikat: 'Mumtaz',
    notes: ''
  });

  const [editingRecord, setEditingRecord] = useState(null);
  const [editRecordForm, setEditRecordForm] = useState({
    id: '',
    studentId: '',
    date: '',
    type: 'Ziyadah',
    inputMode: 'page',
    juz: 30,
    pageFrom: 1,
    pageTo: 1,
    surahNumber: 78,
    ayahFrom: 1,
    ayahTo: 10,
    predikat: 'Mumtaz',
    notes: ''
  });

  const [selectedRaporStudentId, setSelectedRaporStudentId] = useState('');

  useEffect(() => {
    initGoogleAuth(() => {});
  }, []);

  const getLocalUsers = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_USERS_LIST) || '[]');
    } catch {
      return [];
    }
  };

  const saveLocalUsers = (users) => {
    localStorage.setItem(STORAGE_KEY_USERS_LIST, JSON.stringify(users));
  };

  const persistDriveSession = (tokenResponse) => {
    const expiresInSec = Number(tokenResponse.expires_in) || 3500;
    const sessionObj = {
      accessToken: tokenResponse.access_token,
      expiresAt: Date.now() + (expiresInSec - 120) * 1000
    };
    localStorage.setItem(STORAGE_KEY_DRIVE_SESSION, JSON.stringify(sessionObj));
    setDriveSession(sessionObj);
    return sessionObj.accessToken;
  };

  const saveAndSyncDatabase = useCallback(
    async (nextStudents, nextRecords, overrideMeta = {}) => {
      const recalculatedStudents = recalculateStudentsProgress(nextStudents, nextRecords);
      const localUsers = getLocalUsers();

      const updatedDb = {
        ...db,
        ...overrideMeta,
        institution: currentUser?.institution || db.institution || 'Pesantren Bina Salam Hidayatullah',
        musyrif: currentUser?.name || db.musyrif || '',
        students: recalculatedStudents,
        records: nextRecords,
        users: mergeUsers(localUsers, db.users || []),
        updatedAt: new Date().toISOString()
      };

      setDb(updatedDb);
      localStorage.setItem(STORAGE_KEY_LOCAL_DB, JSON.stringify(updatedDb));

      const activeToken = driveSession?.accessToken;
      if (activeToken) {
        setIsSyncing(true);
        try {
          const remoteLatest = await loadDatabaseFromDrive(activeToken);
          const mergedUsers = mergeUsers(localUsers, remoteLatest?.users || []);
          saveLocalUsers(mergedUsers);

          const finalDbToSave = {
            ...(remoteLatest || {}),
            ...updatedDb,
            users: mergedUsers,
            kepsekUsers: remoteLatest?.kepsekUsers || updatedDb.kepsekUsers || [],
            pengawasanPengampu: remoteLatest?.pengawasanPengampu || updatedDb.pengawasanPengampu || []
          };

          await saveDatabaseToDrive(activeToken, finalDbToSave);
          setDb(finalDbToSave);
          localStorage.setItem(STORAGE_KEY_LOCAL_DB, JSON.stringify(finalDbToSave));
          setSyncMessage('Tersinkron ke Drive');
        } catch (err) {
          console.error('Gagal menyimpan ke Drive:', err);
          setSyncMessage('Tersimpan lokal (cek koneksi Drive)');
        } finally {
          setIsSyncing(false);
        }
      }
    },
    [db, currentUser, driveSession]
  );

  const handleConnectDrive = () => {
    setIsSyncing(true);
    requestDriveAccess(async (tokenResponse) => {
      if (tokenResponse && tokenResponse.access_token) {
        try {
          const freshToken = persistDriveSession(tokenResponse);
          const remoteData = await loadDatabaseFromDrive(freshToken);
          const localUsers = getLocalUsers();

          if (!remoteData) {
            const initialDb = {
              ...db,
              institution: currentUser?.institution || 'Pesantren Bina Salam Hidayatullah',
              musyrif: currentUser?.name || '',
              users: localUsers,
              updatedAt: new Date().toISOString()
            };
            await saveDatabaseToDrive(freshToken, initialDb);
            setDb(initialDb);
            localStorage.setItem(STORAGE_KEY_LOCAL_DB, JSON.stringify(initialDb));
          } else {
            const mergedUsers = mergeUsers(localUsers, remoteData.users || []);
            saveLocalUsers(mergedUsers);
            const mergedDb = {
              ...DEFAULT_DB,
              ...remoteData,
              musyrif: currentUser?.name || remoteData.musyrif || '',
              users: mergedUsers
            };
            await saveDatabaseToDrive(freshToken, mergedDb);
            setDb(mergedDb);
            localStorage.setItem(STORAGE_KEY_LOCAL_DB, JSON.stringify(mergedDb));
          }
          setDriveConnected(true);
          setSyncMessage('Drive Terhubung');
        } catch (err) {
          console.error(err);
          alert('Gagal menghubungkan ke Google Drive. Pastikan semua izin dicentang.');
        } finally {
          setIsSyncing(false);
        }
      } else {
        setIsSyncing(false);
      }
    }, 'consent select_account');
  };

  const handleManualRefreshDrive = async () => {
    const activeToken = driveSession?.accessToken;
    if (!activeToken) {
      handleConnectDrive();
      return;
    }
    setIsSyncing(true);
    try {
      const remoteData = await loadDatabaseFromDrive(activeToken);
      if (remoteData) {
        const mergedUsers = mergeUsers(getLocalUsers(), remoteData.users || []);
        saveLocalUsers(mergedUsers);
        const updatedDb = { ...DEFAULT_DB, ...remoteData, users: mergedUsers };
        setDb(updatedDb);
        localStorage.setItem(STORAGE_KEY_LOCAL_DB, JSON.stringify(updatedDb));
        setSyncMessage('Data diperbarui');
      }
    } catch (err) {
      if (err?.message === 'TOKEN_EXPIRED') {
        handleConnectDrive();
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRecoverFromDrive = () => {
    setAuthError('');
    setAuthSuccess('');
    setIsRecoveringAuth(true);

    requestDriveAccess(async (tokenResponse) => {
      if (!tokenResponse || !tokenResponse.access_token) {
        setIsRecoveringAuth(false);
        return;
      }
      try {
        const freshToken = persistDriveSession(tokenResponse);
        const remoteData = await loadDatabaseFromDrive(freshToken);
        const cloudUsers = remoteData?.users || [];
        if (cloudUsers.length === 0) {
          setAuthError('Belum ada akun ustadz yang tersimpan di Google Drive ini. Silakan klik "Daftar Baru".');
          setIsRecoveringAuth(false);
          return;
        }
        const merged = mergeUsers(getLocalUsers(), cloudUsers);
        saveLocalUsers(merged);
        setDb((prev) => ({ ...prev, ...remoteData, users: merged }));
        setDriveConnected(true);
        setAuthSuccess(`Berhasil memulihkan ${merged.length} akun dari Drive! Silakan masuk dengan email & kata sandi.`);
        if (merged.length === 1) {
          setAuthForm((prev) => ({ ...prev, email: merged[0].email }));
        }
      } catch (err) {
        console.error(err);
        setAuthError('Gagal memulihkan akun dari Google Drive.');
      } finally {
        setIsRecoveringAuth(false);
      }
    }, 'consent select_account');
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    const usersList = getLocalUsers();
    const cleanEmail = authForm.email.toLowerCase().trim();
    const cleanPassword = authForm.password.trim();

    if (authMode === 'register') {
      if (!authForm.name.trim() || !cleanEmail || !cleanPassword) {
        setAuthError('Mohon lengkapi seluruh kolom pendaftaran.');
        return;
      }
      if (cleanPassword.length < 6) {
        setAuthError('Kata sandi minimal 6 karakter.');
        return;
      }
      if (usersList.some((u) => u.email.toLowerCase().trim() === cleanEmail)) {
        setAuthError('Email sudah terdaftar. Silakan masuk di tab "Masuk".');
        return;
      }
      const newUser = {
        id: Date.now().toString(),
        name: authForm.name.trim(),
        institution: authForm.institution.trim() || 'Pesantren Bina Salam Hidayatullah',
        email: cleanEmail,
        password: cleanPassword
      };
      const updatedUsers = [...usersList, newUser];
      saveLocalUsers(updatedUsers);
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(newUser));
      setCurrentUser(newUser);
    } else {
      const found = usersList.find((u) => u.email.toLowerCase().trim() === cleanEmail);
      if (!found) {
        setAuthError('Email tidak ditemukan di perangkat ini. Klik "Pulihkan Akun dari Google Drive" atau "Daftar Baru".');
        return;
      }
      if ((found.password || '').trim() !== cleanPassword) {
        setAuthError('Kata sandi salah.');
        return;
      }
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(found));
      setCurrentUser(found);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY_USER);
    setCurrentUser(null);
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!studentForm.name.trim()) return;

    const initJuz = Number(studentForm.initialJuz) || 0;
    const newStudent = {
      id: `std_${Date.now()}`,
      name: studentForm.name.trim(),
      nis: studentForm.nis.trim() || '-',
      halaqah: studentForm.halaqah.trim() || 'Halaqah Umum',
      musyrif: currentUser?.name || db.musyrif || '',
      initialJuz: initJuz,
      completedJuz: initJuz,
      completedPages: Math.round(initJuz * 20),
      targetJuz: Number(studentForm.targetJuz) || 30,
      parentPhone: studentForm.parentPhone.trim()
    };

    const nextStudents = [...(db.students || []), newStudent];
    await saveAndSyncDatabase(nextStudents, db.records || []);
    setStudentForm({
      name: '',
      nis: '',
      halaqah: studentForm.halaqah,
      initialJuz: 0,
      targetJuz: 30,
      parentPhone: ''
    });
    setShowAddStudentModal(false);
  };

  const handleDeleteStudent = async (student) => {
    if (!window.confirm(`Hapus santri "${student.name}" beserta seluruh riwayat setorannya?`)) return;
    const nextStudents = (db.students || []).filter((s) => s.id !== student.id);
    const nextRecords = (db.records || []).filter((r) => r.studentId !== student.id);
    await saveAndSyncDatabase(nextStudents, nextRecords);
  };

  const handleAddRecord = async (e) => {
    e.preventDefault();
    const targetStudentId = recordForm.studentId || db.students?.[0]?.id;
    if (!targetStudentId) {
      alert('Tambahkan data santri terlebih dahulu sebelum mencatat setoran.');
      return;
    }

    const selectedSurah = SURAH_LIST.find((s) => s.number === Number(recordForm.surahNumber)) || SURAH_LIST[77];
    const pFrom = Number(recordForm.pageFrom) || 1;
    const pTo = Math.max(pFrom, Number(recordForm.pageTo) || pFrom);
    const totalPagesSubmitted = recordForm.inputMode === 'page' ? pTo - pFrom + 1 : 0;

    const newRecord = {
      id: `rec_${Date.now()}`,
      studentId: targetStudentId,
      date: recordForm.date,
      type: recordForm.type,
      inputMode: recordForm.inputMode,
      juz: recordForm.inputMode === 'surah' ? selectedSurah.juz : Number(recordForm.juz) || 30,
      pageFrom: pFrom,
      pageTo: pTo,
      totalPagesSubmitted,
      surahNumber: selectedSurah.number,
      surahName: selectedSurah.name,
      ayahFrom: Number(recordForm.ayahFrom) || 1,
      ayahTo: Math.max(Number(recordForm.ayahFrom) || 1, Number(recordForm.ayahTo) || 1),
      predikat: recordForm.predikat,
      notes: recordForm.notes.trim(),
      musyrif: currentUser?.name || db.musyrif || ''
    };

    const nextRecords = [newRecord, ...(db.records || [])];
    await saveAndSyncDatabase(db.students || [], nextRecords);
    setRecordForm((prev) => ({ ...prev, notes: '' }));
    alert('Setoran mutaba\'ah berhasil disimpan!');
  };

  const openEditRecordModal = (rec) => {
    setEditingRecord(rec);
    setEditRecordForm({
      id: rec.id,
      studentId: rec.studentId,
      date: rec.date || new Date().toISOString().split('T')[0],
      type: rec.type || 'Ziyadah',
      inputMode: rec.inputMode || 'page',
      juz: Number(rec.juz) || 30,
      pageFrom: Number(rec.pageFrom) || 1,
      pageTo: Number(rec.pageTo) || Number(rec.pageFrom) || 1,
      surahNumber: Number(rec.surahNumber) || 78,
      ayahFrom: Number(rec.ayahFrom) || 1,
      ayahTo: Number(rec.ayahTo) || 10,
      predikat: rec.predikat || 'Mumtaz',
      notes: rec.notes || ''
    });
  };

  const handleSaveEditedRecord = async (e) => {
    e.preventDefault();
    const selectedSurah = SURAH_LIST.find((s) => s.number === Number(editRecordForm.surahNumber)) || SURAH_LIST[77];
    const pFrom = Number(editRecordForm.pageFrom) || 1;
    const pTo = Math.max(pFrom, Number(editRecordForm.pageTo) || pFrom);
    const totalPagesSubmitted = editRecordForm.inputMode === 'page' ? pTo - pFrom + 1 : 0;

    const nextRecords = (db.records || []).map((r) => {
      if (r.id !== editRecordForm.id) return r;
      return {
        ...r,
        date: editRecordForm.date,
        type: editRecordForm.type,
        inputMode: editRecordForm.inputMode,
        juz: editRecordForm.inputMode === 'surah' ? selectedSurah.juz : Number(editRecordForm.juz) || r.juz,
        pageFrom: pFrom,
        pageTo: pTo,
        totalPagesSubmitted,
        surahNumber: selectedSurah.number,
        surahName: selectedSurah.name,
        ayahFrom: Number(editRecordForm.ayahFrom) || 1,
        ayahTo: Math.max(Number(editRecordForm.ayahFrom) || 1, Number(editRecordForm.ayahTo) || 1),
        predikat: editRecordForm.predikat,
        notes: editRecordForm.notes.trim()
      };
    });

    await saveAndSyncDatabase(db.students || [], nextRecords);
    setEditingRecord(null);
  };

  const handleDeleteRecord = async (rec) => {
    if (!window.confirm(`Hapus catatan setoran ${rec.type} tanggal ${rec.date} ini?`)) return;
    const nextRecords = (db.records || []).filter((r) => r.id !== rec.id);
    await saveAndSyncDatabase(db.students || [], nextRecords);
  };

  const studentsMap = useMemo(() => {
    const map = new Map();
    (db.students || []).forEach((s) => map.set(s.id, s));
    return map;
  }, [db.students]);

  const sortedRecords = useMemo(() => {
    return [...(db.records || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [db.records]);

  const stats = useMemo(() => {
    const students = db.students || [];
    const records = db.records || [];
    const today = new Date().toISOString().split('T')[0];
    const todayCount = records.filter((r) => (r.date || '').startsWith(today)).length;
    const avgJuz =
      students.length > 0
        ? (students.reduce((acc, s) => acc + (Number(s.completedJuz) || 0), 0) / students.length).toFixed(1)
        : '0.0';
    const mumtazCount = records.filter((r) => r.predikat === 'Mumtaz').length;
    const mumtazPct = records.length > 0 ? Math.round((mumtazCount / records.length) * 100) : 0;

    return {
      totalSantri: students.length,
      todayCount,
      avgJuz,
      mumtazPct
    };
  }, [db.students, db.records]);

  const filteredStudents = useMemo(() => {
    const q = searchSantri.toLowerCase();
    return (db.students || []).filter(
      (s) =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.halaqah || '').toLowerCase().includes(q) ||
        (s.nis || '').toLowerCase().includes(q)
    );
  }, [db.students, searchSantri]);

  const handleSendWhatsApp = (student) => {
    const studentRecs = sortedRecords.filter((r) => r.studentId === student.id);
    const latest = studentRecs[0];
    const latestText = latest
      ? `${latest.type} (${formatRecordDetail(latest)}) — Predikat: *${latest.predikat}*`
      : 'Belum ada setoran tercatat';

    const msg =
      `Assalamu'alaikum Warahmatullahi Wabarakatuh.\n\n` +
      `*LAPORAN PERKEMBANGAN TAHFIDZ SANTRI*\n` +
      `${db.institution || 'Pesantren Bina Salam Hidayatullah'}\n\n` +
      `Nama Santri : *${student.name}*\n` +
      `Halaqah : ${student.halaqah}\n` +
      `Pengampu : Ustadz ${currentUser?.name || db.musyrif || '-'}\n` +
      `Capaian Hafalan : *${student.completedJuz} / ${student.targetJuz} Juz*\n` +
      `Total Setoran : ${studentRecs.length} kali\n` +
      `Setoran Terakhir : ${latestText}\n\n` +
      `Mohon doa dan dukungan ayah/bunda di rumah. Jazakumullahu khairan.`;

    const cleanPhone = (student.parentPhone || '').replace(/[^0-9]/g, '');
    const waPhone = cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone;
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-2xl">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h1 className="font-bold text-lg">Mutaba'ah Tahfidz Pro</h1>
              <p className="text-xs text-slate-400">Pesantren Bina Salam Hidayatullah</p>
            </div>
          </div>

          <div className="flex gap-2 bg-slate-800 p-1 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setAuthError(''); setAuthSuccess(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                authMode === 'login' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('register'); setAuthError(''); setAuthSuccess(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                authMode === 'register' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              Daftar Baru
            </button>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 text-xs">
              {authError}
            </div>
          )}
          {authSuccess && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs">
              {authSuccess}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {authMode === 'register' && (
              <>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Nama Ustadz / Musyrif</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Ahmad"
                    value={authForm.name}
                    onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Nama Lembaga / Pesantren</label>
                  <input
                    type="text"
                    required
                    value={authForm.institution}
                    onChange={(e) => setAuthForm({ ...authForm, institution: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white outline-none focus:border-amber-400"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs text-slate-300 mb-1">Email</label>
              <input
                type="email"
                required
                placeholder="ustadz@binasalam.sch.id"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Kata Sandi</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Minimal 6 karakter"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition flex items-center justify-center gap-1.5"
            >
              <span>{authMode === 'login' ? 'Masuk ke Mutaba\'ah' : 'Buat Akun & Masuk'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </form>

          {authMode === 'login' && (
            <div className="mt-5 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={handleRecoverFromDrive}
                disabled={isRecoveringAuth}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Cloud className="w-4 h-4 text-amber-400" />
                <span>{isRecoveringAuth ? 'Memulihkan...' : 'Pulihkan Akun dari Google Drive'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h1 className="font-bold text-base text-white">{db.institution || 'Pesantren Bina Salam Hidayatullah'}</h1>
              <p className="text-xs text-slate-400">Mutaba'ah Tahfidz • Musyrif: {currentUser.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleConnectDrive}
              disabled={isSyncing}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                driveConnected
                  ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-amber-500 text-slate-950 hover:bg-amber-400 font-bold'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>{driveConnected ? (syncMessage || 'Drive Terhubung') : 'Hubungkan Google Drive'}</span>
            </button>

            {driveConnected && (
              <button
                onClick={handleManualRefreshDrive}
                disabled={isSyncing}
                title="Segarkan data dari Drive"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              </button>
            )}

            <button
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900 text-rose-200 text-xs font-medium flex items-center gap-1 border border-rose-800/50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 flex gap-2 overflow-x-auto pb-2.5">
          {[
            { id: 'ringkasan', label: 'Ringkasan', icon: BarChart3 },
            { id: 'input', label: 'Input Mutaba\'ah', icon: PlusCircle },
            { id: 'santri', label: 'Data Santri', icon: Users },
            { id: 'rapor', label: 'Rapor & WA Wali', icon: FileText }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition ${
                  activeTab === tab.id
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {activeTab === 'ringkasan' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-[11px] font-semibold text-slate-400 uppercase">Total Santri</p>
                <p className="text-2xl font-bold text-white mt-1.5">{stats.totalSantri}</p>
                <p className="text-[11px] text-slate-500 mt-1">Santri aktif binaan</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-[11px] font-semibold text-slate-400 uppercase">Setoran Hari Ini</p>
                <p className="text-2xl font-bold text-amber-400 mt-1.5">{stats.todayCount}</p>
                <p className="text-[11px] text-slate-500 mt-1">Ziyadah & Muraja'ah</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-[11px] font-semibold text-slate-400 uppercase">Rata-Rata Capaian</p>
                <p className="text-2xl font-bold text-emerald-400 mt-1.5">{stats.avgJuz} <span className="text-sm font-normal">Juz</span></p>
                <p className="text-[11px] text-slate-500 mt-1">Akumulasi seluruh santri</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-[11px] font-semibold text-slate-400 uppercase">Predikat Mumtaz</p>
                <p className="text-2xl font-bold text-sky-400 mt-1.5">{stats.mumtazPct}%</p>
                <p className="text-[11px] text-slate-500 mt-1">Kualitas kelancaran</p>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="font-bold text-base text-white">Riwayat Setoran Mutaba'ah Terbaru</h2>
                  <p className="text-xs text-slate-400">Klik tombol <strong className="text-amber-400">Edit</strong> untuk mengoreksi catatan setoran, atau ikon sampah untuk menghapus.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveTab('santri')}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                  >
                    Data Santri
                  </button>
                  <button
                    onClick={() => setActiveTab('input')}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
                  >
                    + Catat Setoran
                  </button>
                </div>
              </div>

              {sortedRecords.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Belum ada catatan setoran mutaba'ah. Klik <strong className="text-amber-400">+ Catat Setoran</strong> untuk mulai menginput.
                </div>
              ) : (
                <div className="divide-y divide-slate-800">
                  {sortedRecords.map((rec) => {
                    const st = studentsMap.get(rec.studentId);
                    return (
                      <div key={rec.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-white">{st?.name || 'Santri'}</span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                rec.type === 'Ziyadah'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-sky-500/20 text-sky-300'
                              }`}
                            >
                              {rec.type}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-semibold">
                              {rec.predikat}
                            </span>
                            <span className="text-[11px] text-slate-400">• {rec.date}</span>
                          </div>
                          <p className="text-xs text-slate-300 mt-1">{formatRecordDetail(rec)}</p>
                          {rec.notes && <p className="text-[11px] text-slate-400 italic mt-0.5">Catatan: {rec.notes}</p>}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditRecordModal(rec)}
                            title="Edit riwayat setoran ini"
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-amber-500/20 text-amber-300 border border-slate-700 text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(rec)}
                            title="Hapus riwayat setoran ini"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400 border border-slate-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'input' && (
          <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="font-bold text-lg text-white mb-1">Input Setoran Mutaba'ah Harian</h2>
            <p className="text-xs text-slate-400 mb-5">Catat hafalan baru (Ziyadah) maupun pengulangan (Muraja'ah) santri.</p>

            <form onSubmit={handleAddRecord} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Pilih Santri</label>
                  <select
                    required
                    value={recordForm.studentId || db.students?.[0]?.id || ''}
                    onChange={(e) => setRecordForm({ ...recordForm, studentId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  >
                    {(db.students || []).length === 0 && <option value="">-- Belum ada santri --</option>}
                    {(db.students || []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.halaqah})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Tanggal Setoran</label>
                  <input
                    type="date"
                    required
                    value={recordForm.date}
                    onChange={(e) => setRecordForm({ ...recordForm, date: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Jenis Setoran</label>
                  <select
                    value={recordForm.type}
                    onChange={(e) => setRecordForm({ ...recordForm, type: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  >
                    <option value="Ziyadah">Ziyadah (Hafalan Baru)</option>
                    <option value="Muraja'ah">Muraja'ah (Mengulang)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Satuan Pencatatan</label>
                  <select
                    value={recordForm.inputMode}
                    onChange={(e) => setRecordForm({ ...recordForm, inputMode: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  >
                    <option value="page">Per Halaman (Mushaf)</option>
                    <option value="surah">Per Surah & Ayat</option>
                  </select>
                </div>
              </div>

              {recordForm.inputMode === 'page' ? (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Juz</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={recordForm.juz}
                      onChange={(e) => setRecordForm({ ...recordForm, juz: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Dari Halaman</label>
                    <input
                      type="number"
                      min={1}
                      max={604}
                      value={recordForm.pageFrom}
                      onChange={(e) => setRecordForm({ ...recordForm, pageFrom: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Sampai Halaman</label>
                    <input
                      type="number"
                      min={1}
                      max={604}
                      value={recordForm.pageTo}
                      onChange={(e) => setRecordForm({ ...recordForm, pageTo: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Pilih Surah</label>
                    <select
                      value={recordForm.surahNumber}
                      onChange={(e) => setRecordForm({ ...recordForm, surahNumber: Number(e.target.value) })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    >
                      {SURAH_LIST.map((s) => (
                        <option key={s.number} value={s.number}>
                          {s.number}. {s.name} (Juz {s.juz})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Dari Ayat</label>
                    <input
                      type="number"
                      min={1}
                      value={recordForm.ayahFrom}
                      onChange={(e) => setRecordForm({ ...recordForm, ayahFrom: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Sampai Ayat</label>
                    <input
                      type="number"
                      min={1}
                      value={recordForm.ayahTo}
                      onChange={(e) => setRecordForm({ ...recordForm, ayahTo: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Predikat Kelancaran & Tajwid</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PREDIKAT_OPTIONS.map((p) => (
                    <button
                      type="button"
                      key={p}
                      onClick={() => setRecordForm({ ...recordForm, predikat: p })}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                        recordForm.predikat === p
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Catatan Tajwid / Makhraj (Opsional)</label>
                <input
                  type="text"
                  placeholder="Contoh: Mad thabi'i sudah rapi, perhatikan ghunnah"
                  value={recordForm.notes}
                  onChange={(e) => setRecordForm({ ...recordForm, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                />
              </div>

              <button
                type="submit"
                disabled={isSyncing}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition"
              >
                Simpan Setoran Mutaba'ah
              </button>
            </form>
          </div>
        )}

        {activeTab === 'santri' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama santri atau halaqah..."
                  value={searchSantri}
                  onChange={(e) => setSearchSantri(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white outline-none"
                />
              </div>

              <button
                onClick={() => setShowAddStudentModal(true)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" />
                <span>Tambah Santri Baru</span>
              </button>
            </div>

            {filteredStudents.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-400">
                Belum ada data santri. Klik <strong className="text-amber-400">Tambah Santri Baru</strong> untuk menambahkan.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredStudents.map((student) => {
                  const sRecords = sortedRecords.filter((r) => r.studentId === student.id);
                  const ziyadahList = sRecords.filter((r) => r.type === 'Ziyadah');
                  const murajaahList = sRecords.filter((r) => r.type !== 'Ziyadah');
                  const isExpanded = expandedStudentId === student.id;

                  return (
                    <div key={student.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-sm text-white">{student.name}</h3>
                            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 text-[11px]">
                              {student.halaqah}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            Capaian: <strong className="text-emerald-400">{student.completedJuz} / {student.targetJuz} Juz</strong> ({student.completedPages} Hal.) • Total Setor: <strong>{sRecords.length}x</strong>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => {
                              setRecordForm((prev) => ({ ...prev, studentId: student.id }));
                              setActiveTab('input');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold"
                          >
                            + Setoran
                          </button>
                          <button
                            onClick={() => setExpandedStudentId(isExpanded ? null : student.id)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
                          >
                            {isExpanded ? 'Tutup Riwayat' : `Riwayat (${sRecords.length})`}
                          </button>
                          <button
                            onClick={() => handleSendWhatsApp(student)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WA Wali</span>
                          </button>
                          <button
                            onClick={() => handleDeleteStudent(student)}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-950/60 text-rose-300 border border-rose-800/40 text-xs"
                          >
                            Hapus Santri
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
                            <h4 className="text-xs font-bold text-emerald-400 mb-2">
                              Riwayat Ziyadah ({ziyadahList.length})
                            </h4>
                            {ziyadahList.length === 0 ? (
                              <p className="text-[11px] text-slate-500">Belum ada setoran Ziyadah.</p>
                            ) : (
                              <div className="space-y-2">
                                {ziyadahList.map((r) => (
                                  <div key={r.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                                    <div>
                                      <p className="font-semibold text-slate-200">
                                        {r.date} • <span className="text-amber-300">{r.predikat}</span>
                                      </p>
                                      <p className="text-[11px] text-slate-400">{formatRecordDetail(r)}</p>
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <button
                                        onClick={() => openEditRecordModal(r)}
                                        title="Edit setoran"
                                        className="p-1.5 rounded bg-slate-800 hover:bg-amber-500/20 text-amber-300"
                                      >
                                        <Pencil className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteRecord(r)}
                                        title="Hapus setoran"
                                        className="p-1.5 rounded bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
                            <h4 className="text-xs font-bold text-sky-400 mb-2">
                              Riwayat Muraja'ah ({murajaahList.length})
                            </h4>
                            {murajaahList.length === 0 ? (
                              <p className="text-[11px] text-slate-500">Belum ada setoran Muraja'ah.</p>
                            ) : (
                              <div className="space-y-2">
                                {murajaahList.map((r) => (
                                  <div key={r.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                                    <div>
                                      <p className="font-semibold text-slate-200">
                                        {r.date} • <span className="text-amber-300">{r.predikat}</span>
                                      </p>
                                      <p className="text-[11px] text-slate-400">{formatRecordDetail(r)}</p>
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <button
                                        onClick={() => openEditRecordModal(r)}
                                        title="Edit setoran"
                                        className="p-1.5 rounded bg-slate-800 hover:bg-amber-500/20 text-amber-300"
                                      >
                                        <Pencil className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteRecord(r)}
                                        title="Hapus setoran"
                                        className="p-1.5 rounded bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'rapor' && (
          <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="font-bold text-base text-white">Kirim Rapor Mutaba'ah ke WhatsApp Wali Santri</h2>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Pilih Santri</label>
              <select
                value={selectedRaporStudentId || db.students?.[0]?.id || ''}
                onChange={(e) => setSelectedRaporStudentId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
              >
                {(db.students || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.halaqah}
                  </option>
                ))}
              </select>
            </div>

            {(() => {
              const target =
                (db.students || []).find((s) => s.id === (selectedRaporStudentId || db.students?.[0]?.id)) || null;
              if (!target) return <p className="text-xs text-slate-400">Belum ada data santri.</p>;
              const recs = sortedRecords.filter((r) => r.studentId === target.id);

              return (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-white">{target.name}</h3>
                      <p className="text-xs text-slate-400">{target.halaqah}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                      {target.completedJuz} / {target.targetJuz} Juz
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">Total Riwayat Setoran: {recs.length} kali</p>
                  <button
                    onClick={() => handleSendWhatsApp(target)}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Kirim Rapor ke WhatsApp Wali</span>
                  </button>
                </div>
              );
            })()}
          </div>
        )}
      </main>

      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-white">Tambah Santri Baru</h3>
              <button onClick={() => setShowAddStudentModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddStudent} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Nama Lengkap Santri</label>
                <input
                  type="text"
                  required
                  value={studentForm.name}
                  onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">NIS (Opsional)</label>
                  <input
                    type="text"
                    value={studentForm.nis}
                    onChange={(e) => setStudentForm({ ...studentForm, nis: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Kelompok Halaqah</label>
                  <input
                    type="text"
                    required
                    value={studentForm.halaqah}
                    onChange={(e) => setStudentForm({ ...studentForm, halaqah: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Hafalan Awal (Juz)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={30}
                    value={studentForm.initialJuz}
                    onChange={(e) => setStudentForm({ ...studentForm, initialJuz: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Target Hafalan (Juz)</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={studentForm.targetJuz}
                    onChange={(e) => setStudentForm({ ...studentForm, targetJuz: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">No. WhatsApp Wali Santri</label>
                <input
                  type="text"
                  placeholder="0812xxxxxxxx"
                  value={studentForm.parentPhone}
                  onChange={(e) => setStudentForm({ ...studentForm, parentPhone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
              >
                Simpan Data Santri
              </button>
            </form>
          </div>
        </div>
      )}

      {editingRecord && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 my-8 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-base text-white">Edit Riwayat Setoran Santri</h3>
                <p className="text-xs text-slate-400">
                  Santri: {studentsMap.get(editRecordForm.studentId)?.name || 'Santri'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedRecord} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={editRecordForm.date}
                    onChange={(e) => setEditRecordForm({ ...editRecordForm, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Jenis Setoran</label>
                  <select
                    value={editRecordForm.type}
                    onChange={(e) => setEditRecordForm({ ...editRecordForm, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  >
                    <option value="Ziyadah">Ziyadah</option>
                    <option value="Muraja'ah">Muraja'ah</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Satuan</label>
                  <select
                    value={editRecordForm.inputMode}
                    onChange={(e) => setEditRecordForm({ ...editRecordForm, inputMode: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  >
                    <option value="page">Per Halaman</option>
                    <option value="surah">Surah & Ayat</option>
                  </select>
                </div>
              </div>

              {editRecordForm.inputMode === 'page' ? (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Juz</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={editRecordForm.juz}
                      onChange={(e) => setEditRecordForm({ ...editRecordForm, juz: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Dari Halaman</label>
                    <input
                      type="number"
                      min={1}
                      max={604}
                      value={editRecordForm.pageFrom}
                      onChange={(e) => setEditRecordForm({ ...editRecordForm, pageFrom: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Sampai Halaman</label>
                    <input
                      type="number"
                      min={1}
                      max={604}
                      value={editRecordForm.pageTo}
                      onChange={(e) => setEditRecordForm({ ...editRecordForm, pageTo: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Surah</label>
                    <select
                      value={editRecordForm.surahNumber}
                      onChange={(e) => setEditRecordForm({ ...editRecordForm, surahNumber: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    >
                      {SURAH_LIST.map((s) => (
                        <option key={s.number} value={s.number}>
                          {s.number}. {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Dari Ayat</label>
                    <input
                      type="number"
                      min={1}
                      value={editRecordForm.ayahFrom}
                      onChange={(e) => setEditRecordForm({ ...editRecordForm, ayahFrom: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Sampai Ayat</label>
                    <input
                      type="number"
                      min={1}
                      value={editRecordForm.ayahTo}
                      onChange={(e) => setEditRecordForm({ ...editRecordForm, ayahTo: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs text-slate-300 mb-1">Predikat</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PREDIKAT_OPTIONS.map((p) => (
                    <button
                      type="button"
                      key={p}
                      onClick={() => setEditRecordForm({ ...editRecordForm, predikat: p })}
                      className={`py-2 px-2 rounded-xl text-xs font-semibold border transition ${
                        editRecordForm.predikat === p
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Catatan Tajwid / Makhraj</label>
                <input
                  type="text"
                  value={editRecordForm.notes}
                  onChange={(e) => setEditRecordForm({ ...editRecordForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRecord(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSyncing}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
