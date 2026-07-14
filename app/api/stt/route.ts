import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const audioFile = formData.get('audio') as File;

    if (!audioFile) {
      return NextResponse.json({ error: '오디오 파일이 전송되지 않았습니다.' }, { status: 400 });
    }

    const arrayBuffer = await audioFile.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = audioFile.type || 'audio/webm';

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: '서버에 Gemini API Key가 구성되지 않았습니다. .env.local을 확인하십시오.' },
        { status: 500 }
      );
    }

    const prompt = `
이 녹음 파일은 농부가 현장에서 일하면서 말로 기록한 영농일지 음성입니다.
다음 단계를 정확히 수행하십시오:
1. 음성 내용을 정확한 한국어 텍스트로 전사(Transcription)하십시오.
2. 전사된 내용을 바탕으로 다음 규칙에 맞게 농업 데이터를 분석 및 분류하여 JSON 객체로 구조화하십시오.

[분류 규칙]
- business_type: "ORGANIC_YUJA" (유기농 유자) 또는 "NURSERY" (유자 묘목) 중 선택. 언급이 없다면 문맥상 추정하여 기본 "ORGANIC_YUJA" 사용.
- crop_name: "유자", "미래향", "탱자(대목)" 중 하나로 분류.
- crop_variety: "일반유자", "다원", "재래종", "조생종", "중생종", "실생탱자", "비룡탱자" 등 구체적 품종명.
- growth_stage: "발아기", "개화기", "과실비대기", "착색기/수확기", "휴면기" 중 선택 (business_type이 "ORGANIC_YUJA"일 때만 해당, 묘목이면 null).
- nursery_stage: "1년차", "2년차", "3년차 이상" 중 선택 (business_type이 "NURSERY"일 때만 해당, 유기농유자면 null).
- task_category: 다음 농작업 코드 중 하나 선택:
  - "T01" (전정 - 잡가지 자르기, 가지치기 등)
  - "T02" (가지유인 - 끈으로 묶기, 고정하기 등)
  - "T03" (시비 - 비료, 유박 뿌리기 등)
  - "T04" (방제 - 황토유황, 기계유제, 약 뿌리기 등)
  - "T05" (제초 - 풀베기, 예초기 돌리기 등)
  - "T06" (수형 관리)
  - "T07" (결실 조절 - 열매 솎기 등)
  - "T08" (수확)
- materials_used: 투입 자재 이름 (예: "진성골드(유박)", "황토유황", "기계유제" 등). 자재를 안 썼으면 빈 문자열 "".
- input_amount: 자재 사용량 (예: "500kg", "40L" 등). 없으면 "자재 없음".
- labor_count: 투입 인원 수 (기본 1).
- weather: 언급된 날씨 ("맑음", "흐림", "비", "눈", "안개" 중 선택, 기본 "맑음").
- pest_disease_tags: 발견된 병해충 코드 배열 (중복 선택 가능, 없으면 빈 배열 []):
  - "D01" (더뎅이병), "D02" (검은무늬병), "D03" (탄저병)
  - "P01" (깍지벌레), "P02" (응애), "P03" (진딧물)
- task_detail: 음성을 자연스럽고 정중한 한국어 문장으로 다듬은 최종 영농일지 기록 요약. (예: "A구역 유자나무 가지유인 작업을 완료하고, 깍지벌레 예찰함.")

반환 형식은 반드시 아래 JSON 구조와 정확히 일치해야 합니다:
{
  "transcription": "음성을 그대로 받아적은 텍스트",
  "structured_data": {
    "business_type": "ORGANIC_YUJA" | "NURSERY",
    "crop_name": "유자" | "미래향" | "탱자(대목)",
    "crop_variety": "품종명",
    "growth_stage": "생육단계" | null,
    "nursery_stage": "묘목연차" | null,
    "task_category": "T01" ~ "T08" 중 하나,
    "materials_used": "자재명",
    "input_amount": "투입량",
    "labor_count": 숫자,
    "weather": "날씨",
    "pest_disease_tags": ["병해충코드"],
    "task_detail": "자세하게 요약 및 다듬어진 한국어 작업 내용"
  }
}
`;

    // Call Gemini REST API directly
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(geminiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Audio,
                },
              },
              {
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error (${response.status}): ${errorText}`);
    }

    const resJson = await response.json();
    const generatedText = resJson.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!generatedText) {
      throw new Error('Gemini API로부터 응답 텍스트를 받지 못했습니다.');
    }

    const structuredResult = JSON.parse(generatedText.trim());
    return NextResponse.json(structuredResult);
  } catch (error: any) {
    console.error('STT API Error:', error);
    return NextResponse.json(
      { error: error.message || '오디오 처리 및 STT 분석 도중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
