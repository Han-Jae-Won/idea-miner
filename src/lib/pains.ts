/**
 * 글에서 "이런 게 불편해서 만들었다"는 문장만 골라낸다. LLM 없이 단어와 말끝으로 판단한다.
 * 규칙을 바꾸면 classify.ts 의 CLASSIFIER_VERSION 을 올려야 저장된 글에도 다시 적용된다.
 */
const MAX_PER_POST = 3;
const MIN_LENGTH = 15;
const MAX_LENGTH = 220;
/** 이보다 짧으면 무슨 이야기인지 알기 어려워 앞 문장을 붙인다 */
const SHORT = 35;

/** 불편을 나타내는 말 */
const PAIN =
  /불편|번거로|번거롭|귀찮|아쉬[웠워운]|아쉽|답답|헷갈|흩어져|(?:찾|고르|쓰|알|보|하|기억하|관리하|확인하|비교하|파악하)기\s?(?:가\s?|도\s?|는\s?)?(?:너무\s?|참\s?|꽤\s?)?(?:어렵|어려[웠워운]|힘들|힘든)|(?:없|마땅치\s?않|싫)어서.*만들|지겨|짜증/;

/** 글쓴이가 겪은 일이거나 만든 까닭이라는 표시 */
const REASON =
  /만들(?:었|어\s?(?:봤|보|쓰)|게\s?(?:됐|되)|기로)|만든\s|개발(?:했|하게|을\s?시작)|제작(?:했|하게)|시작(?:했|하게|됐|한)|(?:웠|었|았|였|했|됐|쳤|렸|졌)(?:습니다|어요|는데|고|던|지만|거든요)|더라고요|더군요|더라구요|곤\s?(?:했|합니다|해요)|(?:어|아|워|여|해)서[\s,]|때마다|매번|줄이(?:고|려|기)|해결/;

/** 읽는 사람에게 하는 부탁·질문, 앱 사용법이나 구현 이야기 */
const NOT_PAIN =
  /알려\s?주|피드백|의견|남겨|말씀|댓글|주시면|주세요|주실|부탁|[?？]|있으시|있으면|있다면|있을까|있나요|(?:한|운|는|던)지\s*$|불편한\s?(?:점|부분|곳|대목|동선)|환영합니다|테스터|테스트\s?(?:기간|참여)|불편을\s?드려|불편\s?없이|번거로움\s?없이|아쉬운\s?점이\s?(?:많|있)|아직|부족한|걱정\s?없|필요\s?없|효과가\s?없어서|수\s?(?:가\s?)?없어서|돈\s?(?:이\s?)?없어서|비용이\s?없어서|만들면서|만들다\s?보니|막히거나|나누기엔|점검할\s?수|정리했|설문|거르는|처음\s?접하|있겠더라|공유합니다|제공합니다|도움이\s?될|(?:점|분|부분|곳)\s*$/;

function sentences(text: string): string[] {
  return text
    .split(/\n+|(?<=[.!?。~])\s+/)
    .map((s) => s.replace(/\s+/g, " ").replace(/^[\s\-–—•·*■□▶▷●○◆◇✔✅☑️>#]+|^\d+[.)]\s*/gu, "").trim())
    .filter(Boolean);
}

/** "그게 아쉬워서…" 처럼 앞 문장 없이는 무슨 말인지 모르는 문장 */
const NEEDS_CONTEXT = /^(?:그게|그걸|그것|그런|그래서|그러다|그\s|이게|이걸|이것|이런|이러한|이\s|이를)/;

/** 본문에서 불편을 말한 문장을 최대 3개 고른다 */
export function extractPains(bodyText: string | null | undefined): string[] {
  const out: string[] = [];
  const all = sentences((bodyText ?? "").slice(0, 4000));
  for (const [i, sentence] of all.entries()) {
    const joined = i > 0 && (NEEDS_CONTEXT.test(sentence) || sentence.length < SHORT) ? `${all[i - 1]} ${sentence}` : sentence;
    const s = joined.length <= MAX_LENGTH ? joined : sentence;
    if (s.length < MIN_LENGTH || s.length > MAX_LENGTH) continue;
    if (!PAIN.test(sentence) || !REASON.test(sentence) || NOT_PAIN.test(sentence) || out.includes(s)) continue;
    out.push(s);
    if (out.length === MAX_PER_POST) break;
  }
  return out;
}
