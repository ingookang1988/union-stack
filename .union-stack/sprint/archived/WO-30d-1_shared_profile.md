<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-30d-1
title: D 공통 Profile 참조와 승인된 선호 적용
status: Closed
depends_on: [WO-30b-3, WO-30c-1]
parent: PRO-30
evidence: "2026-11-03 profile-resolve 49·query 73·context-budget 25·adopt-apply 단독 56 통과. 배송 env 팔 스위트 fail 0. 전체 55개 중 52 통과: 기존 fdt 누설/ref 2건 및 편집 중 source를 읽은 adopt 멱등성 1건; source 고정 후 adopt 재검증 통과. 새 strict 참조 위반 0. 가공 소비 요약139/800, AGENTS6122(+197). rcpt:n/a — 개별 스위트와 격리 팔 직접 실행, CI 영수증 생성 없음."
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-30d-1] D 공통 Profile 참조와 승인된 선호 적용

## 목표
[PRO-30] D: 승인된 공통 Profile 계약에 따라 로컬 참조·범위 선택·확인된 선호 적용을 구현한다. 실제 값의 작성은 별도 사용자 승인 범위로 제한한다.

## 수용 기준
- 두 격리 소비자의 공통 정본 참조; user/org/team 네 조합; 범위·철회·미확인 후보 제외; 정본/근거 접근 실패 표시; 다른 프로젝트 동명 ID 구분; 공통 값 배송 제외; 예산 준수.
- 진입 조건: B 경계 검증 완료 + C 상세안 승인 후 착수. 네트워크 서버·자동 선호 승격·실제 값 복제는 범위 밖.

## 증거
- 착수·종료 시 실행 결과 또는 검토 산출물을 evidence에 기록하고 상위 축 흔적을 closed_by에 연결한다.
- depends_on은 조정용 선언이며 자동 스케줄러/잠금 해제 기능이 아니다. 실제 착수 전 upward-fetch·blast-radius와 위 승인 조건을 확인한다.
- [ADR-59] 사용자 승인으로 구현. 실제 사용자 값 생성·실사용 하류 쓰기·커밋 없음. 가이드 Schema 변경은 커밋 시 Approved-by: human-maintainer 또는 해당 GRANT-02를 기록한다.
- 의미 검토 경계: 도구는 근거 접근·형식·scope·상태를 확인한다. applied의 reviewRequired에 따라 호출자가 확인 발언의 의미·소유권·현재 규범·org 정책을 대조한 뒤 적용한다. 자동 규범 판정기를 주장하지 않는다.
- weakening: query 경로 수 6→7은 승인된 confirmed-collaboration 분기 추가의 기대값 갱신. 초기화 사본에서 의도적으로 제거되는 공개 누설 가드의 통합검사만 존재 시 실행하며, 비공개 파일 추적·배송 경계 검사는 모든 형상에서 실행한다. 기존 kit 8→9 사유는 [WO-30b-3]에 유지.
