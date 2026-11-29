<!-- [Wiki] 관찰된 현재 코드 구조. -->
# Observed Structure
- 2026-11-03 [WO-30a-1]: HEAD fbf6793 추적 파일 319개 인벤토리와 배포 상세안 [CON-30a](tier:draft) 작성. 그룹 누락·중복 0; 내용 투영 미정은 계약 §6에 표시. 실제 배송 정책·Profile 값은 변경하지 않음.
- (예시) 현재 코드의 실제 레이어 구성 관찰 결과.
- 2026-11-03 [WO-30e-1]: [PRO-30e] 상세안 사용자 승인([ADR-60])으로 E1 종료.
- 2026-11-03 [WO-30c-1]: [CON-30c]·[PRO-30c] 상세안 사용자 승인([ADR-59]), C 종료. Schema draft tier는 유지하며 승인 내용은 D 구현·가이드에 반영.
- 2026-11-03 [WO-30d-1]: profile-resolve/profile-data·[TOOL-37], Profile 가이드·AGENTS 진입점·기록 라우팅·예산 연결 구현. 가공 정본과 두 소비자에서 선택 소속·범위·후보 제외·철회·근거 실패·대체·배송 제외 검증. 실제 사용자 값 생성 없음. applied는 구조 적격이며 의미·규범 대조는 호출자의 reviewRequired 단계다. 가공 요약 139 tok, AGENTS 6122 tok(기존 5925 대비 +197, 도구 색인 포함).
- 2026-11-03 [WO-30b-1]·[WO-30b-2]·[WO-30b-3]: distribution-policy가 ship-manifest를 소비하여 init/adopt/update 역할 판정을 통합한다. init은 별도 깨끗한 원본(--source) 대조 후 적용하며 실프로필을 보존한다. adopt는 신규 골격·상류 참조 투영, update는 sync만 갱신하고 review/로컬 소유를 보호한다. kit에 정책 의존성을 포함하고 MIGRATION·카드·README를 맞췄다. 실사용 하류 쓰기 없음.

- 2026-11-03 [WO-30e-2]: AGENTS·sprint 가이드 적용. 가공 사례 수기 대조16건·격리 산출물 검사12건 및 HANDOFF34/work-close71/budget25 회귀 통과. AGENTS6191tok(+69). 사용자 허용 뒤 이전 대화·답안 없는 독립 냉독1건에서 재개 조건4개 복원 통과. E2 종료.

- 2026-11-13 [WO-31a-1]: 종결 상태 집합의 정본이 adapter 한 벌이 됐다([PRO-31] ③ · [ADR-63]). 질의(로드맵 배선)·회고(GC·보관 부채)·대시보드·work-close(형제 종결 판정)가 같은 집합 객체를 읽는다. 색인 레코드에 supersededBy 가 생겼다(frontmatter superseded_by). 평면 문서의 상태 값은 바꾸지 않았다 — Superseded 문서는 여전히 0건.
- 2026-11-13 [WO-31b-1]: decision-sweep([TOOL-38]) 추가 — 결정의 affects 선언(원장 메타 행 · 제안 frontmatter)에서 선언·계보·계약·인용 경로로 후보 문서를 모아 처분 칸이 빈 표를 낸다. 읽기 전용이고 CI 체인에는 넣지 않았다. 평면에 affects 선언은 아직 0건이다.
- 2026-11-13 [WO-31c-1]: 색인이 원장 메타 행 supersedes 에서 append-only 문서의 무력화를 파생한다(파일 무수정 · supersededDerived). Upward Fetching 과 MCP 조회 결과가 무력화 문서에 표시를 붙이되 맥락에서 빼지 않는다. 원장 메타 행 파서와 펜스 제거가 ledger 한 벌이 됐다(차단 색인 · 영향 선언 · 무력화 파생 공용). 대시보드 표시는 미구현. 평면에 supersedes 선언은 0건이다.
- 2026-11-13 [WO-31d-1]: 소급 검토 절차가 가이드에 들어갔다([PRO-31] ⑤) — 정본은 project 가이드의 HISTORY 절, 포인터는 plan · plan/analytics · proposals · sprint(종료 점검 축) · 원장 회전 가이드. 회고 기록 초안의 6번 문구가 바뀌었다. AGENTS 는 무변경이라 절차의 발견 경로는 도구 색인 [TOOL-38] 한 줄과 가이드다.
- 2026-11-29 [WO-31e-1]: health 에 decision sweep 차원이 생겼다([PRO-31] ⑥ · INFO 전용) — affects 를 선언한 결정 수와 그중 검토 기록(그 결정을 인용하는 ANL)이 없고 대상이 비종결인 수. 차원 수 20 → 21(상류는 +1). 현재 값은 선언 무기입이다. [PRO-31] 의 구현 단계 a~e 가 모두 끝났다.
- 2026-11-29 [WO-32a-1]: 대기 상태 집합의 정본이 adapter 에 생겼다([PRO-32] ② · [ADR-64]) — Reserved 하나. 문서 상태는 활성 · 대기 · 종결의 셋이 된다. 색인 레코드에 startWhen · reviewBy 가 생겼다(frontmatter start_when · review_by). 아직 어떤 집계도 대기 집합을 읽지 않는다 — Reserved 문서는 0건이고, 있어도 활성으로 세어진다(단계 b 전).
- 2026-11-29 [WO-32b-1]: 로드맵 배선이 대기(Reserved)를 활성과 따로 센다([PRO-32] ②) — 반환에 waiting · waitingOnly 가 생겼고, 예약 계보만 내려오는 PHASE 는 정체가 아니라 대기만으로 나온다. 회고 정체 지표와 작업대는 WO 전용이라 그대로다. 대기 문서는 여전히 0건이다.
- 2026-11-29 [WO-32c-1]: 예약 관측이 생겼다([PRO-32] ③④⑤) — 질의의 reservations 가 예약 PLAN 마다 재검토일 지남 · 착수 판단 후보 · 질문을 내고, health 의 reservations 행(INFO)과 work-close --table 의 CLARIFY 가 그것을 쓴다. health 차원 21 → 22. WO 의 Reserved 는 범위 밖 질문으로 나온다. 예약 문서는 0건이다.
- 2026-11-29 [WO-32d-1]: Upward Fetching 과 MCP upward_fetch 의 맥락 행이 예약 필드(reserved · startWhen · reviewBy)를 싣고, CLI 가 예약된 조상 PLAN 뒤에 착수 조건을 붙인다([PRO-32] ④). 예약 문서는 맥락에 남는다. 표시는 PLAN 에만 한다.
- 2026-11-29 [WO-32e-1]: 예약이 가이드에 들어갔다([PRO-32] ⑥) — plan 가이드의 수명주기가 Draft → (Reserved →) Active 로 넓어졌고, 회고 체크리스트에 예약 재검토 행이 생겨 9행이 됐다(초안 생성기 포함). MIGRATION 에 statusMap 사용법. AGENTS 는 무변경. [PRO-32] 의 구현 단계 a~e 가 모두 끝났다.
- 2026-11-29 [WO-29a-13]: 어답터 보고로 고친 것 — 접두가 문서 자신의 ID 와 함께 배송되는 카드의 ID 를 건드리지 않는다(배송 투영은 매니페스트에서 유도) · 카드 한도는 접두를 빼고 잰다 · 대시보드 절단이 빈 스팬을 만들지 않는다 · 어답터의 테스트 카탈로그 생성 블록이 로컬에 없는 ID 만 접두한다 · TOOL-25 카드에서 상류 실측 수치를 뺐다.
- 2026-11-29 [WO-33a-1]·[WO-33b-1]: 앵커가 출처를 담는다([PRO-33] ②) — 출처 커밋 · dirty · 라벨 · 기록일. 새 클론(init) · 이식(adopt) · 시딩이 쓰고, 옛 앵커는 출처 미상으로 읽는다. 이식 적용은 배송될 파일이 출처 커밋과 다르면 거부한다(우회 플래그는 앵커에 남는다). 갱신 도구는 아직 이 필드로 판정하지 않는다 — 조상 검사는 단계 c.
- 2026-11-29 [WO-33c-1]: 갱신 도구가 커밋 관계로 판정한다([PRO-33] ③) — 앵커의 출처 커밋과 대상 ref 의 커밋을 비교해, 다운그레이드 · 갈라진 이력 · 상류에 없는 출처 · 조회 실패에서는 적용을 보류하고 파일을 바꾸지 않는다. 출처 미상·dirty 는 경고만. 정상 적용 뒤 출처가 대상 커밋으로 옮겨지고, 시딩에 ref 를 주면 그 커밋이 출처로 확정된다. main 흐름에 끼운 부분은 자동 테스트가 없다.
