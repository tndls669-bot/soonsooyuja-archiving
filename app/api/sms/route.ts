import { NextResponse } from 'next/server';

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT, DELETE',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// Handle CORS Preflight requests
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, phone, address, product, qty, total } = body;

    const formattedTotal = Number(total).toLocaleString();
    const orderTime = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });

    // Fetch Recipient and API Key from environment variables
    const recipientEmail = process.env.EMAIL_TO || 'tndls669@naver.com';
    const resendApiKey = process.env.RESEND_API_KEY;

    if (resendApiKey) {
      console.log(`[RESEND SENDER] Sending order email for ${name} to ${recipientEmail} via Resend...`);

      // Trigger Resend REST API
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: '순수유자알림 <onboarding@resend.dev>',
          to: recipientEmail,
          subject: `[순수유자] ${name}님의 신규 주문 알림 (총 ${formattedTotal}원)`,
          html: `
            <div style="font-family: 'Malgun Gothic', sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px; background-color: #fafaf8; color: #2b221e;">
              <h2 style="color: #2e5936; border-bottom: 2px solid #2e5936; padding-bottom: 10px; margin-top: 0;">🍊 순수유자 신규 주문서 접수</h2>
              <p style="font-size: 0.95rem; line-height: 1.6; color: #555555;">아래와 같이 새로운 직접 입금 주문이 접수되었습니다. 입금 여부를 확인해 주시기 바랍니다.</p>
              
              <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
                <tr style="background-color: #f4ece1;">
                  <th style="padding: 10px; border: 1px solid #d4c8be; text-align: left; width: 30%;">주문자 성함</th>
                  <td style="padding: 10px; border: 1px solid #d4c8be; font-weight: bold;">${name}</td>
                </tr>
                <tr>
                  <th style="padding: 10px; border: 1px solid #d4c8be; text-align: left;">연락처</th>
                  <td style="padding: 10px; border: 1px solid #d4c8be;"><a href="tel:${phone}" style="color: #2e5936; text-decoration: none; font-weight: bold;">${phone}</a></td>
                </tr>
                <tr style="background-color: #f4ece1;">
                  <th style="padding: 10px; border: 1px solid #d4c8be; text-align: left;">배송지 주소</th>
                  <td style="padding: 10px; border: 1px solid #d4c8be; line-height: 1.4;">${address}</td>
                </tr>
                <tr>
                  <th style="padding: 10px; border: 1px solid #d4c8be; text-align: left;">주문 상품</th>
                  <td style="padding: 10px; border: 1px solid #d4c8be; font-weight: bold; color: #b25824;">${product} (${qty}개)</td>
                </tr>
                <tr style="background-color: #f4ece1;">
                  <th style="padding: 10px; border: 1px solid #d4c8be; text-align: left;">총 결제 금액</th>
                  <td style="padding: 10px; border: 1px solid #d4c8be; font-size: 1.1rem; font-weight: bold; color: #2e5936;">${formattedTotal} 원 (무료배송)</td>
                </tr>
                <tr>
                  <th style="padding: 10px; border: 1px solid #d4c8be; text-align: left;">주문 일시</th>
                  <td style="padding: 10px; border: 1px solid #d4c8be; color: #666666;">${orderTime}</td>
                </tr>
              </table>
              
              <div style="margin-top: 30px; padding: 15px; border-radius: 8px; background-color: #eef3ef; border-left: 4px solid #2e5936; font-size: 0.9rem; color: #444444;">
                <strong>💡 안내:</strong> 입금자 정보는 [카카오뱅크 3333-19-3570222 채수인] 계좌의 실시간 거래내역을 통해 확인하신 후 배송 처리를 진행해 주세요.
              </div>
            </div>
          `,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Resend API request failed');
      }

      const resData = await response.json();
      console.log('[RESEND SENDER] Mail sent successfully:', resData);

      return NextResponse.json({ 
        success: true, 
        message: 'Order email sent successfully via Resend',
        result: resData
      }, { headers: corsHeaders });

    } else {
      // Mocking Mode
      console.log('\n==================================================');
      console.log('[EMAIL MOCKING SENDER] (Missing Resend API Key)');
      console.log(`주문자: ${name} (${phone})`);
      console.log(`상품: ${product} ${qty}개 (${formattedTotal}원)`);
      console.log(`배송지: ${address}`);
      console.log('==================================================\n');

      return NextResponse.json({ 
        success: true, 
        message: 'Order email processed (Mocked)', 
        mocked: true
      }, { headers: corsHeaders });
    }
  } catch (error: any) {
    console.error('[EMAIL SENDER ERROR]:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500, headers: corsHeaders }
    );
  }
}
