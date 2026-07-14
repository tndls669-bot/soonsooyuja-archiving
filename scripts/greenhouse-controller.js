/**
 * 온실1 시범 4채널(2,3,4,8) 자동 개폐 컨트롤러
 *
 * docs/온실_채널분석_리포트.md 기반 판단 로직으로 목표 개폐율을 계산하고,
 * Sonoff LAN 모드로 실제 모터를 구동한 뒤 Supabase channels 테이블 상태를 갱신한다.
 *
 * [실행 방법 — 사무실 PC에서 상시 구동]
 *   cmd /c npm install                    (dotenv 등 최초 1회)
 *   node scripts/greenhouse-controller.js            → 10분 간격 상시 루프
 *   node scripts/greenhouse-controller.js --once     → 1회만 실행하고 종료 (테스트용)
 *   node scripts/greenhouse-controller.js --dry-run  → 실기기 명령 없이 로직만 검증
 *
 * pilot-channels.config.json에 실기기 IP를 채우기 전까지는 자동으로 dry-run으로 동작하므로,
 * 배선/기기 설치 전에도 안전하게 로직을 미리 검증할 수 있다(= "선구축").
 *
 * 상시 구동 시에는 Windows 작업 스케줄러 또는 pm2 같은 프로세스 매니저로 등록해
 * PC 재부팅 후에도 자동 재시작되게 하는 것을 권장 (이 스크립트 자체는 그 설정을 하지 않음).
 */

const path = require('path');
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

const { computeTargetPct } = require('./lib/control-logic');
const { runMotor } = require('./lib/motor');

const siteCfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'pilot-channels.config.json'), 'utf8'));

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const ONCE = args.includes('--once');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!supabaseUrl || !supabaseKey) {
  console.error('Supabase 환경변수(NEXT_PUBLIC_SUPABASE_URL/ANON_KEY)가 없습니다. .env.local을 확인하세요.');
  process.exit(1);
}
const supabase = createClient(supabaseUrl, supabaseKey);

const logDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
const logFile = path.join(logDir, `greenhouse-controller_${new Date().toISOString().split('T')[0]}.log`);

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  fs.appendFileSync(logFile, line + '\n');
}

async function fetchLatestSensor() {
  // greenhouse_sensors는 현재 우성하이텍 farmsys 단일 피드(외부온도/일사량)만 적재하고 있어
  // greenhouse_id 구분 없이 최신 1건을 그대로 쓴다 — 리포트의 66일 분석도 같은 단일 피드 기준이었음.
  const { data, error } = await supabase
    .from('greenhouse_sensors')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1);

  if (error || !data || data.length === 0) {
    log(`[경고] 센서 데이터를 가져오지 못했습니다: ${error ? error.message : 'no data'} — 이번 틱은 건너뜁니다.`);
    return null;
  }
  return data[0];
}

async function fetchChannelRow(channelNo) {
  const { data, error } = await supabase
    .from('channels')
    .select('*')
    .eq('site_id', siteCfg.siteId)
    .eq('channel_no', channelNo)
    .single();

  if (error) {
    log(`[경고] CH${channelNo} 채널 정보를 가져오지 못했습니다: ${error.message}`);
    return null;
  }
  return data;
}

async function updateChannelRow(id, updates) {
  const { error } = await supabase
    .from('channels')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) log(`[경고] 채널 DB 업데이트 실패(id=${id}): ${error.message}`);
}

async function tick() {
  const sensor = await fetchLatestSensor();
  if (!sensor) return;

  const now = new Date();
  const hour = now.getHours();
  const minute = now.getMinutes();

  for (const channelCfg of siteCfg.channels) {
    const row = await fetchChannelRow(channelCfg.channelNo);
    if (!row) continue;

    if (row.is_faulty) {
      log(`CH${channelCfg.channelNo}(${channelCfg.label}) 고장 의심 플래그 — 자동제어 건너뜀`);
      continue;
    }

    const current = row.position_pct ?? 0;
    const target = computeTargetPct(
      { hour, minute, tempC: sensor.temperature, solarWm2: sensor.solar_radiation },
      channelCfg,
      siteCfg
    );

    const diff = target - current;
    if (Math.abs(diff) < 1) continue; // 변화 없음, 굳이 모터 돌리지 않음

    const direction = diff > 0 ? 'forward' : 'reverse';
    const durationMs = Math.min(
      Math.abs(diff) * siteCfg.secondsPerPercent * 1000,
      siteCfg.fullStrokeSeconds * 1000 // 안전 상한: 완전개폐 소요시간(600초)을 절대 넘지 않음
    );

    await updateChannelRow(row.id, { status: direction === 'forward' ? 'OPENING' : 'CLOSING' });
    await runMotor(channelCfg, direction, durationMs, { dryRun: DRY_RUN, log });
    await updateChannelRow(row.id, {
      position_pct: target,
      status: target === 0 ? 'CLOSED' : 'OPEN',
    });

    log(`CH${channelCfg.channelNo}(${channelCfg.label}) ${current}% → ${target}% 완료 (온도 ${sensor.temperature}°C, 일사량 ${sensor.solar_radiation}W/㎡)`);
  }
}

async function main() {
  log(
    `온실1 시범 컨트롤러 시작 — 채널 [${siteCfg.channels.map((c) => c.channelNo).join(',')}], ` +
      `${DRY_RUN ? 'DRY-RUN 모드 (실기기 명령 없음)' : '실기기 연동 모드'}`
  );

  await tick().catch((err) => log(`[오류] tick 처리 중 예외: ${err.stack || err.message}`));

  if (ONCE) {
    log('--once 옵션으로 1회 실행 후 종료합니다.');
    return;
  }

  const intervalMs = siteCfg.tickIntervalMinutes * 60 * 1000;
  const loop = async () => {
    await tick().catch((err) => log(`[오류] tick 처리 중 예외: ${err.stack || err.message}`));
    setTimeout(loop, intervalMs);
  };
  setTimeout(loop, intervalMs);
  log(`${siteCfg.tickIntervalMinutes}분 간격으로 상시 구동합니다. (Ctrl+C로 종료)`);
}

main().catch((err) => {
  log(`[치명적 오류] ${err.stack || err.message}`);
  process.exit(1);
});
