const DB_FILE_NAME = 'mutabaah_tahfidz_db.json';
const SCOPES = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email';

export const initGoogleAuth = (clientId, callback) => {
  if (!window.google) return null;
  return window.google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: SCOPES,
    callback: callback,
  });
};

export const fetchUserProfile = async (accessToken) => {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error('Gagal mengambil profil Google');
  return res.json();
};

export const findDatabaseFile = async (accessToken) => {
  const query = encodeURIComponent(`name='${DB_FILE_NAME}' and trashed=false`);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const data = await res.json();
  return data.files && data.files.length > 0 ? data.files[0] : null;
};

export const loadDatabaseFromDrive = async (accessToken, fileId) => {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) throw new Error('Gagal membaca database dari Drive');
  return res.json();
};

export const createDatabaseInDrive = async (accessToken, initialData) => {
  const metadata = {
    name: DB_FILE_NAME,
    mimeType: 'application/json',
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', new Blob([JSON.stringify(initialData, null, 2)], { type: 'application/json' }));

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    }
  );
  if (!res.ok) throw new Error('Gagal membuat file database di Drive');
  return res.json();
};

export const saveDatabaseToDrive = async (accessToken, fileId, data) => {
  const res = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data, null, 2),
    }
  );
  if (!res.ok) throw new Error('Gagal menyinkronkan data ke Drive');
  return res.json();
};