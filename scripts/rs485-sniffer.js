/**
 * 우성하이텍 팜시스 RS485 Modbus RTU 스니퍼 (Sniffer) 에이전트 템플릿
 * 
 * [필수 설치 라이브러리]
 * C:\아카이빙 시스템 경로에서 아래 명령어 실행 필요:
 * cmd /c npm install serialport @supabase/supabase-js dotenv
 */

const fs = require('fs');
const path = require('path');
const { SerialPort } = require('serialport');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

// 1. Supabase 연동 설정
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Error: Supabase 환경 변수가 설정되지 않았습니다. .env.local 파일을 확인하세요.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

// 2. 시리얼 포트 설정 (변환기가 꽂힌 COM 포트로 수정 필요)
const COM_PORT = 'COM3'; // 예: 'COM3', 'COM4' (윈도우 장치 관리자에서 확인 가능)
const BAUD_RATE = 9600;  // 9600 또는 19200

// 3. 로그 파일 설정
const logDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}
const hexLogFile = path.join(logDir, `rs485_raw_${new Date().toISOString().split('T')[0]}.log`);

console.log(`Starting RS485 Sniffer on ${COM_PORT} (${BAUD_RATE}bps)...`);
console.log(`Raw Hex Stream will be logged to: ${hexLogFile}`);

// Modbus RTU CRC-16 검증 함수
function calculateCRC(buffer) {
  let crc = 0xFFFF;
  for (let i = 0; i < buffer.length; i++) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x0001) !== 0) {
        crc = (crc >> 1) ^ 0xA001;
      } else {
        crc >>= 1;
      }
    }
  }
  return crc;
}

function verifyCRC(packet) {
  if (packet.length < 4) return false;
  const data = packet.slice(0, -2);
  const crcReceived = packet.readUInt16LE(packet.length - 2);
  const crcCalculated = calculateCRC(data);
  return crcReceived === crcCalculated;
}

// 4. 시리얼 포트 오픈
const port = new SerialPort({
  path: COM_PORT,
  baudRate: BAUD_RATE,
  dataBits: 8,
  stopBits: 1,
  parity: 'none',
  autoOpen: false
});

port.open((err) => {
  if (err) {
    return console.error(`Error opening port ${COM_PORT}:`, err.message);
  }
  console.log(`Port ${COM_PORT} successfully opened.`);
});

let rxBuffer = Buffer.alloc(0);
let rxTimer = null;
let lastInsertTime = 0; // 스로틀링용 타임스탬프

// 바이트 데이터 수신 시 처리
port.on('data', (chunk) => {
  // 버퍼에 데이터 병합
  rxBuffer = Buffer.concat([rxBuffer, chunk]);

  // Modbus RTU는 프레임 간의 무신호 간격(3.5 character time, 약 4~10ms)으로 패킷을 구분함
  if (rxTimer) clearTimeout(rxTimer);
  rxTimer = setTimeout(() => {
    processPacket(rxBuffer);
    rxBuffer = Buffer.alloc(0); // 버퍼 비우기
  }, 15); // 15ms 동안 추가 바이트가 없으면 패킷 종료로 판단
});

// 수신 패킷 처리 함수
async function processPacket(packet) {
  if (packet.length === 0) return;

  const hexString = packet.toString('hex').toUpperCase();
  const timestamp = new Date().toISOString();
  
  // 1. 원시 바이트 패킷 파일 로깅 (역추적 분석용)
  const logLine = `[${timestamp}] RAW: ${hexString} (Len: ${packet.length} bytes)\n`;
  fs.appendFileSync(hexLogFile, logLine);
  console.log(logLine.trim());

  // 2. Modbus RTU 포맷 검증
  if (packet.length < 5) return; // 유효 패킷 최소 크기
  if (!verifyCRC(packet)) {
    // console.warn('CRC Verification Failed.');
    return;
  }

  // 3. 국번(Slave ID) 및 기능코드 분석
  const slaveId = packet[0];
  const functionCode = packet[1];

  // 4. 리버스 엔지니어링 오프셋 분석 및 파싱 로직 영역
  // (실제 장비 연결 후 화면 온도 값과 hex 매칭 분석을 통해 아래 오프셋 조건문을 확정해야 합니다)
  // 예시: 국번 1번(통합센서 1), Read Holding Registers (03) 응답 패킷인 경우
  if (slaveId === 1 && functionCode === 3) {
    // 03 응답 구조: [SlaveId(1)] [03(1)] [ByteCount(1)] [Data Registers...] [CRC(2)]
    const byteCount = packet[2];
    if (packet.length === byteCount + 5) {
      try {
        // [임시 예시 오프셋]
        // 온도 레지스터가 데이터 바이트의 0번째 위치(16비트 정수)에 위치하고 스케일이 * 10인 경우:
        const rawTemp = packet.readInt16BE(3); // 3번째 바이트부터 2바이트
        const rawHumi = packet.readInt16BE(5); // 5번째 바이트부터 2바이트
        
        const temperature = parseFloat((rawTemp * 0.1).toFixed(1));
        const humidity = parseFloat((rawHumi * 0.1).toFixed(1));
        
        console.log(`[PARSED] Sensor 1 -> Temp: ${temperature}°C, Humi: ${humidity}%`);

        // 5. Supabase 적재 (1분 스로틀링 적용)
        const now = Date.now();
        if (now - lastInsertTime > 60000) {
          lastInsertTime = now;
          const { error } = await supabase
            .from('greenhouse_sensors')
            .insert([
              {
                greenhouse_id: 'A동 유자원',
                temperature,
                humidity,
                soil_moisture: 35.0, // 토양 센서가 Modbus에 묶여 있다면 매핑
                co2_level: 450,      // CO2 센서가 Modbus에 묶여 있다면 매핑
                solar_radiation: 0.0 // 일사량 센서가 Modbus에 묶여 있다면 매핑
              }
            ]);

          if (error) {
            console.error('Supabase DB Insert Error:', error);
          } else {
            console.log('[DB INSERT] Successfully inserted real-time RS485 telemetry to Supabase.');
          }
        }
      } catch (err) {
        console.error('Error parsing registers:', err.message);
      }
    }
  }
}

// 에러 처리
port.on('error', (err) => {
  console.error('SerialPort Error:', err.message);
});
