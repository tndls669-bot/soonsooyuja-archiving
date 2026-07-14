import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const siteId = searchParams.get('site_id') || 'greenhouse1';

    const { data, error } = await supabase
      .from('channels')
      .select('*')
      .eq('site_id', siteId)
      .order('channel_no', { ascending: true });

    if (error) throw error;

    return NextResponse.json(data ?? []);
  } catch (err: any) {
    console.error('Channels GET API error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, label, status, position_pct, is_faulty } = await req.json();

    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (label !== undefined) updates.label = label;
    if (status !== undefined) updates.status = status;
    if (position_pct !== undefined) updates.position_pct = position_pct;
    if (is_faulty !== undefined) updates.is_faulty = is_faulty;

    const { data, error } = await supabase
      .from('channels')
      .update(updates as never)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Supabase channel update error:', error);
      return NextResponse.json({ error: '채널 업데이트 실패' }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error('Channels PATCH API error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
