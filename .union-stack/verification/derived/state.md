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
