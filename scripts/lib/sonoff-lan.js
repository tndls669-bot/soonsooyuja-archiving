/**
 * Sonoff LAN 모드(로컬 HTTP) 릴레이 제어 드라이버
 *
 * 클라우드(eWeLink 서버) 없이 같은 와이파이망에서 기기 IP로 직접 명령을 보낸다.
 * 표준 LAN 모드 프로토콜(POST http://<ip>:8081/zeroconf/switches, AES-128-CBC 암호화)을 구현했다.
 *
 * [사전 준비, 실기기 연결 전 필수]
 * 1. eWeLink 앱에서 기기 등록 → 기기 설정에서 "LAN 제어(로컬 제어)" 켜기
 * 2. deviceId, devicekey를 확보해야 한다 (앱 자체에는 노출 안 됨 — 이 두 값을 얻는 방법은
 *    기기 펌웨어/앱 버전마다 달라서, 실기기 도착 후 아래 중 하나로 확인 필요:
 *    a) 기기가 붙는 iOS/Android 프록시로 앱↔클라우드 통신 캡처 (Charles/mitmproxy)
 *    b) 또는 Sonoff DIY 모드 지원 기기라면 그쪽이 더 간단함(암호화 불필요, 공식 문서:
 *       https://sonoff.tech/diy-mode-sonoff-diy-doc/) — 4CH Pro R3가 DIY 모드를 지원하는지는
 *       기기 도착 후 실측 확인 필요, 지원 시 이 파일 대신 DIY 모드 버전으로 교체하는 게 더 안전함
 * 3. 확인되면 scripts/pilot-channels.config.json의 각 채널 sonoff.ip/deviceId/devicekey를 채운다
 *
 * 이 파일은 실기기 없이 검증할 수 없는 프로토콜 세부사항(엔드포인트 경로, outlet 인덱스 규격 등)을
 * 포함하고 있다 — 실기기 연결 후 반드시 1개 채널로 먼저 실동작 테스트할 것.
 */

const http = require('http');
const crypto = require('crypto');

function encryptPayload(devicekey, payloadObj) {
  const iv = crypto.randomBytes(16);
  const key = Buffer.from(String(devicekey), 'utf8').subarray(0, 16); // eWeLink apikey는 16바이트 AES 키로 사용됨
  if (key.length < 16) throw new Error('devicekey는 16바이트 이상이어야 합니다 (eWeLink apikey 형식 확인)');

  const cipher = crypto.createCipheriv('aes-128-cbc', key, iv);
  const jsonStr = JSON.stringify(payloadObj);
  const encrypted = Buffer.concat([cipher.update(jsonStr, 'utf8'), cipher.final()]);

  return { iv: iv.toString('base64'), data: encrypted.toString('base64') };
}

function postJson(ip, port, urlPath, bodyObj, timeoutMs) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(bodyObj);
    const req = http.request(
      {
        host: ip,
        port,
        path: urlPath,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
        timeout: timeoutMs,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
      }
    );
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error(`Sonoff LAN 요청 타임아웃 (${ip})`)));
    req.write(body);
    req.end();
  });
}

/**
 * @param {{ip:string, deviceId:string, devicekey:string}} device
 * @param {number} outletIndex 0부터 시작하는 릴레이 채널 번호
 * @param {'on'|'off'} state
 */
async function setSwitch(device, outletIndex, state) {
  const { ip, deviceId, devicekey } = device;
  const payload = { switches: [{ switch: state, outlet: outletIndex }] };
  const enc = encryptPayload(devicekey, payload);

  const body = {
    sequence: String(Date.now()),
    deviceid: deviceId,
    selfApikey: '123',
    iv: enc.iv,
    data: enc.data,
  };

  const res = await postJson(ip, 8081, '/zeroconf/switches', body, 5000);
  if (res.statusCode !== 200) {
    throw new Error(`Sonoff LAN 응답 오류 (${ip}, outlet ${outletIndex}): HTTP ${res.statusCode} ${res.body}`);
  }
  return res;
}

module.exports = { setSwitch, encryptPayload };
