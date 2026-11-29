<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-30e-2
title: E2 세션 의례 연결과 인계 검증
status: Closed
depends_on: [WO-30b-3, WO-30d-1, WO-30e-1]
parent: PRO-30
evidence: "2026-11-03: eval/session-commands/review.md 가공 사례 수기 대조16, check.js 산출물 검사12 통과. HANDOFF34/work-close71/context-budget25 회귀 통과. AGENTS6122→6191(+69), 가공 인계200tok. rcpt:n/a — 문서/격리 산출물 직접 검사; NLP 행동 실험 아님. 사용자 허용 뒤 이전 대화/답안 없는 독립 검토 1건: 재개 조건4개 복원 통과."
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-30e-2] E2 세션 의례 연결과 인계 검증

## 목표
[PRO-30] E2: 승인된 자연어 진입점과 문서 정리·후속 작업 인계를 기존 세션 의례에 연결한다.

## 수용 기준
- 컨텍스트·브리핑이 임의 규범/Profile 쓰기를 유발하지 않음; 승인된 범위 중복 확인 없음; 종료 시 미승인 정리 미적용; 다음 작업 누락 없음; 보류 시 최소 HANDOFF; 냉독 재개점 복원; 토큰 예산 측정.
- 진입 조건: B·D 완료 + E1 절차안 승인 후 착수. AGENTS와 가이드 변경은 정확한 승인/GRANT 및 Approved-by를 기록한다.

## 증거
- 착수·종료 시 실행 결과 또는 검토 산출물을 evidence에 기록하고 상위 축 흔적을 closed_by에 연결한다.
- depends_on은 조정용 선언이며 자동 스케줄러/잠금 해제 기능이 아니다. 실제 착수 전 upward-fetch·blast-radius와 위 승인 조건을 확인한다.

- [ADR-60] 승인 범위 적용. Schema 가이드 변경 커밋은 Approved-by: human-maintainer(또는 GRANT-02)를 기록한다. 실제 사용자 정보·실사용 하류 변경·커밋/푸시 없음.
- 독립 냉독 입력은 eval/session-commands/cold-read.md만 전달하며 이전 대화·답안은 제공하지 않는다. 사용자 별도 허용 후 첫 행동·완료 조건·미승인 항목·외부 조건 4개 복원을 확인했다. 결과는 같은 디렉터리 review.md에 기록.
