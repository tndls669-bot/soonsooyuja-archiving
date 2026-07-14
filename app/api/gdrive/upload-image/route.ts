import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

function base64url(str: string): string {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function getGoogleAccessToken(email: string, privateKey: string): Promise<string> {
  const header = {
    alg: 'RS256',
    typ: 'JWT',
  };

  const now = Math.floor(Date.now() / 1000);
  const claim = {
    iss: email,
    scope: 'https://www.googleapis.com/auth/drive',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  };

  const signatureInput = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claim))}`;
  const formattedKey = privateKey.replace(/\\n/g, '\n');

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signatureInput);
  const signature = signer.sign(formattedKey, 'base64');
  const signatureUrlSafe = signature
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const jwt = `${signatureInput}.${signatureUrlSafe}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google OAuth token exchange failed: ${errText}`);
  }

  const tokenJson = await res.json();
  return tokenJson.access_token;
}

// Find or create subfolder inside Google Drive parent folder
async function getOrCreateSubfolder(accessToken: string, parentFolderId: string, folderName: string): Promise<string> {
  const query = encodeURIComponent(`name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and '${parentFolderId}' in parents and trashed = false`);
  const listUrl = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id)`;
  
  const listRes = await fetch(listUrl, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  if (listRes.ok) {
    const listData = await listRes.json();
    if (listData.files && listData.files.length > 0) {
      return listData.files[0].id;
    }
  }

  // Create folder
  const metadata = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
    parents: [parentFolderId]
  };

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(metadata)
  });

  if (!createRes.ok) {
    const err = await createRes.text();
    throw new Error(`Failed to create subfolder: ${err}`);
  }

  const folderData = await createRes.json();
  return folderData.id;
}

async function uploadBinaryToGoogleDrive(
  accessToken: string,
  fileName: string,
  mimeType: string,
  fileBuffer: Buffer,
  folderId?: string
) {
  const metadata: any = {
    name: fileName,
    mimeType: mimeType,
  };

  if (folderId) {
    metadata.parents = [folderId];
  }

  const boundary = 'soonsoo_yuja_gdrive_upload_boundary';
  
  const metadataPart = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    `Content-Type: ${mimeType}`,
    '',
    ''
  ].join('\r\n');

  const footerPart = `\r\n--${boundary}--`;

  const payload = Buffer.concat([
    Buffer.from(metadataPart, 'utf-8'),
    fileBuffer,
    Buffer.from(footerPart, 'utf-8')
  ]);

  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: payload,
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Drive API upload failed: ${errText}`);
  }

  return response.json();
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('image') as File | null;

    if (!file) {
      return NextResponse.json({ error: '업로드할 이미지 파일이 없습니다.' }, { status: 400 });
    }

    // 1. Fetch active settings for Google Drive folder ID
    const { data: settingsList } = await supabase.from('settings' as any).select('*');
    const settings: Record<string, string> = {};
    (settingsList as any[])?.forEach(item => {
      settings[item.key] = item.value;
    });

    const parentFolderId = settings['google_drive_folder_id'] || process.env.GOOGLE_DRIVE_FOLDER_ID || '';
    const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY;

    if (!email || !privateKey || !parentFolderId) {
      return NextResponse.json(
        { error: '서버 구글 서비스 계정 환경변수 또는 드라이브 폴더 설정이 누락되었습니다.' },
        { status: 500 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    // 2. Auth with Google
    const accessToken = await getGoogleAccessToken(email, privateKey);

    // 3. Resolve or create "Farming_Images" subfolder
    const imagesFolderId = await getOrCreateSubfolder(accessToken, parentFolderId, 'Farming_Images');

    // 4. Upload file
    const fileExt = file.name.split('.').pop() || 'jpg';
    const fileName = `${Date.now()}_img.${fileExt}`;
    const mimeType = file.type || 'image/jpeg';

    const driveResult = await uploadBinaryToGoogleDrive(accessToken, fileName, mimeType, fileBuffer, imagesFolderId);

    // Return proxy URL path so frontend can fetch it securely
    const proxyUrl = `/api/gdrive/image?id=${driveResult.id}`;

    return NextResponse.json({
      success: true,
      fileId: driveResult.id,
      fileName,
      url: proxyUrl, // This path will be saved in Supabase logs table
      webViewLink: driveResult.webViewLink
    });
  } catch (error: any) {
    console.error('Image upload API error:', error);
    return NextResponse.json(
      { error: error.message || '이미지를 구글 드라이브에 저장하는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
