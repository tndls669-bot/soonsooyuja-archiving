import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data: settingsList } = await supabase.from('settings' as any).select('*');
    const settings: Record<string, string> = {};
    (settingsList as any[])?.forEach(item => {
      settings[item.key] = item.value;
    });

    return NextResponse.json({
      fan: settings['device_fan_status'] || 'OFF',
      water: settings['device_water_status'] || 'OFF',
      heater: settings['device_heater_status'] || 'OFF',
      light: settings['device_light_status'] || 'OFF',
    });
  } catch (err: any) {
    console.error('Mock IoT GET error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { device, status } = await req.json();
    if (!device || !status) {
      return NextResponse.json({ error: 'Device name and status are required' }, { status: 400 });
    }

    const key = `device_${device.toLowerCase()}_status`;

    const { error } = await supabase
      .from('settings' as any)
      .upsert({
        key,
        value: status,
        updated_at: new Date().toISOString(),
      } as any);

    if (error) {
      console.error('Mock IoT settings update failed:', error);
      return NextResponse.json({ error: '디바이스 설정 업데이트 실패' }, { status: 500 });
    }

    return NextResponse.json({ success: true, device, status });
  } catch (err: any) {
    console.error('Mock IoT POST error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
