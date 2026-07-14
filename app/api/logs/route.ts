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

// Generate Google Access Token with Drive & Sheets permissions
async function getGoogleAccessToken(email: string, privateKey: string): Promise<string> {
  const header = {
    alg: 'RS256',
    typ: 'JWT',
  };

  const now = Math.floor(Date.now() / 1000);
  const claim = {
    iss: email,
    scope: 'https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/spreadsheets',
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

// Find spreadsheet in target folder by name
async function findSpreadsheetByName(accessToken: string, folderId: string, name: string): Promise<string | null> {
  const query = encodeURIComponent(`name = '${name}' and mimeType = 'application/vnd.google-apps.spreadsheet' and '${folderId}' in parents and trashed = false`);
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)`;
  
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const err = await res.text();
    console.error('Find Spreadsheet error:', err);
    return null;
  }

  const data = await res.json();
  if (data.files && data.files.length > 0) {
    return data.files[0].id;
  }
  return null;
}

// Create a new spreadsheet in specific Google Drive folder
async function createSpreadsheetInFolder(accessToken: string, folderId: string, title: string): Promise<string> {
  // 1. Create file via Drive API to put it in the correct folder
  const metadata = {
    name: title,
    mimeType: 'application/vnd.google-apps.spreadsheet',
    parents: [folderId],
  };

  const driveRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(metadata),
  });

  if (!driveRes.ok) {
    const err = await driveRes.text();
    throw new Error(`Google Drive spreadsheet creation failed: ${err}`);
  }

  const fileData = await driveRes.json();
  const spreadsheetId = fileData.id;

  // 2. Initialize with header row using Sheets API
  const headers = [
    '작업일자', '사업구분', '품목', '품종', '생육단계/연차', 
    '작업구분', '작업내용', '투입자재명', '투입자재량', 
    '작업인원(명)', '날씨', '발견병해충', '현장사진'
  ];

  await appendRowToSheet(accessToken, spreadsheetId, headers);

  return spreadsheetId;
}

// Append a row of values to Google Spreadsheet
async function appendRowToSheet(accessToken: string, spreadsheetId: string, rowValues: any[]) {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A:M:append?valueInputOption=USER_ENTERED`;
  
  const body = {
    values: [rowValues],
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Sheets append failed: ${errText}`);
  }
}

const TASK_NAMES: Record<string, string> = {
  T01: '전정',
  T02: '가지유인',
  T03: '시비 (비료)',
  T04: '방제 (약제)',
  T05: '제초 (잡초)',
  T06: '수형 관리',
  T07: '결실 조절',
  T08: '수확',
};

const PEST_NAMES: Record<string, string> = {
  D01: '더뎅이병',
  D02: '검은무늬병',
  D03: '탄저병',
  P01: '깍지벌레',
  P02: '응애',
  P03: '진딧물',
};

export async function POST(req: Request) {
  try {
    const logData = await req.json();

    // 1. Insert log into Supabase DB
    const { data: newLog, error: dbError } = await supabase
      .from('farming_logs' as any)
      .insert([logData] as any)
      .select()
      .single();

    if (dbError) {
      console.error('Supabase log insert error:', dbError);
      return NextResponse.json({ error: '데이터베이스 저장에 실패했습니다.' }, { status: 500 });
    }

    // 2. Fetch active settings for Google Drive / Sheet
    const { data: settingsList } = await supabase.from('settings' as any).select('*');
    const settings: Record<string, string> = {};
    (settingsList as any[])?.forEach(item => {
      settings[item.key] = item.value;
    });

    const folderId = settings['google_drive_folder_id'] || process.env.GOOGLE_DRIVE_FOLDER_ID || '';
    let sheetId = settings['google_sheet_id'] || '';

    const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY;

    // If Google credentials are not set, return success for DB but flag Google sync
    if (!email || !privateKey || !folderId) {
      console.warn('Google Credentials or Folder ID is missing, skipping Google Sheet sync.');
      return NextResponse.json({
        success: true,
        data: newLog,
        googleSync: false,
        message: '데이터베이스 저장 성공 (구글 연동 환경변수 미설정으로 시트 동기화 제외)',
      });
    }

    try {
      // 3. Obtain Google OAuth Token
      const accessToken = await getGoogleAccessToken(email, privateKey);

      // 4. Resolve Spreadsheet ID
      const sheetName = '순수유자_실시간_영농일지';
      if (!sheetId) {
        // Try to find if sheet already exists in folder
        const existingId = await findSpreadsheetByName(accessToken, folderId, sheetName);
        if (existingId) {
          sheetId = existingId;
        } else {
          // Create new sheet
          sheetId = await createSpreadsheetInFolder(accessToken, folderId, sheetName);
        }

        // Save newly resolved sheet ID to Supabase settings for faster subsequent runs
        await supabase
          .from('settings' as any)
          .upsert({ key: 'google_sheet_id', value: sheetId, updated_at: new Date().toISOString() } as any);
      }

      // 5. Append log to Google Sheet
      const taskName = TASK_NAMES[logData.task_category] || logData.task_category || '';
      const pests = (logData.pest_disease_tags || []).map((t: string) => PEST_NAMES[t] || t).join(';');
      const stage = logData.nursery_stage
        ? `${logData.growth_stage || ''}(${logData.nursery_stage})`
        : logData.growth_stage || '';

      const imageLinks = (logData.images || []).join(', ');

      const rowValues = [
        logData.date,
        logData.business_type === 'ORGANIC_YUJA' ? '유기농 유자' : '유자 묘목',
        logData.crop_name,
        logData.crop_variety || '',
        stage,
        taskName,
        logData.task_detail || '',
        logData.materials_used || '',
        logData.input_amount || '',
        logData.labor_count || 1,
        logData.weather || '',
        pests,
        imageLinks
      ];

      await appendRowToSheet(accessToken, sheetId, rowValues);

      return NextResponse.json({
        success: true,
        data: newLog,
        googleSync: true,
        sheetId,
        message: '데이터베이스 저장 및 구글 스프레드시트 실시간 동기화 완료!',
      });
    } catch (gErr: any) {
      console.error('Google Sheets sync failed:', gErr);
      return NextResponse.json({
        success: true,
        data: newLog,
        googleSync: false,
        warning: '데이터베이스에 저장되었으나 구글 시트 동기화 중 오류가 발생했습니다: ' + gErr.message,
      });
    }
  } catch (error: any) {
    console.error('Log API Error:', error);
    return NextResponse.json(
      { error: error.message || '영농일지 처리 중 서버 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
