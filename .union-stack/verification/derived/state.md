<!-- [Wiki] 관찰된 현재 코드 구조. -->
# Observed Structure
- 2026-11-03 [WO-30a-1]: HEAD fbf6793 추적 파일 319개 인벤토리와 배포 상세안 [CON-30a](tier:draft) 작성. 그룹 누락·중복 0; 내용 투영 미정은 계약 §6에 표시. 실제 배송 정책·Profile 값은 변경하지 않음.
- (예시) 현재 코드의 실제 레이어 구성 관찰 결과.
- 2026-11-03 [WO-30e-1]: [PRO-30e] 상세안 사용자 승인([ADR-60])으로 E1 종료.
- 2026-11-03 [WO-30c-1]: [CON-30c]·[PRO-30c] 상세안 사용자 승인([ADR-59]), C 종료. Schema draft tier는 유지하며 승인 내용은 D 구현·가이드에 반영.
- 2026-11-03 [WO-30d-1]: profile-resolve/profile-data·[TOOL-37], Profile 가이드·AGENTS 진입점·기록 라우팅·예산 연결 구현. 가공 정본과 두 소비자에서 선택 소속·범위·후보 제외·철회·근거 실패·대체·배송 제외 검증. 실제 사용자 값 생성 없음. applied는 구조 적격이며 의미·규범 대조는 호출자의 reviewRequired 단계다. 가공 요약 139 tok, AGENTS 6122 tok(기존 5925 대비 +197, 도구 색인 포함).
- 2026-11-03 [WO-30b-1]·[WO-30b-2]·[WO-30b-3]: distribution-policy가 ship-manifest를 소비하여 init/adopt/update 역할 판정을 통합한다. init은 별도 깨끗한 원본(--source) 대조 후 적용하며 실프로필을 보존한다. adopt는 신규 골격·상류 참조 투영, update는 sync만 갱신하고 review/로컬 소유를 보호한다. kit에 정책 의존성을 포함하고 MIGRATION·카드·README를 맞췄다. 실사용 하류 쓰기 없음.

- 2026-11-03 [WO-30e-2]: AGENTS·sprint 가이드 적용. 가공 사례 수기 대조16건·격리 산출물 검사12건 및 HANDOFF34/work-close71/budget25 회귀 통과. AGENTS6191tok(+69). 사용자 허용 뒤 이전 대화·답안 없는 독립 냉독1건에서 재개 조건4개 복원 통과. E2 종료.
