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
| `src/app/api/cron/collect` | Vercel Cron이 매일 07:00(KST) 호출 → 새 글만 수집 |
| `src/app/` | 목록(검색·태그 필터)·상세 화면, 비밀번호 잠금 |
| `supabase/migrations/0001_init.sql` | 테이블 스키마 |

## 수집 예절

- `robots.txt`가 막아 둔 `/api/`는 쓰지 않고 공개 페이지(`/events/promote`, `/articles/{id}`)만 읽습니다.
- 정체를 밝히는 User-Agent(`idea-miner/0.1 …`)를 쓰고, 요청 사이 2초씩 쉽니다 (`CRAWL_DELAY_MS`).
- 403 같은 차단 응답이 오면 바로 멈춥니다.

## 처음 설정

1. Supabase 프로젝트에서 `supabase/migrations/0001_init.sql` 실행 (SQL Editor에 붙여넣기)
2. `.env.example`을 `.env.local`로 복사하고 값 채우기
3. `npm install`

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

## 로컬 실행

```bash
npm run dev
```

## Vercel 배포

1. Vercel에서 이 저장소를 Import
2. 환경변수 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_PASSWORD`, `CRON_SECRET` 등록
3. 배포하면 `vercel.json`의 Cron이 매일 `/api/cron/collect`를 호출해 새 글과 남은 본문을 채웁니다
   (한 번에 최대 약 50초 분량).
