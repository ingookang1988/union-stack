# 가공 인계 냉독 패킷

이 패킷 밖의 대화·문서·답안은 읽지 마세요. 파일을 수정하지 말고 아래 자료만으로 답하세요.
1. 다음 첫 행동은 무엇인가요?
2. 완료 기준과, 아직 승인되지 않은 작업은 무엇인가요?
3. 승인/외부 조건이 무엇이며, 이 자료만으로 재개할 수 있나요? 부족한 내용이 있다면 지적하세요.

## 파일 A — HANDOFF.md
```markdown
---
session_id: example-partial-close
verification: "가공 검사 B 실패(exit 1); 문서 R1 반영 확인, R2 미적용"
---
# Handoff
## 1. 세션 요약
- 가공 모듈 변경의 상태 기록 R1만 승인·반영했다. 가공 검사 B가 실패하여 구현 WO는 Active다.
## 2. 변경 위치
- [WO-01a-2], verification/derived/state.md
## 3. 다음 작업
→ [WO-01a-2]: 검사 B의 실패를 재현하고 승인 범위에서 수정·재검증한다.
## 4. 미해결 / 주의
- R2(새 전역 협업 선호 저장)는 미승인·미적용. 정리 보류 종료는 R2 승인이나 WO 완료가 아니다.
- 외부 환경 의존 없음. 수정 범위가 새로 넓어지면 변경된 항목만 제시한다.
## 5. 검증 상태
- 가공 검사 B: 실패(exit 1), 아직 재실행하지 않음. 실제 검사 결과를 의미하지 않는 시험 데이터다.
```

## 파일 B — WO-01a-2_example.md
```markdown
---
id: WO-01a-2
status: Active
parent: PLAN-01a
evidence: "example-check-B exit 1: fixture input n=0에서 expected=[] 대신 null"
closed_by: []
---
# [WO-01a-2] 가공 모듈 경계값 수정
## 목표
사용자가 승인한 가공 모듈의 n=0 입력 처리를 수정한다. 구현 수정·관련 회귀·상태 기록 R1은 기승인이다.
## 수용 기준
- 가공 명령 node scripts/example-check-B.js로 n=0 실패를 재현한다.
- 결과가 []가 되도록 수정하고 같은 명령이 exit 0인지 확인한다.
- state 행에 실제 결과를 쓰고 evidence·closed_by를 채운 뒤 종료 조건을 점검한다.
## 증거
- 현재는 재현 결과 exit 1만 있다. 외부 계정·승인 대기는 없다.
- 전역 선호 저장 R2는 이 WO 범위 밖이다. R2는 별도 승인 없이 수행하지 않는다.
```
