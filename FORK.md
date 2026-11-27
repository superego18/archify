# Fork 규칙 (superego18/archify `dev_chanju`)

이 저장소는 `tt-a1i/archify`의 fork다. 우리 기능은 `dev_chanju`에서 유지하고, `upstream/main` 안정판을 주기적으로 merge한다. 개발판 `upstream/dev`는 통합 기준으로 사용하지 않는다.

## 충돌을 줄이는 분리 구현 (필수)

upstream을 merge할 때 충돌이 나지 않도록 fork 기능은 최대한 분리해서 구현한다.

- 새 코드는 fork 전용 파일에 둔다.
  - 렌더러 로직: `archify/renderers/fork/<기능>.mjs`
  - 문서: `archify/references/fork-extensions.md`
  - 테스트: `test/fork-<기능>.test.mjs`
- upstream 파일은 **연결 지점만** 고친다. import 한 줄, 함수 호출 한 줄, 스키마 속성 한 줄 정도로 끝낸다.
  - upstream 함수 본문을 고쳐 쓰거나 옮기지 않는다. 동작을 바꿔야 하면 fork 파일에서 감싼다.
  - 스키마 속성 설명은 `"Fork extension: …"`으로 시작한다.
- 개인 확장 필드를 쓰지 않은 다이어그램은 이번에 채택한 원본 안정판과 같은 동작을 유지한다. 안정판 갱신 전 출력 바이트를 강제로 유지하지 않는다. 명시 좌표·입력 의미와 원본의 golden·package 계약을 검증한다.
- 생성 파일(`generated-validators.mjs`, viewer 산출물, `archify.zip`)은 손으로 고치지 않는다. 충돌이 나면 merge 뒤 다시 생성한다.
- 이미 upstream 위치에 둔 fork 파일: `archify/renderers/shared/graphic-quality.mjs`(전체가 fork 코드라 충돌하지 않음).

## 브랜치

- 기능은 `dev_chanju`에서 갈라진 worktree(`~/dev/personal/archify-wt/<이름>`)에서 만든다. ai-config의 서브모듈 체크아웃(실제 쓰는 스킬)에서 직접 개발하지 않는다.
- 작업 브랜치에서 `archify.zip`을 공식 Node 22로 생성하고(`scripts/build-zip.sh`) 검증을 마친다. 검증 SHA를 기록한 뒤 설치 반영 승인을 받고 `dev_chanju` 통합·ai-config 포인터 갱신을 한다. 실제 설치 체크아웃을 빌드·검증용으로 먼저 변경하지 않는다.
- `upstream/main` 갱신 여부는 주 1회와 개인 기능 통합 전에 확인한다. 이식 시작 시 원본 SHA를 고정하고 별도 worktree에서 merge·검증한다. 작업 중 기준을 자동으로 바꾸거나 rebase하지 않는다.
- 안정판 이식과 실제 설치 반영은 구분한다. 검증한 브랜치만 먼저 준비하고, 설치 교체·공유 push는 사용자 승인 범위에서 한다.
- 갱신 근거·개인 기능 대응·검증·설치 이력은 [FORK-HISTORY.md](FORK-HISTORY.md)에 기록한다. 설치 커밋의 기준은 ai-config gitlink와 실제 설치 링크다. 문서에 현재 커밋을 중복 기재하지 않는다.
