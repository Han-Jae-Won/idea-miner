# idea-miner

OKKY [홍보 게시판](https://okky.kr/events/promote)의 글을 전부 모아 Supabase에 저장하고,
모바일에서 검색·태그로 훑어볼 수 있게 만든 개인용 웹앱입니다.
(분류·트렌드·빈틈 분석은 다음 단계에서 규칙/키워드 기반으로 추가 예정. LLM API는 쓰지 않습니다.)

## 구성

| 경로 | 역할 |
| --- | --- |
| `src/lib/okky/` | OKKY 공개 HTML 페이지 수집·파싱 (페이지 안의 Next.js RSC 데이터에서 JSON 추출) |
| `src/lib/collect.ts` | Supabase 저장, 증분 수집 로직 |
| `scripts/backfill.ts` | 전체 백필 (1페이지~마지막 페이지 → 본문), 끊겨도 이어하기 |
| `src/app/api/cron/collect` | Vercel Cron이 매일 07:00(KST) 호출 → 새 글 수집, 최근 7일 글 조회수 갱신 |
| `src/app/` | 홈(파미가 권하는 할 일 하나·오늘 할 일·바로 가기), 비밀번호 잠금 |
| `src/lib/routes.ts` | 이동할 곳의 목록. 메뉴·홈·빠른 찾기·도움말이 모두 여기서 이름과 주소를 가져다 씀. 화면이 없는 링크가 있으면 `routes.test.ts`가 실패함 |
| `src/lib/browser-store.ts` | 이 기기의 브라우저에만 적어 두는 저장칸 (오늘 할 일·신청 상태·준비 목록·자주 쓰는 문장·저장한 프롬프트·내가 만든 것 등) |
| `src/lib/prep-plan.ts` | 관심 표시한 공모전·외주의 마감일에서 거꾸로 나눈 준비 일정. 홈의 오늘 할 일과 목록의 신청 준비에 나옴 |
| `src/lib/phrases.ts` | 신청에 거듭 쓰는 문장의 종류와 틀. `/prompt`에 모아 두고 공모·외주 목록에서도 복사 |
| `src/components/quick-find.tsx` | 화면 맨 위의 빠른 찾기(Ctrl+K). `src/app/api/find`로 공모전·외주·아이디어·불편을 찾음 |
| `src/app/works` | 내가 만든 것: 앱·웹 주소와 무엇에서 시작했는지 적어 두는 목록 |
| `src/app/articles` | 글 찾기: 글 목록(검색·분야·플랫폼·태그 필터)과 상세 화면 |
| `src/lib/classify.ts` | 규칙(키워드) 기반 분류: 글 종류·분야·플랫폼 |
| `src/app/trends` | 아이디어 발굴 차트(관심도 × 최근 글 수), 월별 추이, 분야별 비중 변화, 분야×플랫폼 빈 칸 |
| `src/app/insights` | 통찰: 글·불편·외주 공고·공모전·내 노트를 분야로 묶어 노려볼 분야, 만드는 쪽과 맡기는 쪽의 차이, 여러 기관이 되풀이해 맡기는 시스템, 가까운 마감을 보여 줌 (계산은 `src/lib/insights.ts`) |
| `src/app/pains` | 불편 모음: 글쓴이가 "이게 불편해서 만들었다"고 적은 문장만 모아 보기 (고르는 규칙은 `src/lib/pains.ts`) |
| `src/app/topics` | 주제 뽑기: 누를 때마다 한 줄 주제 5개를 보여 줌. 준비해 둔 문장 재료(`src/lib/topic-parts.ts`)를 이어 붙이되 모인 글이 이미 하는 조합은 뒤로 미루고, 하나는 외주 공고에서 되풀이되는 시스템으로 채움 (계산은 `src/lib/topics.ts`, AI를 부르지 않음) |
| `src/app/news` | 뉴스: 정책브리핑 정책뉴스에서 풀 문제·바뀌는 제도·지원·열린 데이터를 말한 문장을 골라 보여 줌 (고르는 규칙은 `src/lib/news.ts`) |
| `src/app/ideas` | 내 아이디어 노트. 적은 낱말이 겹치는 사이드프로젝트 글을 찾아 줌 (`similar_articles` 함수) |
| `src/app/prompt` | AI 프롬프트: 기존 서비스 벤치마킹·차별점·아이디어를 묻는 글, 또는 주제·아이디어·상세 요구사항을 적어 서비스 설계를 맡기는 글(`?mode=design`), 공모전·외주 공고에 낼 신청 글을 맡기는 글(`?mode=apply`)을 모은 자료와 함께 만들어 줌. 복사해서 쓰는 AI에 붙여 넣는 방식이라 AI를 직접 부르지 않음 (문구는 `src/lib/benchmark-prompt.ts`) |
| `src/app/help` | 도움말 센터: 화면별 안내·낱말 풀이·자주 묻는 질문과 검색 (글은 `src/lib/help-guide.ts`). 화면 곳곳의 풍선 도움말은 `src/components/help-tip.tsx`로 붙이고 짧은 글은 `src/lib/help.ts`에 둠 (화면 설명은 `src/lib/pami.ts`에서 가져옴) |
| `src/lib/pami.ts` | 설명하는 캐릭터 파미가 화면마다 하는 말. 그림은 `src/components/pami.tsx`, 말풍선은 `src/components/guide.tsx` |
| `src/app/saved` | 저장한 글(메모 포함)·외주 공고·공모전 모아보기 (글은 상세 화면에서, 외주·공모전은 목록의 버튼으로 저장) |
| `src/app/contests` | 접수 중인 공모전 목록 (데이터는 [contest-crawler](https://github.com/Han-Jae-Won/contest-crawler)가 매일 수집). 제목이 비슷하고 마감일이 하루 이내인 글은 한 건으로 묶음 |
| `src/app/bids` | 외주 공고: 나라장터 용역 공고 중 소프트웨어 일만 모아 보기 (고르는 규칙은 `src/lib/bids.ts`) |
| `src/app/api/cron/bids` | Vercel Cron이 매일 07:30(KST) 무렵 호출 → 나라장터 공식 API로 새 공고 수집, 남은 시간에 지난 180일 공고 채우기 (하루에 일주일 치 정도) |
| `src/app/api/cron/news` | Vercel Cron이 매일 08:00(KST) 무렵 호출 → 새 정책뉴스 수집, 처음에는 지난 90일 치도 채움 |
| `android/` | 안드로이드 앱. 배포된 웹앱을 전체 화면으로 보여 주는 껍데기라, 웹을 고치면 앱을 다시 설치하지 않아도 바뀐 화면이 나옴 |
| `supabase/migrations/` | 테이블 스키마·집계 함수 |

## 수집 예절

- `robots.txt`가 막아 둔 `/api/`는 쓰지 않고 공개 페이지(`/events/promote`, `/articles/{id}`)만 읽습니다.
- 정체를 밝히는 User-Agent(`idea-miner/0.1 …`)를 쓰고, 요청 사이 3초씩 쉽니다 (`CRAWL_DELAY_MS`).
- 403(차단) 응답이 오면 5분·15분·30분 쉬었다가 다시 시도하고, 그래도 막히면 멈춥니다.

## 외주 공고 (나라장터)

조달청 [나라장터 입찰공고정보서비스](https://www.data.go.kr/data/15129394/openapi.do) 공식 API를 씁니다 (무료, 이용허락범위 제한 없음).
위 페이지에서 활용신청을 한 뒤 인증키를 `DATA_GO_KR_KEY`에 넣으세요. 담당자 이름·연락처는 저장하지 않습니다.
위시켓과 크몽은 약관·고지에서 자동 수집을 금지하고 있어 모으지 않습니다 (2026-12-24 확인).

## 뉴스 (정책브리핑)

문화체육관광부 [정책뉴스 API](https://www.data.go.kr/data/15095335/openapi.do)를 씁니다 (무료, 공공누리 제1유형이라 출처만 밝히면 됨).
나라장터와 같은 `DATA_GO_KR_KEY`를 쓰지만, 위 페이지에서 활용신청을 따로 해야 합니다 (자동 승인).

## 처음 설정

1. Supabase 프로젝트에서 `supabase/migrations/0001_init.sql` 실행 (SQL Editor에 붙여넣기)
2. `.env.example`을 `.env.local`로 복사하고 값 채우기
3. `npm install`

## 본문은 매시간 조금씩 (trickle)

OKKY는 한 번에 1~1.5시간 연속으로 요청하면 403으로 막습니다. 그래서 목록은 백필로 한 번에 받고,
본문은 `.github/workflows/trickle.yml`이 한 시간에 50건씩(4초 간격) 받습니다. 한 번 실행이 5시간 반 동안 돌고 끝날 때 자신을 다시 실행합니다
(GitHub의 cron 스케줄은 새 저장소에서 잘 안 돌아서). 사이드프로젝트 글 먼저, 그다음 "기타" 글만 받습니다 (교육·공모전·취업 등 광고성 글은 건너뜀).
막히면 실패 없이 끝내고 다음 시간에 이어갑니다. 밀린 글을 다 받은 뒤에도 켜 두세요. 매일 수집은 시간이 짧아 새 글 본문을 몇 건만 받고, 나머지는 trickle이 6시간마다 채웁니다.

## 전체 백필 (최초 1회)

### GitHub Actions로 (PC를 켜둘 필요 없음)

1. 저장소 Settings > Secrets and variables > Actions 에 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 등록
2. Actions 탭 > backfill > Run workflow
3. 한 번에 약 5시간 30분 돌고 멈추므로, 끝나면 한 번 더 Run (이어서 진행)

### 내 PC에서

```bash
npm run backfill:local               # 목록 884페이지(약 30분) → 본문 약 1.8만 건(약 10시간)
npm run backfill:local -- list       # 목록만
npm run backfill:local -- details    # 본문만
npm run backfill:local -- retry      # 실패한 본문 다시 시도
```

진행 상태는 Supabase `crawl_state` 테이블에 저장되므로 Ctrl+C로 멈췄다가 다시 실행하면 이어서 진행합니다.
목록만 끝나도 앱에서 제목·태그로 볼 수 있고, 본문은 채워지는 대로 보입니다.

## 분류

LLM 없이 제목·태그·본문의 키워드로 분류합니다.

- 종류: 사이드프로젝트 / 교육·강의 / 공모전·행사 / 취업·커리어 / 스터디·모임 / 외주·제작 / 설문·조사 / 이벤트·광고 / 기타
- 분야(여러 개): AI·LLM, 개발도구, 생산성·업무, 금융·투자, 건강·운동 …
- 플랫폼(여러 개): 안드로이드, iOS, 웹, 크롬 확장, 데스크톱, 봇·메신저, 개발 라이브러리·CLI

새 글과 본문을 가져올 때 자동으로 분류됩니다. 규칙(`src/lib/classify.ts`)을 고치면 `CLASSIFIER_VERSION`을 올리고
Actions > backfill 을 `classify` 모드로 실행하면 전체가 다시 분류됩니다 (네트워크 요청 없음, 몇 분).

## 안드로이드 앱 (APK)

`android/`를 고쳐서 푸시하면 Actions > android 가 APK를 만들고 에뮬레이터에서 확인합니다. 결과물 `apk`는 임시 키로 서명되어 있으니,
휴대폰에 넣기 전에 진짜 키로 다시 서명하세요. 저장소가 공개라 키 파일은 커밋하지 않습니다.
처음 설치한 앱과 같은 키로 서명하고 `android/app/build.gradle`의 `versionCode`를 올려야 덮어 설치됩니다.

```bash
apksigner sign --ks idea-miner.keystore --out idea-miner.apk app-release.apk
```

웹 주소가 바뀌면 `MainActivity.java`의 `HOME`을 고치고 다시 만들어야 합니다.

## 자동 점검

PR을 올리면 Actions > web-ci 가 린트·테스트·빌드를 확인합니다. `src` 아래에 `*.test.ts`를 새로 만들면 저절로 함께 돕니다.
실패한 PR을 합치지 못하게 막으려면 Settings > Branches 에서 `main` 규칙을 만들고 `check`를 필수 점검으로 고릅니다.

## 로컬 실행

```bash
npm run dev
```

## Vercel 배포

1. Vercel에서 이 저장소를 Import
2. 환경변수 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_PASSWORD`, `CRON_SECRET`, `DATA_GO_KR_KEY` 등록
3. 배포하면 `vercel.json`의 Cron이 매일 `/api/cron/collect`를 호출해 새 글과 남은 본문을 채웁니다
   (한 번에 최대 약 50초 분량).
