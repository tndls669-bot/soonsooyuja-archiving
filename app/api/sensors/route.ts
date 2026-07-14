import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '12');
    const greenhouseId = searchParams.get('greenhouse_id') || 'A동 유자원';

    // 1. Fetch active settings for Farmsys integration
    const { data: settingsList } = await supabase.from('settings' as any).select('*');
    const settings: Record<string, string> = {};
    (settingsList as any[])?.forEach(item => {
      settings[item.key] = item.value;
    });

    const isEnabled = settings['farmsys_api_enabled'] === 'true';
    const userId = settings['farmsys_user_id'] || 'farmax001';
    const userPwd = settings['farmsys_user_pwd'] || '1q2w3e4r5t';

    // 2. Fetch latest sensor logs from Supabase
    let { data: logs, error } = await supabase
      .from('greenhouse_sensors' as any)
      .select('*')
      .eq('greenhouse_id', greenhouseId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.warn('Supabase sensor query failed:', error);
      throw error;
    }

    // 3. Real-time polling with throttle (Limit to once per minute to prevent DB bloat)
    const lastLog = logs && logs.length > 0 ? (logs as any[])[0] : null;
    const oneMinuteAgo = Date.now() - 60000;
    const shouldInsertNewLog = !lastLog || new Date(lastLog.created_at).getTime() < oneMinuteAgo;

    if (shouldInsertNewLog && isEnabled) {
      let realData: any = null;
      try {
        // Step A: Login request
        const loginRes = await fetch('http://farmsys.kr/login_p01.asp', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: `USER_ID=${encodeURIComponent(userId)}&USER_PWD=${encodeURIComponent(userPwd)}`,
          redirect: 'manual',
          cache: 'no-store',
        });

        const cookies = loginRes.headers.getSetCookie();
        if (cookies && cookies.length > 0) {
          const sessionCookie = cookies.map(c => c.split(';')[0]).join('; ');

          // Step B: Query status JSON
          const statusRes = await fetch('http://farmsys.kr/common/asp/api/status.json.asp', {
            method: 'POST',
            headers: {
              'Cookie': sessionCookie,
              'Content-Length': '0',
            },
            cache: 'no-store',
          });

          const jsonText = await statusRes.text();
          if (jsonText.trim() !== '-999') {
            const parsed = JSON.parse(jsonText);
            if (parsed && parsed.NO4) {
              realData = parsed;
            }
          }
        }
      } catch (err) {
        console.warn('Woosung Hitech (farmsys.kr) real-time sensor fetch failed:', err);
      }

      if (realData) {
        // Map Woosung Hitech keys to our sensors schema
        const temperature = parseFloat(parseFloat(realData.NO4).toFixed(1)) || 24.5;
        const humidity = parseFloat(parseFloat(realData.NO8).toFixed(1)) || 62.0;
        const co2 = parseInt(realData.NO12) || 450;
        const solar = parseFloat(parseFloat(realData.NO65).toFixed(1)) || 320.0;
        
        // Soil moisture fallback or reactive calculation
        const soilMoisture = 35.0;

        // Insert new physical sensor log
        const { data: inserted } = await supabase
          .from('greenhouse_sensors' as any)
          .insert([
            {
              greenhouse_id: greenhouseId,
              temperature,
              humidity,
              soil_moisture: soilMoisture,
              co2_level: co2,
              solar_radiation: solar,
            }
          ] as any)
          .select()
          .single();

        if (inserted) {
          // Refetch logs to include the newly appended telemetry record
          const { data: updatedLogs } = await supabase
            .from('greenhouse_sensors' as any)
            .select('*')
            .eq('greenhouse_id', greenhouseId)
            .order('created_at', { ascending: false })
            .limit(limit);
          if (updatedLogs) {
            logs = updatedLogs;
          }
        }
      }
    }

    // 4. Fallback: If no logs exist at all, generate mock history
    if (!logs || logs.length === 0) {
      let t = 24.5;
      let h = 62.0;
      let s = 35.0;
      let c = 480;
      let r = 120.0;
      
      const fallbackLogs = [];
      const now = Date.now();
      
      for (let i = limit - 1; i >= 0; i--) {
        t += (Math.random() - 0.5) * 0.4;
        h += (Math.random() - 0.5) * 1.2;
        s += (Math.random() - 0.5) * 0.2;
        c += Math.round((Math.random() - 0.5) * 15);
        r += (Math.random() - 0.5) * 8.0;

        fallbackLogs.push({
          id: i,
          greenhouse_id: greenhouseId,
          temperature: parseFloat(Math.max(15, Math.min(38, t)).toFixed(1)),
          humidity: parseFloat(Math.max(20, Math.min(95, h)).toFixed(1)),
          soil_moisture: parseFloat(Math.max(10, Math.min(80, s)).toFixed(1)),
          co2_level: Math.max(350, Math.min(1200, Math.round(c))),
          solar_radiation: parseFloat(Math.max(0, Math.min(1000, r)).toFixed(1)),
          created_at: new Date(now - i * 10000).toISOString()
        });
      }
      return NextResponse.json(fallbackLogs);
    }

    // Return reversed array (ascending created_at for chart displays)
    return NextResponse.json((logs as any[]).reverse());
  } catch (err: any) {
    console.error('Sensors GET API error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json();

    const { data: newSensorLog, error } = await supabase
      .from('greenhouse_sensors' as any)
      .insert([
        {
          greenhouse_id: data.greenhouse_id || 'A동 유자원',
          temperature: data.temperature,
          humidity: data.humidity,
          soil_moisture: data.soil_moisture,
          co2_level: data.co2_level || 450,
          solar_radiation: data.solar_radiation || 0.0,
        }
      ] as any)
      .select()
      .single();

    if (error) {
      console.error('Supabase sensor insert error:', error);
      return NextResponse.json({ error: '센서 데이터 저장 실패' }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: newSensorLog });
  } catch (err: any) {
    console.error('Sensors POST API error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
