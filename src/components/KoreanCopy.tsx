import { Fragment } from 'react';

const PROTECTED_PHRASES = [
  '비 오는 심야 카페',
  '은하수 밤기차 여행',
  '은하수 밤기차',
  '수면 사운드 조합',
  '사운드 라이브러리',
  '3D 천문 아스트롤라베',
  '3D 아스트롤라베',
  '황도 12궁 궤도',
  '12궁 별자리',
  '별똥별 소원',
  '4-7-8 달빛 호흡',
  '4-7-8 호흡',
  '자동 페이드아웃',
  '수면 타이머',
  '수면 호흡 케어',
  '모닥불 장작',
  '로파이 오르골',
  '오르골 선율',
  '딥 브라운 노이즈',
  '밤바다 파도',
  '별빛 물줄기',
  '침대 열차',
  '양털 이불',
  '자연의 소리',
  '휴식 공간',
  '별빛 속에서',
  '깊은 밤바다',
  '수면 환경',
  '4초·7초·8초',
];

const PHRASE_REGEX = new RegExp(
  `(${PROTECTED_PHRASES.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
  'g'
);

function renderProtectedPhrases(sentence: string) {
  const parts = sentence.split(PHRASE_REGEX);
  return parts.map((part, idx) =>
    PROTECTED_PHRASES.includes(part) ? (
      <span key={idx} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      <Fragment key={idx}>{part}</Fragment>
    )
  );
}

interface KoreanCopyProps {
  text: string;
  preserveParagraph?: boolean;
}

/**
 * Renders Korean sentences with:
 * 1) Protected compound nouns/phrases wrapped in `whitespace-nowrap`
 * 2) Optional sentence breaks (`<br className="desktop-br" />`) after periods on >=600px screens
 */
export function KoreanCopy({ text, preserveParagraph = false }: KoreanCopyProps) {
  if (preserveParagraph) {
    return <>{renderProtectedPhrases(text)}</>;
  }

  const sentences = text.split(/(?<=\.)\s+/).filter(Boolean);

  return (
    <>
      {sentences.map((sentence, idx) => (
        <Fragment key={idx}>
          {idx > 0 && (
            <>
              {' '}
              <br className="desktop-br" />
            </>
          )}
          {renderProtectedPhrases(sentence)}
        </Fragment>
      ))}
    </>
  );
}
