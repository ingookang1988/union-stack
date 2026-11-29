<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-30c-1
title: C 공통 Profile 상세 설계와 규칙 개정안
status: Closed
depends_on: [WO-30a-1]
parent: PRO-30
evidence: "[CON-30c] tier:draft·[PRO-30c] Proposed 작성. 수용 기준을 계약 §1~8에 대조; estimateTokens: AGENTS 추가 121, 가공 요약 57, 현행 AGENTS 5925. rcpt:n/a — 설계 문서 검토이며 구현·실험은 D로 이월. 상세안 사용자 승인 [ADR-59]."
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/contracts/CON-30c_shared_profile.md]
version: 1.0
---
# [WO-30c-1] C 공통 Profile 상세 설계와 규칙 개정안

## 목표
[PRO-30] C: 공통 Profile의 상세 데이터 계약·참조 방식과 규칙 개정안을 tier:draft 또는 PRO로 작성한다. 실제 사용자 정보는 작성하지 않는다.

## 수용 기준
- user 필수·org/team 선택; 공통 정본과 프로젝트별 예외; 명시/추론·확인/철회; 프로젝트+ID 근거 참조; 접근 실패; 규범·선호 우선순위; [PRO-03]·[ADR-11] 변경 범위; 주입 토큰 증분과 검토 가능한 diff.
- 진입 조건: A 역할·소유권 확정 후 착수. 상세 설계의 사용자 승인 후 D 구현. Profile 상세 계약 승인 전 Schema 현행 규범 수정 금지.

## 증거
- 착수·종료 시 실행 결과 또는 검토 산출물을 evidence에 기록하고 상위 축 흔적을 closed_by에 연결한다.
- depends_on은 조정용 선언이며 자동 스케줄러/잠금 해제 기능이 아니다. 실제 착수 전 upward-fetch·blast-radius와 위 승인 조건을 확인한다.
- 산출물: [CON-30c] 데이터·참조·해석·실패·검증 계약, [PRO-30c] 현행 대비 개정안과 주입 증분. 상세안 사용자 승인([ADR-59]) 후 C 종료, 적용은 [WO-30d-1]에서 수행.
