/**
 * 정/역 모터(개폐 채널) 안전 구동 래퍼
 *
 * 안전 규칙:
 * - 구동 시작 전 반대 방향 릴레이를 먼저 OFF (정/역 동시 통전 방지)
 * - 목표 시간 경과 후 반드시 OFF (finally 블록 — 중간에 예외가 나도 모터는 멈춘다)
 * - sonoff.ip가 비어있거나 "0.0.0.0"(미설치 placeholder)이면, 또는 dryRun 플래그가 켜져 있으면
 *   실제 HTTP 명령 없이 로그만 남기고 즉시 반환 (배선/기기 설치 전 로직 검증용)
 */

const sonoffLan = require('./sonoff-lan');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isHardwareConfigured(sonoff) {
  return !!(sonoff && sonoff.ip && sonoff.ip !== '0.0.0.0' && sonoff.deviceId && sonoff.devicekey);
}

/**
 * @param {object} channelCfg pilot-channels.config.json의 channels[i] 항목
 * @param {'forward'|'reverse'} direction forward=개방(증가), reverse=폐쇄(감소)
 * @param {number} durationMs
 * @param {{dryRun:boolean, log:(msg:string)=>void}} opts
 */
async function runMotor(channelCfg, direction, durationMs, opts) {
  const { sonoff, label, channelNo } = channelCfg;
  const { dryRun, log } = opts;
  const seconds = Math.round(durationMs / 1000);

  if (dryRun || !isHardwareConfigured(sonoff)) {
    log(`[DRY-RUN] CH${channelNo}(${label}) ${direction} ${seconds}초 구동 시뮬레이션 (실기기 미연결 또는 dry-run)`);
    return;
  }

  const onOutlet = direction === 'forward' ? sonoff.forwardOutlet : sonoff.reverseOutlet;
  const offOutlet = direction === 'forward' ? sonoff.reverseOutlet : sonoff.forwardOutlet;

  try {
    await sonoffLan.setSwitch(sonoff, offOutlet, 'off');
    await sonoffLan.setSwitch(sonoff, onOutlet, 'on');
    log(`CH${channelNo}(${label}) ${direction} 구동 시작 (${seconds}초)`);
    await sleep(durationMs);
  } finally {
    try {
      await sonoffLan.setSwitch(sonoff, onOutlet, 'off');
      log(`CH${channelNo}(${label}) 구동 정지`);
    } catch (err) {
      log(`[경고] CH${channelNo}(${label}) 정지 명령 실패: ${err.message} — 반드시 현장에서 수동 확인 필요`);
    }
  }
}

module.exports = { runMotor, isHardwareConfigured };
