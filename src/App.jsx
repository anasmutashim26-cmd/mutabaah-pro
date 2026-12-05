import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen, Users, Cloud, CloudOff, RefreshCw,
  LogOut, Plus, Search, Award, Send, Trash2,
  UserPlus, Sparkles, ShieldCheck, Lock, Mail, User, Building2,
  ChevronRight, TrendingUp, Eye, EyeOff, Download, FileText, BookMarked
} from 'lucide-react';
import { QURAN_SURAHS } from './data/quranData';
import {
  initGoogleAuth,
  fetchUserProfile,
  findDatabaseFile,
  loadDatabaseFromDrive,
  createDatabaseInDrive,
  saveDatabaseToDrive
} from './services/googleDrive';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const PESANTREN_NAME = 'Pesantren Bina Salam Hidayatullah';

const PREDIKAT_OPTIONS = [
  { label: 'Mumtaz (Sangat Lancar)', value: 'Mumtaz', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { label: 'Jayyid Jiddan (Lancar)', value: 'Jayyid Jiddan', badge: 'bg-sky-100 text-sky-800 border-sky-200' },
  { label: 'Jayyid (Cukup Lancar)', value: 'Jayyid', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  { label: 'Maqbul (Perlu Muraja\'ah)', value: 'Maqbul', badge: 'bg-rose-100 text-rose-800 border-rose-200' },
];

// Gabungkan daftar akun lokal & cloud tanpa duplikat berdasarkan email
function mergeUsersLists(localUsers = [], cloudUsers = []) {
  const map = new Map();
  [...cloudUsers, ...localUsers].forEach((u) => {
    if (u && u.email) {
      const cleanEmail = u.email.toLowerCase().trim();
      map.set(cleanEmail, {
        ...u,
        email: cleanEmail,
        institution: u.institution || PESANTREN_NAME
      });
    }
  });
  return Array.from(map.values());
}

export default function App() {
  // --- STATE AUTENTIKASI LOKAL & CLOUD (REGISTER / LOGIN) ---
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [isRecoveringAuth, setIsRecoveringAuth] = useState(false);
  const [authForm, setAuthForm] = useState({
    name: '',
    institution: PESANTREN_NAME,
    email: '',
    password: ''
  });

  // --- STATE GOOGLE DRIVE SYNC ---
  const [driveToken, setDriveToken] = useState(null);
  const [driveUser, setDriveUser] = useState(null);
  const [driveFileId, setDriveFileId] = useState(null);
  const [syncStatus, setSyncStatus] = useState('disconnected'); // 'disconnected' | 'syncing' | 'synced' | 'error'
  const [lastSynced, setLastSynced] = useState(null);
  const [tokenClient, setTokenClient] = useState(null);

  // --- STATE DATA MUTABA'AH ---
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'setoran' | 'santri' | 'laporan'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHalaqah, setSelectedHalaqah] = useState('Semua');

  // --- STATE MODAL TAMBAH SANTRI ---
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newStudent, setNewStudent] = useState({
    name: '',
    nis: '',
    halaqah: 'Halaqah Abu Bakar',
    targetJuz: 30,
    completedJuz: 0,
    completedPages: 0,
    waliName: '',
    waliPhone: ''
  });

  // --- STATE FORM SETORAN MUTABA'AH (MODE FLEKSIBEL: HALAMAN / SURAH) ---
  const [setoranForm, setSetoranForm] = useState({
    studentId: '',
    date: new Date().toISOString().split('T')[0],
    type: 'Ziyadah', // 'Ziyadah' | 'Muraja\'ah'
    inputMode: 'page', // 'page' (Halaman Mushaf) | 'surah' (Surah & Ayat)
    pageFrom: 582,
    pageTo: 583,
    juz: 30,
    surahNumber: 78,
    ayahFrom: 1,
    ayahTo: 10,
    predikat: 'Mumtaz',
    notes: ''
  });

  // Cek sesi login saat pertama kali dibuka
  useEffect(() => {
    try {
      const savedSession = localStorage.getItem('mutabaah_active_session');
      if (savedSession) {
        const parsedUser = JSON.parse(savedSession);
        const updatedUser = {
          ...parsedUser,
          email: (parsedUser.email || '').toLowerCase().trim(),
          institution: parsedUser.institution || PESANTREN_NAME
        };
        setCurrentUser(updatedUser);
        loadLocalUserData(updatedUser.email);
      }
    } catch (e) {
      console.error('Gagal membaca sesi lokal:', e);
    }
  }, []);

  // Inisialisasi Google Identity Services
  useEffect(() => {
    const initGsi = () => {
      if (window.google && GOOGLE_CLIENT_ID) {
        const client = initGoogleAuth(GOOGLE_CLIENT_ID, async (tokenResponse) => {
          if (tokenResponse && tokenResponse.access_token) {
            await handleDriveConnected(tokenResponse.access_token);
          }
        });
        setTokenClient(client);
      }
    };
    const timer = setTimeout(initGsi, 800);
    return () => clearTimeout(timer);
  }, [currentUser, students, records]);

  const getStorageKey = (email) => `mutabaah_data_${(email || '').toLowerCase().trim()}`;

  const getLocalUsers = () => {
    try {
      return JSON.parse(localStorage.getItem('mutabaah_registered_users') || '[]');
    } catch {
      return [];
    }
  };

  const saveLocalUsers = (users) => {
    localStorage.setItem('mutabaah_registered_users', JSON.stringify(users));
  };

  const loadLocalUserData = (email) => {
    try {
      const raw = localStorage.getItem(getStorageKey(email));
      if (raw) {
        const parsed = JSON.parse(raw);
        setStudents(parsed.students || []);
        setRecords(parsed.records || []);
      } else {
        setStudents([]);
        setRecords([]);
      }
    } catch {
      setStudents([]);
      setRecords([]);
    }
  };

  const persistData = async (updatedStudents, updatedRecords) => {
    if (!currentUser) return;
    const institutionLabel = currentUser.institution || PESANTREN_NAME;
    const localUsers = getLocalUsers();

    const payload = {
      institution: institutionLabel,
      musyrif: currentUser.name,
      email: currentUser.email,
      updatedAt: new Date().toISOString(),
      users: localUsers,
      students: updatedStudents,
      records: updatedRecords
    };

    localStorage.setItem(getStorageKey(currentUser.email), JSON.stringify(payload));

    if (driveToken && driveFileId) {
      try {
        setSyncStatus('syncing');
        const latestCloud = await loadDatabaseFromDrive(driveToken, driveFileId);
        const mergedUsers = mergeUsersLists(localUsers, latestCloud?.users || []);
        saveLocalUsers(mergedUsers);

        const finalPayload = {
          ...(latestCloud || {}),
          ...payload,
          users: mergedUsers
        };

        await saveDatabaseToDrive(driveToken, driveFileId, finalPayload);
        setSyncStatus('synced');
        setLastSynced(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
      } catch (err) {
        console.error(err);
        setSyncStatus('error');
      }
    }
  };

  // --- HANDLER PULIHKAN AKUN DARI GOOGLE DRIVE ---
  const handleRecoverUsersFromDrive = () => {
    setAuthError('');
    setAuthSuccess('');
    if (!GOOGLE_CLIENT_ID) {
      setAuthError('VITE_GOOGLE_CLIENT_ID belum diatur di Vercel.');
      return;
    }
    if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      setAuthError('Layanan Google sedang dimuat, tunggu 2 detik lalu klik lagi.');
      return;
    }

    setIsRecoveringAuth(true);
    const recoverClient = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile',
      callback: async (tokenResponse) => {
        try {
          if (!tokenResponse || !tokenResponse.access_token) {
            setIsRecoveringAuth(false);
            return;
          }
          const existingFile = await findDatabaseFile(tokenResponse.access_token);
          if (!existingFile) {
            setAuthError('Database mutabaah belum ditemukan di Google Drive akun tersebut. Silakan klik "Daftar Baru".');
            setIsRecoveringAuth(false);
            return;
          }

          const cloudData = await loadDatabaseFromDrive(tokenResponse.access_token, existingFile.id);
          const cloudUsers = cloudData?.users || [];

          if (cloudUsers.length === 0 && cloudData?.email) {
            setAuthError(
              `Ditemukan database milik ${cloudData.email}, namun password belum dicadangkan ke Drive. Silakan daftar ulang di tab "Daftar Baru" dengan email tersebut—data santri akan otomatis ditarik saat Drive dihubungkan.`
            );
            setIsRecoveringAuth(false);
            return;
          }

          const merged = mergeUsersLists(getLocalUsers(), cloudUsers);
          saveLocalUsers(merged);

          merged.forEach((u) => {
            localStorage.setItem(
              getStorageKey(u.email),
              JSON.stringify({
                institution: cloudData.institution || PESANTREN_NAME,
                musyrif: u.name,
                email: u.email,
                students: cloudData.students || [],
                records: cloudData.records || []
              })
            );
          });

          setAuthSuccess(`Berhasil memulihkan ${merged.length} akun dari Google Drive! Silakan masukkan email & kata sandi Anda untuk masuk.`);
          if (merged.length === 1) {
            setAuthForm((prev) => ({ ...prev, email: merged[0].email }));
          }
        } catch (err) {
          console.error(err);
          setAuthError('Gagal membaca akun dari Google Drive. Pastikan izin akses dicentang.');
        } finally {
          setIsRecoveringAuth(false);
        }
      }
    });

    recoverClient.requestAccessToken({ prompt: 'select_account' });
  };

  // --- HANDLER REGISTER & LOGIN ---
  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    const usersList = getLocalUsers();
    const cleanEmail = authForm.email.toLowerCase().trim();
    const cleanPassword = authForm.password.trim();

    if (authMode === 'register') {
      if (!authForm.name.trim() || !cleanEmail || !cleanPassword) {
        setAuthError('Harap lengkapi seluruh kolom pendaftaran.');
        return;
      }
      if (cleanPassword.length < 6) {
        setAuthError('Kata sandi minimal 6 karakter.');
        return;
      }
      if (usersList.some((u) => u.email.toLowerCase().trim() === cleanEmail)) {
        setAuthError('Email ini sudah terdaftar di perangkat ini. Silakan klik tab "Masuk Akun".');
        return;
      }

      const newUser = {
        id: Date.now().toString(),
        name: authForm.name.trim(),
        institution: authForm.institution.trim() || PESANTREN_NAME,
        email: cleanEmail,
        password: cleanPassword
      };

      const updatedUsers = [...usersList, newUser];
      saveLocalUsers(updatedUsers);
      localStorage.setItem('mutabaah_active_session', JSON.stringify(newUser));
      setCurrentUser(newUser);
      setStudents([]);
      setRecords([]);
    } else {
      if (!cleanEmail || !cleanPassword) {
        setAuthError('Masukkan alamat email dan kata sandi.');
        return;
      }

      const userByEmail = usersList.find((u) => u.email.toLowerCase().trim() === cleanEmail);
      if (!userByEmail) {
        setAuthError(
          'Email belum terdaftar di browser/profil Chrome ini. Klik "Pulihkan Akun dari Google Drive" di bawah jika sudah pernah daftar di perangkat lain, atau klik "Daftar Baru".'
        );
        return;
      }

      if ((userByEmail.password || '').trim() !== cleanPassword) {
        setAuthError('Kata sandi salah. Periksa kembali huruf besar/kecil kata sandi Anda.');
        return;
      }

      const userWithInstitution = {
        ...userByEmail,
        email: cleanEmail,
        institution: userByEmail.institution || PESANTREN_NAME
      };
      localStorage.setItem('mutabaah_active_session', JSON.stringify(userWithInstitution));
      setCurrentUser(userWithInstitution);
      loadLocalUserData(userWithInstitution.email);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('mutabaah_active_session');
    setCurrentUser(null);
    setDriveToken(null);
    setDriveUser(null);
    setDriveFileId(null);
    setSyncStatus('disconnected');
    setAuthError('');
    setAuthSuccess('');
    setAuthForm({ name: '', institution: PESANTREN_NAME, email: '', password: '' });
  };

  // --- HANDLER GOOGLE DRIVE ---
  const triggerConnectDrive = () => {
    if (!GOOGLE_CLIENT_ID) {
      alert('VITE_GOOGLE_CLIENT_ID belum diatur di file .env.local atau Vercel Environment Variables.');
      return;
    }
    if (tokenClient) {
      tokenClient.requestAccessToken({ prompt: 'consent select_account' });
    } else {
      alert('Layanan Google Identity sedang dimuat, coba klik sekali lagi.');
    }
  };

  const handleDriveConnected = async (accessToken) => {
    try {
      setSyncStatus('syncing');
      setDriveToken(accessToken);

      const profile = await fetchUserProfile(accessToken);
      setDriveUser(profile);

      const institutionLabel = currentUser.institution || PESANTREN_NAME;
      const localUsers = getLocalUsers();
      const existingFile = await findDatabaseFile(accessToken);

      if (existingFile) {
        setDriveFileId(existingFile.id);
        const cloudData = await loadDatabaseFromDrive(accessToken, existingFile.id);
        const mergedUsers = mergeUsersLists(localUsers, cloudData?.users || []);
        saveLocalUsers(mergedUsers);

        if (students.length === 0 && records.length === 0 && (cloudData.students?.length > 0 || cloudData.records?.length > 0)) {
          setStudents(cloudData.students || []);
          setRecords(cloudData.records || []);
          localStorage.setItem(
            getStorageKey(currentUser.email),
            JSON.stringify({ ...cloudData, users: mergedUsers })
          );
          await saveDatabaseToDrive(accessToken, existingFile.id, {
            ...cloudData,
            users: mergedUsers
          });
        } else {
          await saveDatabaseToDrive(accessToken, existingFile.id, {
            ...(cloudData || {}),
            institution: institutionLabel,
            musyrif: currentUser.name,
            email: currentUser.email,
            updatedAt: new Date().toISOString(),
            users: mergedUsers,
            students,
            records
          });
        }
      } else {
        const created = await createDatabaseInDrive(accessToken, {
          institution: institutionLabel,
          musyrif: currentUser.name,
          email: currentUser.email,
          updatedAt: new Date().toISOString(),
          users: localUsers,
          students,
          records
        });
        setDriveFileId(created.id);
      }

      setSyncStatus('synced');
      setLastSynced(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
    } catch (err) {
      console.error(err);
      setSyncStatus('error');
    }
  };

  // --- HANDLER SANTRI & SETORAN ---
  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!newStudent.name.trim()) return;

    const initialJuz = Number(newStudent.completedJuz) || 0;
    const studentObj = {
      id: 'st_' + Date.now(),
      ...newStudent,
      targetJuz: Number(newStudent.targetJuz) || 30,
      completedJuz: initialJuz,
      completedPages: initialJuz * 20, // 1 Juz standar mushaf = 20 halaman
      createdAt: new Date().toISOString()
    };

    const updated = [studentObj, ...students];
    setStudents(updated);
    setShowAddStudent(false);
    setNewStudent({
      name: '',
      nis: '',
      halaqah: 'Halaqah Abu Bakar',
      targetJuz: 30,
      completedJuz: 0,
      completedPages: 0,
      waliName: '',
      waliPhone: ''
    });
    await persistData(updated, records);
  };

  // Hapus seluruh profil santri (beserta riwayatnya)
  const handleDeleteStudent = async (id, studentName) => {
    if (
      !window.confirm(
        `PERINGATAN: Ini akan menghapus PROFIL SANTRI "${studentName}" beserta SELURUH riwayatnya.\n\nJika hanya ingin menghapus 1 catatan setoran/muraja'ah, klik "Batal" lalu klik ikon sampah kecil di samping tanggal riwayat.\n\nYakin ingin menghapus santri ini?`
      )
    ) {
      return;
    }
    const updatedStudents = students.filter((s) => s.id !== id);
    const updatedRecords = records.filter((r) => r.studentId !== id);
    setStudents(updatedStudents);
    setRecords(updatedRecords);
    await persistData(updatedStudents, updatedRecords);
  };

  // Hapus HANYA 1 item riwayat setoran / muraja'ah (data profil santri tetap aman)
  const handleDeleteRecord = async (recordId) => {
    const targetRec = records.find((r) => r.id === recordId);
    if (!targetRec) return;

    const st = students.find((s) => s.id === targetRec.studentId);
    const detailTeks = formatRecordDetail(targetRec);

    if (
      !window.confirm(
        `Hapus catatan ${targetRec.type} (${detailTeks}) tanggal ${targetRec.date}${st ? ` milik ${st.name}` : ''}?\n\nData profil santri tidak akan terhapus.`
      )
    ) {
      return;
    }

    const updatedRecords = records.filter((r) => r.id !== recordId);

    // Jika yang dihapus adalah Ziyadah berbasis halaman, kurangi kembali akumulasi halaman & juz santri
    let updatedStudents = students;
    if (targetRec.type === 'Ziyadah' && targetRec.inputMode === 'page') {
      const removedPages =
        targetRec.totalPagesSubmitted ||
        Math.max(0, (Number(targetRec.pageTo) || 0) - (Number(targetRec.pageFrom) || 0) + 1);

      if (removedPages > 0) {
        updatedStudents = students.map((s) => {
          if (s.id !== targetRec.studentId) return s;
          const currentPages = s.completedPages ?? (s.completedJuz || 0) * 20;
          const newPages = Math.max(0, currentPages - removedPages);
          const newJuz = Number((newPages / 20).toFixed(1));
          return {
            ...s,
            completedPages: newPages,
            completedJuz: Math.min(s.targetJuz || 30, newJuz)
          };
        });
        setStudents(updatedStudents);
      }
    }

    setRecords(updatedRecords);
    await persistData(updatedStudents, updatedRecords);
  };

  const handleAddSetoran = async (e) => {
    e.preventDefault();
    if (!setoranForm.studentId) {
      alert('Pilih santri terlebih dahulu.');
      return;
    }

    const surahObj = QURAN_SURAHS.find((s) => s.number === Number(setoranForm.surahNumber));
    const pageFrom = Number(setoranForm.pageFrom) || 1;
    const pageTo = Math.max(pageFrom, Number(setoranForm.pageTo) || pageFrom);
    const totalPagesSubmitted = setoranForm.inputMode === 'page' ? (pageTo - pageFrom + 1) : 0;

    // Hitung perkiraan Juz dari nomor halaman (Mushaf Madinah: 20 halaman/juz)
    const derivedJuz = setoranForm.inputMode === 'page'
      ? Math.min(30, Math.max(1, Math.ceil(pageTo / 20)))
      : Number(setoranForm.juz);

    const newRec = {
      id: 'rec_' + Date.now(),
      ...setoranForm,
      pageFrom,
      pageTo,
      totalPagesSubmitted,
      juz: derivedJuz,
      surahNumber: Number(setoranForm.surahNumber),
      surahName: surahObj ? surahObj.name : '',
      surahArabic: surahObj ? surahObj.arabic : '',
      ayahFrom: Number(setoranForm.ayahFrom),
      ayahTo: Number(setoranForm.ayahTo),
      createdAt: new Date().toISOString()
    };

    // Jika Ziyadah berbasis halaman, otomatis update akumulasi halaman & juz santri
    let updatedStudents = students;
    if (setoranForm.type === 'Ziyadah' && setoranForm.inputMode === 'page') {
      updatedStudents = students.map((st) => {
        if (st.id !== setoranForm.studentId) return st;
        const newPages = (st.completedPages || (st.completedJuz || 0) * 20) + totalPagesSubmitted;
        const newJuz = Number((newPages / 20).toFixed(1));
        return {
          ...st,
          completedPages: newPages,
          completedJuz: Math.min(st.targetJuz || 30, newJuz)
        };
      });
      setStudents(updatedStudents);
    }

    const updatedRecords = [newRec, ...records];
    setRecords(updatedRecords);
    setSetoranForm((prev) => ({
      ...prev,
      pageFrom: prev.inputMode === 'page' ? Math.min(604, pageTo + 1) : prev.pageFrom,
      pageTo: prev.inputMode === 'page' ? Math.min(604, pageTo + 1) : prev.pageTo,
      notes: ''
    }));
    await persistData(updatedStudents, updatedRecords);
    setActiveTab('santri');
  };

  const formatRecordDetail = (rec) => {
    if (rec.inputMode === 'page') {
      const count = rec.totalPagesSubmitted || (rec.pageTo - rec.pageFrom + 1);
      return `Juz ${rec.juz} • Hal. ${rec.pageFrom}${rec.pageTo > rec.pageFrom ? `–${rec.pageTo}` : ''} (${count} Hal.)`;
    }
    return `Juz ${rec.juz} • QS. ${rec.surahName} (${rec.ayahFrom}–${rec.ayahTo})`;
  };

  const handleSendWhatsApp = (student) => {
    const studentRecs = records.filter((r) => r.studentId === student.id).slice(0, 5);
    const phone = (student.waliPhone || '').replace(/[^0-9]/g, '');
    const formattedPhone = phone.startsWith('0') ? '62' + phone.slice(1) : phone;
    const institutionLabel = currentUser.institution || PESANTREN_NAME;

    let teksSetoran = studentRecs.length > 0
      ? studentRecs
          .map(
            (r, idx) =>
              `${idx + 1}. [${r.date}] *${r.type}*: ${formatRecordDetail(r)} — _${r.predikat}_`
          )
          .join('\n')
      : '_Belum ada catatan setoran terbaru._';

    const message = `*LAPORAN MUTABA'AH HAFALAN SANTRI*
*${institutionLabel.toUpperCase()}*

Assalamu'alaikum Warahmatullahi Wabarakatuh,
Bapak/Ibu *${student.waliName || 'Wali Santri'}*, berikut laporan perkembangan tahfidz ananda:

- *Nama Santri:* ${student.name}
- *Halaqah:* ${student.halaqah}
- *Capaian Juz:* ${student.completedJuz} / ${student.targetJuz} Juz

*Riwayat Setoran Terakhir:*
${teksSetoran}

Semoga Allah Subhanahu wa Ta'ala senantiasa memudahkan ananda dalam menjaga dan mengamalkan Al-Qur'an. Aamiin.
_Musyrif: ${currentUser.name}_`;

    const waUrl = formattedPhone
      ? `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank');
  };

  // --- STATISTIK RINGKAS ---
  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todayCount = records.filter((r) => r.date === today).length;
    const avgJuz =
      students.length > 0
        ? (students.reduce((acc, s) => acc + Number(s.completedJuz || 0), 0) / students.length).toFixed(1)
        : '0.0';
    const mumtazCount = records.filter((r) => r.predikat === 'Mumtaz').length;
    return {
      totalStudents: students.length,
      todayCount,
      avgJuz,
      mumtazRate: records.length > 0 ? Math.round((mumtazCount / records.length) * 100) : 0
    };
  }, [students, records]);

  const selectedSurahObj = QURAN_SURAHS.find((s) => s.number === Number(setoranForm.surahNumber)) || QURAN_SURAHS[0];

  // =========================================================================
  // TAMPILAN 1: HALAMAN REGISTER & LOGIN (SEBELUM MASUK APLIKASI)
  // =========================================================================
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 flex items-center justify-center p-4 font-['Plus_Jakarta_Sans']">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl shadow-2xl overflow-hidden border border-emerald-800/20">
          
          {/* Panel Kiri: Branding */}
          <div className="lg:col-span-5 bg-gradient-to-b from-emerald-900 to-emerald-950 text-white p-8 lg:p-10 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -right-16 -top-16 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl" />
            <div className="absolute -left-16 -bottom-16 w-64 h-64 bg-emerald-400/10 rounded-full blur-3xl" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-emerald-800/80 border border-emerald-700/60 text-amber-300 text-xs font-semibold tracking-wide mb-5">
                <Sparkles className="w-3.5 h-3.5" />
                SISTEM TAHFIDZ DIGITAL
              </div>
              <p className="text-amber-300 font-bold text-sm uppercase tracking-wider mb-1">
                {PESANTREN_NAME}
              </p>
              <h1 className="text-3xl font-bold tracking-tight leading-snug mb-3">
                Mutaba'ah Hafalan <span className="text-amber-400">Pro</span>
              </h1>
              <p className="text-emerald-100/80 text-sm leading-relaxed">
                Platform pencatatan ziyadah & muraja'ah berbasis halaman mushaf maupun surah/ayat, dilengkapi evaluasi tajwid dan pencadangan Google Drive.
              </p>
            </div>

            <div className="relative z-10 my-8 space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="p-2 rounded-xl bg-emerald-800/80 text-amber-400 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Privasi Data 100% Milik Lembaga</h3>
                  <p className="text-xs text-emerald-200/75 mt-0.5">
                    Database tersimpan langsung di Google Drive akun Anda sendiri.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="p-2 rounded-xl bg-emerald-800/80 text-amber-400 shrink-0">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Rapor WhatsApp Sekali Klik</h3>
                  <p className="text-xs text-emerald-200/75 mt-0.5">
                    Kirim rekap perkembangan hafalan santri ke orang tua secara rapi dan instan.
                  </p>
                </div>
              </div>
            </div>

            <div className="relative z-10 pt-6 border-t border-emerald-800/60 flex items-center justify-between text-xs text-emerald-300/70">
              <span>{PESANTREN_NAME}</span>
              <span className="font-['Amiri'] text-base text-amber-300/90">خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ</span>
            </div>
          </div>

          {/* Panel Kanan: Form Registrasi & Login */}
          <div className="lg:col-span-7 p-8 lg:p-12 flex flex-col justify-center bg-white">
            <div className="max-w-md w-full mx-auto">
              <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl mb-8">
                <button
                  type="button"
                  onClick={() => { setAuthMode('login'); setAuthError(''); setAuthSuccess(''); }}
                  className={`py-2.5 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-white text-emerald-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Masuk Akun
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('register'); setAuthError(''); setAuthSuccess(''); }}
                  className={`py-2.5 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-white text-emerald-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Daftar Baru
                </button>
              </div>

              <div className="mb-6">
                <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1">
                  {PESANTREN_NAME}
                </p>
                <h2 className="text-2xl font-bold text-slate-900">
                  {authMode === 'login' ? 'Ahlan wa Sahlan Kembali' : 'Buat Akun Musyrif / Pengampu'}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {authMode === 'login'
                    ? 'Masuk untuk mengelola halaqah dan setoran hafalan santri.'
                    : 'Daftarkan akun pengampu untuk mulai mencatat mutaba\'ah santri.'}
                </p>
              </div>

              {authError && (
                <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium leading-relaxed">
                  {authError}
                </div>
              )}

              {authSuccess && (
                <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium leading-relaxed">
                  {authSuccess}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                        Nama Ustadz / Musyrif
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          type="text"
                          required
                          placeholder="Contoh: Ustadz Ahmad Fauzi"
                          value={authForm.name}
                          onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                        Nama Pesantren / Lembaga
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          type="text"
                          required
                          value={authForm.institution}
                          onChange={(e) => setAuthForm({ ...authForm, institution: e.target.value })}
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Alamat Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="email"
                      required
                      placeholder="musyrif@tahfidz.id"
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Minimal 6 karakter"
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      className="w-full pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full mt-2 py-3 px-4 bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-sm rounded-xl shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {authMode === 'login' ? 'Masuk ke Dashboard' : 'Daftar & Mulai Kelola Halaqah'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </form>

              {authMode === 'login' && (
                <div className="mt-5 pt-4 border-t border-slate-100 text-center">
                  <p className="text-[11px] text-slate-400 mb-2">
                    Membuka di laptop/HP/profil Chrome baru?
                  </p>
                  <button
                    type="button"
                    onClick={handleRecoverUsersFromDrive}
                    disabled={isRecoveringAuth}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Cloud className="w-4 h-4 text-amber-600" />
                    <span>
                      {isRecoveringAuth ? 'Memulihkan Akun...' : 'Pulihkan Akun dari Google Drive'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // TAMPILAN 2: DASHBOARD UTAMA MUTABA'AH & GOOGLE DRIVE SYNC
  // =========================================================================
  const halaqahList = ['Semua', ...new Set(students.map((s) => s.halaqah))];
  const filteredStudents = students.filter((s) => {
    const matchSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) || (s.nis || '').includes(searchQuery);
    const matchHalaqah = selectedHalaqah === 'Semua' || s.halaqah === selectedHalaqah;
    return matchSearch && matchHalaqah;
  });

  return (
    <div className="min-h-screen bg-slate-50 font-['Plus_Jakarta_Sans'] text-slate-800 pb-20">
      {/* Top Navbar */}
      <header className="bg-emerald-950 text-white sticky top-0 z-30 shadow-md border-b border-emerald-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-emerald-950 font-bold shadow-inner shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-sm sm:text-lg leading-tight tracking-tight text-white">
                {PESANTREN_NAME}
              </h1>
              <p className="text-xs text-emerald-300/85">
                Mutaba'ah Tahfidz • Musyrif: {currentUser.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {syncStatus === 'disconnected' ? (
              <button
                onClick={triggerConnectDrive}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-emerald-950 text-xs font-bold shadow-sm transition cursor-pointer"
              >
                <CloudOff className="w-4 h-4" />
                <span className="hidden sm:inline">Hubungkan Google Drive</span>
                <span className="sm:hidden">Sync Drive</span>
              </button>
            ) : (
              <button
                onClick={triggerConnectDrive}
                title="Klik untuk ganti akun Google Drive atau sinkronisasi ulang"
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-900/90 hover:bg-emerald-800 border border-emerald-700/70 text-xs cursor-pointer"
              >
                {syncStatus === 'syncing' ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                    <span className="text-emerald-100">Menyinkronkan...</span>
                  </>
                ) : (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-100 hidden md:inline">
                      Drive Tersinkron {lastSynced ? `(${lastSynced})` : ''}
                    </span>
                  </>
                )}
              </button>
            )}

            <button
              onClick={handleLogout}
              title="Keluar Akun"
              className="p-2 rounded-xl bg-emerald-900/70 hover:bg-rose-600/90 text-emerald-200 hover:text-white transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-emerald-900/60 border-t border-emerald-800/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto">
            {[
              { id: 'dashboard', label: 'Ringkasan', icon: TrendingUp },
              { id: 'setoran', label: 'Input Mutaba\'ah', icon: Plus },
              { id: 'santri', label: 'Data Santri', icon: Users },
              { id: 'laporan', label: 'Rapor & WA Wali', icon: Award },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'border-amber-400 text-amber-300 bg-emerald-950/40'
                      : 'border-transparent text-emerald-100/75 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        
        {/* TAB 1: DASHBOARD RINGKASAN */}
        {activeTab === 'dashboard' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <p className="text-xs font-semibold text-slate-400 uppercase">Total Santri</p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{stats.totalStudents}</p>
                <p className="text-xs text-emerald-600 font-medium mt-1">Santri aktif binaan</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <p className="text-xs font-semibold text-slate-400 uppercase">Setoran Hari Ini</p>
                <p className="text-2xl sm:text-3xl font-bold text-emerald-800 mt-1">{stats.todayCount}</p>
                <p className="text-xs text-slate-500 mt-1">Ziyadah & Muraja'ah</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <p className="text-xs font-semibold text-slate-400 uppercase">Rata-rata Capaian</p>
                <p className="text-2xl sm:text-3xl font-bold text-amber-600 mt-1">{stats.avgJuz} <span className="text-sm font-normal text-slate-500">Juz</span></p>
                <p className="text-xs text-slate-500 mt-1">Akumulasi seluruh santri</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <p className="text-xs font-semibold text-slate-400 uppercase">Predikat Mumtaz</p>
                <p className="text-2xl sm:text-3xl font-bold text-sky-700 mt-1">{stats.mumtazRate}%</p>
                <p className="text-xs text-slate-500 mt-1">Kualitas kelancaran</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-slate-900">Riwayat Setoran Mutaba'ah Terbaru</h2>
                  <p className="text-xs text-slate-500">{PESANTREN_NAME} • Catatan setoran hafalan terakhir</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveTab('santri')}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4 text-emerald-700" />
                    Data Santri
                  </button>
                  <button
                    onClick={() => setActiveTab('setoran')}
                    className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Catat Setoran
                  </button>
                </div>
              </div>

              {records.length === 0 ? (
                <div className="p-12 text-center">
                  <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-slate-700">Belum ada riwayat setoran hafalan</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Mulai dengan menambahkan data santri, lalu catat setoran harian mereka.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {records.slice(0, 15).map((rec) => {
                    const st = students.find((s) => s.id === rec.studentId);
                    const predObj = PREDIKAT_OPTIONS.find((p) => p.value === rec.predikat) || PREDIKAT_OPTIONS[0];
                    return (
                      <div key={rec.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-900 text-sm">{st ? st.name : 'Santri'}</span>
                            <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                              rec.type === 'Ziyadah' ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700'
                            }`}>
                              {rec.type}
                            </span>
                            <span className="text-xs text-slate-400">• {rec.date}</span>
                          </div>
                          <p className="text-xs text-slate-700 font-medium">
                            {formatRecordDetail(rec)}
                          </p>
                          {rec.notes && (
                            <p className="text-xs text-slate-500 italic">Catatan: "{rec.notes}"</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 self-start sm:self-center">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${predObj.badge}`}>
                            {rec.predikat}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(rec.id)}
                            title="Hapus riwayat setoran ini saja"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* TAB 2: INPUT MUTABA'AH HARIAN (MODE FLEKSIBEL: HALAMAN / SURAH) */}
        {activeTab === 'setoran' && (
          <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Input Setoran Hafalan Santri</h2>
            <p className="text-xs text-slate-500 mb-6">{PESANTREN_NAME} • Pilih pencatatan Per Halaman Mushaf atau Per Surah & Ayat.</p>

            {students.length === 0 ? (
              <div className="p-6 rounded-xl bg-amber-50 border border-amber-200 text-center">
                <p className="text-sm font-semibold text-amber-900">Daftar santri masih kosong</p>
                <p className="text-xs text-amber-700 mt-1 mb-4">Tambahkan minimal 1 santri sebelum mencatat setoran.</p>
                <button
                  onClick={() => { setActiveTab('santri'); setShowAddStudent(true); }}
                  className="px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Tambah Santri Sekarang
                </button>
              </div>
            ) : (
              <form onSubmit={handleAddSetoran} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Pilih Santri</label>
                    <select
                      required
                      value={setoranForm.studentId}
                      onChange={(e) => setSetoranForm({ ...setoranForm, studentId: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    >
                      <option value="">-- Pilih Nama Santri --</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.halaqah})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tanggal Setoran</label>
                    <input
                      type="date"
                      required
                      value={setoranForm.date}
                      onChange={(e) => setSetoranForm({ ...setoranForm, date: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Jenis Setoran & Pilihan Satuan (Halaman vs Surah) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Jenis Setoran</label>
                    <select
                      value={setoranForm.type}
                      onChange={(e) => setSetoranForm({ ...setoranForm, type: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    >
                      <option value="Ziyadah">Ziyadah (Hafalan Baru)</option>
                      <option value="Muraja'ah">Muraja'ah (Mengulang)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Satuan Pencatatan</label>
                    <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setSetoranForm({ ...setoranForm, inputMode: 'page' })}
                        className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                          setoranForm.inputMode === 'page'
                            ? 'bg-emerald-800 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Per Halaman
                      </button>
                      <button
                        type="button"
                        onClick={() => setSetoranForm({ ...setoranForm, inputMode: 'surah' })}
                        className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                          setoranForm.inputMode === 'surah'
                            ? 'bg-emerald-800 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <BookMarked className="w-3.5 h-3.5" />
                        Surah & Ayat
                      </button>
                    </div>
                  </div>
                </div>

                {/* MODE A: PER HALAMAN MUSHAF (1 - 604) */}
                {setoranForm.inputMode === 'page' ? (
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-emerald-950 mb-1">Dari Halaman (1 - 604)</label>
                        <input
                          type="number"
                          min={1}
                          max={604}
                          required
                          value={setoranForm.pageFrom}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setSetoranForm({
                              ...setoranForm,
                              pageFrom: val,
                              pageTo: Math.max(val, setoranForm.pageTo)
                            });
                          }}
                          className="w-full px-3.5 py-2 bg-white border border-emerald-200 rounded-xl text-sm font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-emerald-950 mb-1">Sampai Halaman</label>
                        <input
                          type="number"
                          min={setoranForm.pageFrom}
                          max={604}
                          required
                          value={setoranForm.pageTo}
                          onChange={(e) => setSetoranForm({ ...setoranForm, pageTo: Number(e.target.value) })}
                          className="w-full px-3.5 py-2 bg-white border border-emerald-200 rounded-xl text-sm font-semibold"
                        />
                      </div>
                    </div>
                    <p className="text-xs text-emerald-800 flex items-center justify-between">
                      <span>
                        Total Setoran: <strong>{Math.max(1, setoranForm.pageTo - setoranForm.pageFrom + 1)} Halaman</strong> (Juz {Math.min(30, Math.max(1, Math.ceil(setoranForm.pageTo / 20)))})
                      </span>
                      {setoranForm.type === 'Ziyadah' && (
                        <span className="text-[11px] bg-emerald-200/70 px-2 py-0.5 rounded-md font-medium">
                          Auto-update progres Juz santri
                        </span>
                      )}
                    </p>
                  </div>
                ) : (
                  /* MODE B: PER SURAH & AYAT */
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Juz</label>
                        <select
                          value={setoranForm.juz}
                          onChange={(e) => setSetoranForm({ ...setoranForm, juz: Number(e.target.value) })}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
                        >
                          {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                            <option key={j} value={j}>Juz {j}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Surah</label>
                        <select
                          value={setoranForm.surahNumber}
                          onChange={(e) => setSetoranForm({ ...setoranForm, surahNumber: Number(e.target.value), ayahFrom: 1, ayahTo: 5 })}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
                        >
                          {QURAN_SURAHS.map((s) => (
                            <option key={s.number} value={s.number}>
                              {s.number}. {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Dari Ayat</label>
                        <input
                          type="number"
                          min={1}
                          max={selectedSurahObj.verses}
                          required
                          value={setoranForm.ayahFrom}
                          onChange={(e) => setSetoranForm({ ...setoranForm, ayahFrom: Number(e.target.value) })}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Sampai ({selectedSurahObj.verses})</label>
                        <input
                          type="number"
                          min={setoranForm.ayahFrom}
                          max={selectedSurahObj.verses}
                          required
                          value={setoranForm.ayahTo}
                          onChange={(e) => setSetoranForm({ ...setoranForm, ayahTo: Number(e.target.value) })}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Predikat Kelancaran & Tajwid</label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {PREDIKAT_OPTIONS.map((p) => (
                      <button
                        type="button"
                        key={p.value}
                        onClick={() => setSetoranForm({ ...setoranForm, predikat: p.value })}
                        className={`p-2.5 rounded-xl border text-left text-xs font-semibold transition cursor-pointer ${
                          setoranForm.predikat === p.value
                            ? 'border-emerald-700 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-700'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Catatan Tajwid / Makhraj (Opsional)</label>
                  <textarea
                    rows={2}
                    placeholder="Contoh: Lancar, perhatikan mad wajib muttashil di baris ke-4..."
                    value={setoranForm.notes}
                    onChange={(e) => setSetoranForm({ ...setoranForm, notes: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-sm shadow-md transition cursor-pointer"
                >
                  Simpan Setoran Mutaba'ah
                </button>
              </form>
            )}
          </div>
        )}

        {/* TAB 3: DATA SANTRI (FORMAT TABEL KOLOM LENGKAP DENGAN RIWAYAT ZIYADAH & MURAJA'AH) */}
        {activeTab === 'santri' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                <div className="relative flex-1 max-w-xs">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Cari nama santri / NIS..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <select
                  value={selectedHalaqah}
                  onChange={(e) => setSelectedHalaqah(e.target.value)}
                  className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
                >
                  {halaqahList.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => setShowAddStudent(!showAddStudent)}
                className="px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                {showAddStudent ? 'Tutup Form' : 'Tambah Santri Baru'}
              </button>
            </div>

            {showAddStudent && (
              <form onSubmit={handleAddStudent} className="bg-white p-6 rounded-2xl border border-emerald-200 shadow-sm space-y-4">
                <h3 className="font-bold text-slate-900 text-sm">Formulir Pendaftaran Santri — {PESANTREN_NAME}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Nama Lengkap Santri *"
                    value={newStudent.name}
                    onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                    className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                  <input
                    type="text"
                    placeholder="NIS / ID Santri"
                    value={newStudent.nis}
                    onChange={(e) => setNewStudent({ ...newStudent, nis: e.target.value })}
                    className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Kelompok Halaqah"
                    value={newStudent.halaqah}
                    onChange={(e) => setNewStudent({ ...newStudent, halaqah: e.target.value })}
                    className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                  <div>
                    <label className="text-[11px] text-slate-500">Juz Terkumpul Saat Ini</label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={30}
                      value={newStudent.completedJuz}
                      onChange={(e) => setNewStudent({ ...newStudent, completedJuz: e.target.value })}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500">Target Juz</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={newStudent.targetJuz}
                      onChange={(e) => setNewStudent({ ...newStudent, targetJuz: e.target.value })}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500">No. WhatsApp Wali (08...)</label>
                    <input
                      type="tel"
                      placeholder="081234567890"
                      value={newStudent.waliPhone}
                      onChange={(e) => setNewStudent({ ...newStudent, waliPhone: e.target.value })}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Data Santri
                </button>
              </form>
            )}

            {/* TABEL DATA SANTRI + KOLOM RIWAYAT ZIYADAH & MURAJA'AH */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="p-4 sm:px-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    Rekap Data Santri & Riwayat Hafalan — {PESANTREN_NAME}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Menampilkan {filteredStudents.length} santri. Klik ikon sampah kecil di kartu riwayat untuk menghapus 1 catatan setoran saja.
                  </p>
                </div>
              </div>

              {filteredStudents.length === 0 ? (
                <div className="p-12 text-center">
                  <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-slate-700">Belum ada data santri</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Klik tombol "Tambah Santri Baru" untuk mulai mengisi tabel data santri.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[920px]">
                    <thead>
                      <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                        <th className="py-3.5 px-4 w-12 text-center">No</th>
                        <th className="py-3.5 px-4 min-w-[210px]">Data Santri & Capaian</th>
                        <th className="py-3.5 px-4 min-w-[260px]">Riwayat Ziyadah</th>
                        <th className="py-3.5 px-4 min-w-[260px]">Riwayat Muraja'ah</th>
                        <th className="py-3.5 px-4 w-40 text-right">Aksi Santri</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm align-top">
                      {filteredStudents.map((st, index) => {
                        const pct = Math.min(100, Math.round(((st.completedJuz || 0) / (st.targetJuz || 30)) * 100));
                        const studentRecs = records.filter((r) => r.studentId === st.id);
                        const ziyadahList = studentRecs.filter((r) => r.type === 'Ziyadah');
                        const murajaahList = studentRecs.filter((r) => r.type !== 'Ziyadah');

                        return (
                          <tr key={st.id} className="hover:bg-slate-50/70 transition">
                            {/* Kolom Nomor */}
                            <td className="py-4 px-4 text-center font-semibold text-slate-400">
                              {index + 1}
                            </td>

                            {/* Kolom Data Santri & Progres */}
                            <td className="py-4 px-4 space-y-2">
                              <div>
                                <div className="font-bold text-slate-900 text-sm">{st.name}</div>
                                <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                                    {st.halaqah}
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    NIS: {st.nis || '-'}
                                  </span>
                                </div>
                                {st.waliPhone && (
                                  <div className="text-[11px] text-slate-400 mt-1">
                                    WA Wali: {st.waliPhone}
                                  </div>
                                )}
                              </div>

                              <div className="pt-1">
                                <div className="flex justify-between text-[11px] font-semibold mb-1">
                                  <span className="text-slate-500">Capaian</span>
                                  <span className="text-emerald-800">{st.completedJuz} / {st.targetJuz} Juz ({pct}%)</span>
                                </div>
                                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div className="h-full bg-emerald-700 rounded-full" style={{ width: `${pct}%` }} />
                                </div>
                              </div>
                            </td>

                            {/* Kolom Riwayat Ziyadah */}
                            <td className="py-4 px-4">
                              {ziyadahList.length === 0 ? (
                                <span className="text-xs text-slate-400 italic">Belum ada riwayat ziyadah</span>
                              ) : (
                                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                  {ziyadahList.map((rec) => {
                                    const predObj = PREDIKAT_OPTIONS.find((p) => p.value === rec.predikat) || PREDIKAT_OPTIONS[0];
                                    return (
                                      <div key={rec.id} className="p-2 rounded-xl bg-emerald-50/50 border border-emerald-100 text-xs">
                                        <div className="flex items-center justify-between gap-1 mb-0.5">
                                          <span className="font-bold text-emerald-900 text-[11px]">{rec.date}</span>
                                          <div className="flex items-center gap-1">
                                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border ${predObj.badge}`}>
                                              {rec.predikat}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteRecord(rec.id)}
                                              title="Hapus riwayat ziyadah ini"
                                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          </div>
                                        </div>
                                        <div className="text-slate-700 font-medium text-[11px]">
                                          {formatRecordDetail(rec)}
                                        </div>
                                        {rec.notes && (
                                          <div className="text-[10px] text-slate-500 italic mt-0.5 truncate" title={rec.notes}>
                                            "{rec.notes}"
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </td>

                            {/* Kolom Riwayat Muraja'ah */}
                            <td className="py-4 px-4">
                              {murajaahList.length === 0 ? (
                                <span className="text-xs text-slate-400 italic">Belum ada riwayat muraja'ah</span>
                              ) : (
                                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                  {murajaahList.map((rec) => {
                                    const predObj = PREDIKAT_OPTIONS.find((p) => p.value === rec.predikat) || PREDIKAT_OPTIONS[0];
                                    return (
                                      <div key={rec.id} className="p-2 rounded-xl bg-indigo-50/50 border border-indigo-100 text-xs">
                                        <div className="flex items-center justify-between gap-1 mb-0.5">
                                          <span className="font-bold text-indigo-900 text-[11px]">{rec.date}</span>
                                          <div className="flex items-center gap-1">
                                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border ${predObj.badge}`}>
                                              {rec.predikat}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteRecord(rec.id)}
                                              title="Hapus riwayat muraja'ah ini"
                                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          </div>
                                        </div>
                                        <div className="text-slate-700 font-medium text-[11px]">
                                          {formatRecordDetail(rec)}
                                        </div>
                                        {rec.notes && (
                                          <div className="text-[10px] text-slate-500 italic mt-0.5 truncate" title={rec.notes}>
                                            "{rec.notes}"
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </td>

                            {/* Kolom Aksi */}
                            <td className="py-4 px-4 text-right">
                              <div className="flex flex-col items-end gap-1.5">
                                <button
                                  onClick={() => {
                                    setSetoranForm({ ...setoranForm, studentId: st.id });
                                    setActiveTab('setoran');
                                  }}
                                  className="w-full justify-center inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  Setoran
                                </button>
                                <button
                                  onClick={() => handleSendWhatsApp(st)}
                                  className="w-full justify-center inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold cursor-pointer"
                                >
                                  <Send className="w-3 h-3" />
                                  WA Wali
                                </button>
                                <button
                                  onClick={() => handleDeleteStudent(st.id, st.name)}
                                  title="Hapus Profil Santri"
                                  className="inline-flex items-center gap-1 px-2 py-1 text-slate-400 hover:text-rose-600 text-[11px] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Hapus Santri
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: RAPOR & EKSPOR */}
        {activeTab === 'laporan' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="font-bold text-slate-900">Rapor & Laporan Wali Santri — {PESANTREN_NAME}</h2>
                <p className="text-xs text-slate-500">Kirim ringkasan mutaba'ah langsung ke WhatsApp wali santri.</p>
              </div>
              <button
                onClick={() => {
                  const blob = new Blob([JSON.stringify({ institution: PESANTREN_NAME, currentUser, students, records }, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `backup-mutabaah-bina-salam-${new Date().toISOString().split('T')[0]}.json`;
                  a.click();
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Unduh Backup JSON
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                    <th className="py-3 px-4">Nama Santri</th>
                    <th className="py-3 px-4">Halaqah</th>
                    <th className="py-3 px-4">Capaian</th>
                    <th className="py-3 px-4">Total Setoran</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {students.map((st) => {
                    const totalRec = records.filter((r) => r.studentId === st.id).length;
                    return (
                      <tr key={st.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-4 font-semibold text-slate-900">{st.name}</td>
                        <td className="py-3.5 px-4 text-slate-600">{st.halaqah}</td>
                        <td className="py-3.5 px-4 font-semibold text-emerald-800">{st.completedJuz} / {st.targetJuz} Juz</td>
                        <td className="py-3.5 px-4 text-slate-600">{totalRec} kali</td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleSendWhatsApp(st)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Kirim Rapor WA
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
