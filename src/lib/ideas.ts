/** 어느 글에나 나와서 비슷한 글을 찾는 데 도움이 안 되는 말 */
const STOPWORDS = new Set(
  "앱 어플 웹 웹앱 서비스 사이트 프로그램 도구 툴 기능 플랫폼 아이디어 사람 사람들 사용자 개발자 사용 이용 관리 자동 자동으로 무료 간단 간단한 쉽게 바로 다른 여러 하나 모든 매일 매번 내가 나만 우리 있는 없는 하는 되는 해주는 알려주는 알려주고 알려주 주는 보는 보고 받은 받고 보내기 열기 한눈에 한눈 쓰는 같은 위한 대한 통해 그리고 또는 만들기 만드는 만들 만들어 있게 하기 하고 해서 있으면 좋겠다 싶다 있을 때 것 수 및 등 the a an and or for to of with app web".split(" "),
);

/** 낱말 끝에 붙는 조사와 흔한 말끝. 긴 것부터 하나만 뗀다. */
const ENDING =
  /(?:에서는|으로는|이라는|해주는|해서|하면|하는|하기|하고|에서|에게|으로|이나|까지|부터|처럼|보다|마다|라는|들을|들이|들의|을|를|이|가|은|는|의|에|로|와|과|도|만)$/;

const MAX_TERMS = 15;

/** 아이디어 문장에서 비슷한 글을 찾을 때 쓸 낱말을 뽑는다. */
export function ideaTerms(text: string): string[] {
  const out = new Set<string>();
  for (const word of text.toLowerCase().match(/[가-힣]+|[a-z0-9]+/g) ?? []) {
    if (STOPWORDS.has(word)) continue;
    const stem = /[가-힣]/.test(word) ? stripEnding(word) : word;
    if (stem.length >= 2 && !STOPWORDS.has(stem)) out.add(stem);
  }
  return [...out].slice(0, MAX_TERMS);
}

/** "고양이"·"다이어리"처럼 원래 그런 낱말이 깨지지 않도록 세 글자 이상 남을 때만 한 글자 조사를 뗀다. */
function stripEnding(word: string): string {
  const stem = word.replace(ENDING, "");
  const cut = word.length - stem.length;
  if (stem.length < 2) return cut > 1 ? stem : word; // "폰에서" → "폰" (한 글자라 뒤에서 빠진다)
  if (cut === 1 && stem.length === 2 && /[이가도의만]$/.test(word)) return word;
  return stem;
}
