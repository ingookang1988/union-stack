<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-31b-1
title: affects 파싱 · decision-sweep 검토 표(읽기 전용) · 카드 — [PRO-31] ①② 단계 b
status: Closed
parent: PRO-31
evidence: "구현 완료(2026-11-13). rcpt:n/a — 로컬 실행: decision-sweep.test 35 · 전체 스위트 56 중 54(실패 2 = 누설·ref, 기존) · smell 38 카드 통과 · ship-manifest 배송 100 동기화. 2026-11-13 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/tools/TOOL-38_decision_sweep.md]
version: 1.0
---
# [WO-31b-1] affects 파싱 · decision-sweep 검토 표(읽기 전용) · 카드 — [PRO-31] ①② 단계 b

## 목표
[PRO-31] ①②: 결정이 건드리는 이전 문서를 표 한 장으로 모은다. 판정·수정은 하지 않는다.
- 영향 선언 읽기: 원장 메타 행(`blocks:` 와 같은 문법)과 제안 frontmatter 의 `affects:`.
- 후보 = 선언 ∪ 각 대상의 영향권([TOOL-03]) ∪ 본문 역참조. 처분 칸은 비워서 낸다.
- 사람 판정(2026-11-13, [PRO-31] §8-1·2): 역참조 기본 범위는 Schema·계약·lessons, 전체는 `--all` · 미판정 행은 미결로 남긴다.

## 수용 기준
- 성공 바([PRO-31] §6): 가공 픽스처(피봇 1 · 영향 8 = 선언 3 · 계보 2 · 계약 1 · 인용 2)에서 8건 전부를 경로별로 구분한다.
- 기본 범위 밖(Wiki · append-only) 인용은 `--all` 에서만 잡힌다. 펜스·인라인 코드 안 인용은 어느 쪽에서도 후보가 아니다.
- 한 문서 = 한 행(선언 > 계보 > 계약 > 인용) · 결정 문서 자신 제외 · 색인에 없는 선언은 표면화.
- 쓰기 0(`--out` 의 표 한 장 제외) · 차단 없음(PASS / CLARIFY) · 게이트 계약 선언 · 카드 사용 계약 충족.

## 증거
- 테스트 35건(`decision-sweep.test`): 선언 파싱 · 표 재료(성공 바 픽스처) · 판정 · 표 렌더 · 실 디렉터리 gather(쓰기 0 포함).
- 이 레포 실측(`--affects` 초안, 예시 문서 대상): 선언 2 · 계보 11 행, 미해소 1 을 표면화. 선언이 없는 결정은 CLARIFY 한 줄.
- **테스트 먼저의 한계**: 테스트를 먼저 썼으나 구현 전 실패는 "모듈 없음"으로만 확인했다. 단언별 실패를 따로 보지 않았다.
- **드러난 것**: 계보는 [TOOL-03] 정의(같은 루만 번호)를 그대로 써서, 도메인마다 번호를 따로 매기는 이 평면에서는 무관한 문서(TOOL·PRO 의 같은 번호)가 "계보"로 잡힌다. 카드 한계 절에 적었고 처분 칸에서 거르게 했다 — 정의를 바꾸는 건 [TOOL-03] 의 일이라 손대지 않았다.
- 상시 주입 증분: 도구 색인 1줄로 AGENTS 6191 → 6288 tok(+97). [PRO-31] `injects` 재신고.
- 범위 밖(다음 단계): 무력화 파생 표시·진입 맥락 경고(c) · 절차 문서화(d) · health 관측(e) · MCP 노출. 단계 a 에서 넘긴 "증류 정체가 무력화 WO 를 센다"는 여기서 판정하지 않았다 — 무력화 문서가 생기는 d 에서 본다.
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
