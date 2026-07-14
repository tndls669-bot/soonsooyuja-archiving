/**
 * 온실1 채널 분석 리포트(2026-05-01~07-06, 66일) 기반 개폐율 판단 로직
 *
 * 규칙 (docs/온실_채널분석_리포트.md 5절 참고):
 * 1. 0~6시는 무조건 0% (최우선, 하드 오버라이드)
 * 2. 그 외 시간대는 "시간대별 기본 커브"(리포트 4절, 채널8 실측 평균) +
 *    온도/일사량 보정으로 목표 개폐율을 계산
 *
 * 주의: 온도/일사량 보정 계수(tempCoeff, solarCoeff)는 상관계수 기반 1차 근사치입니다.
 * 리포트 6절이 명시한 "구간별 회귀분석"이 데이터 축적 후 나오면 이 계수를 교체해야 합니다.
 * 지금은 "그럴듯한 초기값"이지 확정된 공식이 아닙니다.
 */

// 리포트 4절 "시간대별 패턴(채널8 기준)" 실측 평균값을 정시 기준 앵커로 사용
const HOUR_BASE_CURVE = {
  0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0,
  7: 2, 8: 28, 9: 45, 10: 50, 11: 55, 12: 60, 13: 60, 14: 58, 15: 53, 16: 48,
  17: 46, 18: 23, 19: 6, 20: 0, 21: 0, 22: 0, 23: 0
};

function baseCurve(hour, minute) {
  const h = ((hour % 24) + 24) % 24;
  const nextH = (h + 1) % 24;
  const a = HOUR_BASE_CURVE[h];
  const b = HOUR_BASE_CURVE[nextH];
  const frac = minute / 60;
  return a + (b - a) * frac; // 정시 사이 선형보간 (급격한 시간 경계 점프 방지)
}

/**
 * @param {{hour:number, minute:number, tempC:number, solarWm2:number}} env
 * @param {{tempCoeff:number, solarCoeff:number}} channelCfg
 * @param {{nightLockoutStartHour:number, nightLockoutEndHour:number, referenceTempC:number}} siteCfg
 * @returns {number} 0~100 목표 개폐율(%)
 */
function computeTargetPct(env, channelCfg, siteCfg) {
  const { hour, minute, tempC, solarWm2 } = env;

  if (hour >= siteCfg.nightLockoutStartHour && hour < siteCfg.nightLockoutEndHour) {
    return 0; // 규칙 1: 야간 완전 닫힘은 다른 어떤 보정보다 우선
  }

  const base = baseCurve(hour, minute);
  const tempAdj = channelCfg.tempCoeff * ((tempC ?? siteCfg.referenceTempC) - siteCfg.referenceTempC);
  const solarAdj = channelCfg.solarCoeff * ((solarWm2 || 0) / 500) * 10;

  const target = base + tempAdj + solarAdj;
  return Math.max(0, Math.min(100, Math.round(target)));
}

module.exports = { computeTargetPct, baseCurve, HOUR_BASE_CURVE };
