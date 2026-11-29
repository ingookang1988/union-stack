<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-30b-2
title: B2 adopt update 경계 연결과 로컬 소유 보호
status: Closed
depends_on: [WO-30b-1]
parent: PRO-30
evidence: "2026-11-03: distribution-policy 14, init 55, ship-manifest 29, adopt-apply 56, template-update 128, kit 20 통과. 전체 스위트 54개 중 52 통과(기존 비공개 fdt spike로 leakage/ref 2건 실패); 어답터 7형상 성공 바 충족(env 재검증 fail 0). rcpt:n/a — 개별 스위트·격리 팔 직접 실행, CI 영수증 생성 없음."
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-30b-2] B2 adopt update 경계 연결과 로컬 소유 보호

## 목표
[PRO-30] B2: adopt와 template-update를 승인된 배포 계약에 연결한다. 같은 금지 경계를 지키면서 경로별 신규 설치·갱신 동작을 보존한다.

## 수용 기준
- 상류 문서·공통 실제 값 신규 배송 0; review 파일 자동 덮어쓰기 0; localOwned/localForked·앵커 보호; 기존 하류 기록은 삭제 없이 보고; adopt·update·kit 회귀.
- 진입 조건: B1 완료 후 착수. 코드: adopt-apply·template-update·kit와 관련 테스트. 실사용 하류 쓰기 금지.

## 증거
- 착수·종료 시 실행 결과 또는 검토 산출물을 evidence에 기록하고 상위 축 흔적을 closed_by에 연결한다.
- depends_on은 조정용 선언이며 자동 스케줄러/잠금 해제 기능이 아니다. 실제 착수 전 upward-fetch·blast-radius와 위 승인 조건을 확인한다.

- 구현: 공통 배송 정책·깨끗한 원본 대조 init·adopt 투영·update 소유권 보호·kit 의존성 및 이행 문서 정리.
- weakening: kit 파일 수 8→9는 distribution-policy 의존성 추가에 따른 기대값 변경; 격리 다운로드 후 updater 로딩 검증 추가. 검사 완화 아님.
