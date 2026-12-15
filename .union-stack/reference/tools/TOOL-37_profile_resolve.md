---
id: TOOL-37
title: profile-resolve (비공개 공통 Profile 참조·범위 해석)
kind: cli
impl: scripts/profile-resolve.js
status: Active
version: 0.1
---
# [TOOL-37] profile-resolve

## 용도
활성 user 의 공통 정본과 프로젝트 예외를 읽어 범위·주입 예산을 검사한다.

명시적 활성 user의 공통 정본과 프로젝트 예외를 읽고 확인 상태·범위·근거 접근·주입 예산을 검사한다([PRO-30c]). 읽기 전용이며 개인 값·캐시를 생성하지 않는다.

## 언제 쓰나
- 설정된 소비자의 부트스트랩, 작업 유형 변경, 철회 후 재조회.
- 격리 소비자의 공통 기본값·프로젝트 예외 검증.

## 언제 쓰지 않나
- 성향 자동 추출·승격, 사용자 자동 선택, 규범 우회.
- 공개 HANDOFF·검증 파일에 출력 저장. 결과는 비공개 값이다.
- 자연어 의미 자동 승인. applied는 구조적 적격이며 reviewRequired를 따른다.

## 호출
```bash
node scripts/profile-resolve.js --task review --json
node scripts/profile-resolve.js --root <consumer> --task implementation
node scripts/profile-resolve.test.js
```
설정은 소비자 profile의 active.local.json; 형식·절차는 profile/human 가이드. 미설정·읽기 실패는 진단과 미적용을 반환하며 독립 작업은 계속한다. summary만 최소 주입하고 적용 전 근거·확인 범위·프로젝트 규범·org 정책을 대조한다. --task가 없으면 제한된 작업 유형 선호는 제외된다.
