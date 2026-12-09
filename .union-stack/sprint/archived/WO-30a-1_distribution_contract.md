<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-30a-1
title: A 파일 역할 인벤토리와 배포 계약 상세안
status: Closed
depends_on: []
parent: PRO-30
evidence: "HEAD fbf6793 git ls-files 319개 읽기 전용 분류(그룹 합계 319, 중복·미분류 0), TOOL 36개 impl 대조. [CON-30a] tier:draft 상세안 작성. rcpt:n/a — 문서 설계·읽기 전용 조사이며 실행 코드 동작 변경·제품 검사 실행 없음. 상세안 사용자 승인 및 잠금 해소는 [ADR-58]에 기록."
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/contracts/CON-30a_distribution_boundary.md]
version: 1.0
---
# [WO-30a-1] A 파일 역할 인벤토리와 배포 계약 상세안

## 목표
[PRO-30] A: 배포 대상 파일 전체를 역할·소유권·경로별 처리로 분류하고 [CON-30a] tier:draft 상세 계약을 작성한다. 코드 동작·실사용 데이터는 변경하지 않는다.

## 수용 기준
- 추적 파일 전부의 분류 또는 명시적 미정 목록; 복합 파일 처리와 스크립트 목록 재사용; 신규 clone/init과 기존 하류의 삭제 권한 차이; 검토할 실제 계약 제시.
- 진입 조건: [CON-30a] 상세안에 대한 사용자 검토까지 담당. 승인 전 B 구현 불가.

## 증거
- 2026-11-03 사용자가 다음 작업 진행과 기존 잠금 해소 승인: [CON-30a] 상세안에 따른 B 구현 착수 승인으로 기록. draft tier 자체는 에이전트가 승격하지 않는다.
- 착수·종료 시 실행 결과 또는 검토 산출물을 evidence에 기록하고 상위 축 흔적을 closed_by에 연결한다.
- depends_on은 조정용 선언이며 자동 스케줄러/잠금 해제 기능이 아니다. 실제 착수 전 upward-fetch·blast-radius와 위 승인 조건을 확인한다.
