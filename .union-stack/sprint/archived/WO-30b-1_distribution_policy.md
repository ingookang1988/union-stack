<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-30b-1
title: B1 배포 정책 정본과 clone init 경계 적용
status: Closed
depends_on: [WO-30a-1, WO-29a-12]
parent: PRO-30
evidence: "2026-11-03: distribution-policy 14, init 55, ship-manifest 29, adopt-apply 56, template-update 128, kit 20 통과. 전체 스위트 54개 중 52 통과(기존 비공개 fdt spike로 leakage/ref 2건 실패); 어답터 7형상 성공 바 충족(env 재검증 fail 0). rcpt:n/a — 개별 스위트·격리 팔 직접 실행, CI 영수증 생성 없음."
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-30b-1] B1 배포 정책 정본과 clone init 경계 적용

## 목표
[PRO-30] B1: 승인된 [CON-30a]에 따라 배포 정책 정본과 clone/init 분류·생성 처리를 구현한다. ship-manifest를 재사용하며 상류 현재 작업 트리에서는 init --apply를 실행하지 않는다.

## 수용 기준
- 깨진 격리 사본에서 상류 기록 잔존을 먼저 재현; 정책 미분류·중복 판정 검사; 초기화 후 상류 실기록 혼입 0; 골격 생성·dry-run 쓰기 0·재실행 멱등; 관련 init·ship 회귀 통과.
- 진입 조건: [CON-30a] 상세안 승인 및 [WO-29a-12] 종료/소유·잠금 해소가 모두 필요. 코드: init·ship-manifest·배포 정책 및 테스트.

## 증거
- 착수·종료 시 실행 결과 또는 검토 산출물을 evidence에 기록하고 상위 축 흔적을 closed_by에 연결한다.
- depends_on은 조정용 선언이며 자동 스케줄러/잠금 해제 기능이 아니다. 실제 착수 전 upward-fetch·blast-radius와 위 승인 조건을 확인한다.

- 구현: 공통 배송 정책·깨끗한 원본 대조 init·adopt 투영·update 소유권 보호·kit 의존성 및 이행 문서 정리.
- weakening: kit 파일 수 8→9는 distribution-policy 의존성 추가에 따른 기대값 변경; 격리 다운로드 후 updater 로딩 검증 추가. 검사 완화 아님.
