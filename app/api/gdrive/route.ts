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
    scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive',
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

async function uploadFileToGoogleDrive(
  accessToken: string,
  fileName: string,
  csvContent: string,
  folderId?: string
) {
  const metadata: any = {
    name: fileName,
    mimeType: 'text/csv',
  };

  if (folderId) {
    metadata.parents = [folderId];
  }

  const boundary = 'soonsoo_yuja_gdrive_upload_boundary';
  
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: text/csv; charset=UTF-8',
    '',
    csvContent,
    `--${boundary}--`,
  ].join('\r\n');

  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: body,
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Drive API upload failed: ${errText}`);
  }

  return response.json();
}

export async function POST() {
  try {
    // 1. Fetch all logs from Supabase
    const { data: logs, error: dbError } = await supabase
      .from('farming_logs')
      .select('*')
      .order('date', { ascending: false });

    if (dbError) {
      console.warn('Supabase fetch failed, unable to get logs for backup:', dbError);
      return NextResponse.json({ error: '데이터베이스 조회에 실패했습니다.' }, { status: 500 });
    }

    if (!logs || logs.length === 0) {
      return NextResponse.json({ error: '백업할 영농 데이터가 존재하지 않습니다.' }, { status: 400 });
    }

    // 2. Format CSV contents
    const headers = [
      '작업일자',
      '사업구분',
      '품목',
      '품종',
      '생육단계/연차',
      '작업구분',
      '작업내용',
      '투입자재명',
      '투입자재량',
      '작업인원(명)',
      '날씨',
      '발견병해충',
    ];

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

    let csvContent = '\uFEFF'; // UTF-8 BOM
    csvContent += headers.join(',') + '\n';

    (logs as any[]).forEach((log) => {
      const taskName = TASK_NAMES[log.task_category] || log.task_category;
      const pests = (log.pest_disease_tags || []).map((t: string) => PEST_NAMES[t] || t).join(';');
      const stage = log.nursery_stage
        ? `${log.growth_stage || ''}(${log.nursery_stage})`
        : log.growth_stage || '';

      const row = [
        log.date,
        log.business_type === 'ORGANIC_YUJA' ? '유기농 유자' : '유자 묘목',
        log.crop_name,
        log.crop_variety || '',
        stage,
        taskName,
        `"${(log.task_detail || '').replace(/"/g, '""')}"`,
        log.materials_used || '',
        log.input_amount || '',
        log.labor_count,
        log.weather || '',
        pests,
      ];
      csvContent += row.join(',') + '\n';
    });

    // 3. Prepare credentials from env
    const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY;
    const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;

    if (!email || !privateKey) {
      return NextResponse.json(
        { error: '서버에 구글 서비스 계정 환경 변수(GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY)가 설정되지 않았습니다.' },
        { status: 500 }
      );
    }

    // 4. Authenticate and upload
    const accessToken = await getGoogleAccessToken(email, privateKey);
    const fileName = `친환경_영농일지_백업_${new Date().toISOString().split('T')[0]}.csv`;
    const driveResult = await uploadFileToGoogleDrive(accessToken, fileName, csvContent, folderId);

    return NextResponse.json({
      success: true,
      fileName,
      fileId: driveResult.id,
      message: '구글 드라이브에 농관원 규격 영농일지 백업 파일이 업로드되었습니다.',
    });
  } catch (error: any) {
    console.error('Google Drive Backup Error:', error);
    return NextResponse.json(
      { error: error.message || '구글 드라이브 백업 업로드 도중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
