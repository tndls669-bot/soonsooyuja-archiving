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
    scope: 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/drive',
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

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const filename = searchParams.get('filename');

    if (!filename) {
      return NextResponse.json({ error: 'Filename is required' }, { status: 400 });
    }

    // 1. Fetch active settings for Drive Folder ID
    const { data: settingsList } = await supabase.from('settings' as any).select('*');
    const settings: Record<string, string> = {};
    (settingsList as any[])?.forEach(item => {
      settings[item.key] = item.value;
    });

    const folderId = settings['google_drive_folder_id'] || process.env.GOOGLE_DRIVE_FOLDER_ID || '';
    const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY;

    if (!email || !privateKey || !folderId) {
      return NextResponse.json({ error: 'Google configuration missing' }, { status: 500 });
    }

    // 2. Fetch Google OAuth Token
    const accessToken = await getGoogleAccessToken(email, privateKey);

    // 3. Search for the file in the specific Google Drive folder
    const q = `'${folderId}' in parents and name = '${filename}' and trashed = false`;
    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime)&pageSize=1`;

    const searchRes = await fetch(searchUrl, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!searchRes.ok) {
      const errText = await searchRes.text();
      console.error('Google Drive search failed:', errText);
      return NextResponse.json({ error: 'Drive search failed' }, { status: 500 });
    }

    const searchData = await searchRes.json();
    const files = searchData.files || [];

    if (files.length === 0) {
      return NextResponse.json({ success: false, error: 'File not found' }, { status: 404 });
    }

    const file = files[0];
    const modifiedTime = new Date(file.modifiedTime).getTime();

    // 4. Return secure image proxy URL with modifiedTime to bypass browser caching
    return NextResponse.json({
      success: true,
      fileId: file.id,
      url: `/api/gdrive/image?id=${file.id}&t=${modifiedTime}`,
      modifiedTime,
    });
  } catch (error: any) {
    console.error('CCTV latest API error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
