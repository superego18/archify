# Fork 통합 이력

## 관리 원칙

- 원본 안정판 `upstream/main`을 `dev_chanju` 계열 작업 브랜치에 merge한다. 기존 커밋은 재작성하지 않는다.
- 원본 SHA, 개인 기능 기준 SHA, 이식 변경 이유와 커밋, 검증 대상 SHA·환경·결과, 설치 반영·복귀 지점을 연결한다.
- 검증하지 않은 결과를 통과로 기록하지 않는다. 원문 로그는 로컬 증거 폴더에 보관하고 영구 이력에는 검증 명령·요약·대상 SHA를 기록한다.
- 설치 상태의 기준은 ai-config gitlink와 설치 링크다. 검증된 통합 브랜치가 곧 설치된 버전은 아니다.

## 2026-11-27 — 미커밋 Lifecycle 라벨 가림 수정 이식

- 기존 `fix/lifecycle-label-occlusion` 워크트리의 미커밋 파일 5개를 `de10128c`로 보존했다. 개인 기준 `3b2bff61`에서 작업하던 변경이며 이전 안정판 이식에는 포함되지 않았다.
- 안정판 fork 기준 `f77aedb3`를 merge한 검증 소스는 `08e6e81e`다. 원본 main은 여전히 `d6b0f71f25a3337ed2fcd09c973cacf67be7baba`임을 실제 원격 조회로 확인했다.
- 원본의 `placeLabelsWithOutsideReturn` 경로 배치를 유지한 뒤 fork 라벨 보정을 적용했다. showcase 라벨·배경이 skip/self-loop 전환선을 가리면 위치를 옮기거나 품질 오류로 검출한다. standard 프로필과 의도적인 다중 병렬선의 inline 라벨 호환성은 유지한다.
- 기존 설치 ZIP에 같은 새 브라우저 회귀를 실행하면 가려진 선을 검출하지 못해 기대한 오류 종료 코드 1 대신 0을 반환하며 실패했다. 후보 소스에서는 같은 회귀가 통과했다.
- 공식 Node 22 / pnpm 12.21.0, macOS 실제 Chrome: 관련 Node 56 통과, 브라우저 6 통과, 패키지·finalize 42 통과 / 2 skip / 실패 0. `pnpm run test:generated` 통과, `scripts/build-zip.sh`로 ZIP 재생성. 변경 범위 공백 검사 통과.
- 실행: `node scripts/run-tests.mjs --require-files test/lifecycle-layout.test.mjs test/lifecycle-junction.test.mjs test/fork-variants.test.mjs test/core-smoke.test.mjs`; 패키지 검사는 `test/release-package-gates.test.mjs test/finalize-browser-lifecycle.test.mjs`; 브라우저 검사는 `test/fork-lifecycle-label-clearance-browser.test.mjs test/graphic-quality-browser.test.mjs test/lifecycle-note-contrast-browser.test.mjs`를 단일 worker로 실행했다.
- 전체 root·Code Analysis·Windows는 이번 국소 수정에서 다시 실행하지 않았다. 원격 CI 미실행과 로컬 검증은 구분한다. 원문 로그는 ai-config의 `.local/evidence/archify/lifecycle-label-clearance-20261127/`에 보관한다.

## 2026-11-27 — 안정판 이식

검증 완료 시점 기록: 이식·독립 검토·최종 전체 검사 완료. 이 검증 시점에는 설치 변경·원격 push를 하지 않았다. 이후 배포·설치 상태는 ai-config gitlink와 실제 설치 링크로 확인한다.

- 사용자 결정: 앞으로 안정판 main으로 통합. 종전 upstream/dev 정기 병합 규칙을 변경한다.
- 개인 기준·복귀 지점: `3b2bff6131836d0da056b25e8e53aa2452d36a7b`.
- 원본 기준: `d6b0f71f25a3337ed2fcd09c973cacf67be7baba` (main, v3.3.2 릴리스 계열).
- 공통 조상: `744d8e10bda445ef1aebbf63d72ceca7445b069b`.
- 검증 코드 커밋: `e768a22c6c840779578cd717651d129dfb48b3b9` (원본 안정판과 개인 기준을 모두 부모로 보존한 merge commit).
- 브랜치: `integration/upstream-main-port`; 실제 설치를 연결한 ai-config 서브모듈 체크아웃은 보존한다.

### 개인 기능 대응

| 기능 | 기존 변경 | 이식 방침 | 검증 근거 | 이식 커밋 | 검증 상태·대상 SHA |
| --- | --- | --- | --- | --- | --- |
| Workflow 여백 검토 | 6d54898e | 원본 여백 안내와 함께 보존, 복수 안내 추가 | workflow-spacing 및 복수 안내 회귀 | e768a22c | 통과 · e768a22c |
| 그래픽 품질 | 61587f0e, 1e3444f1 | 최신 browser-check에 결합, 비기본 조합도 검사 | graphic-quality 및 browser 회귀 | e768a22c | 통과 · e768a22c |
| 양방향 연결 | a6570a32 | 원본의 동적 marker·크기·변경 표시와 결합 | fork-bidirectional | e768a22c | 통과 · e768a22c |
| 노드 설명 | 4dc7e6c0 | note·원본 explanation 모두 보존, 동일 문장은 중복 표시 방지 | fork-node-note | e768a22c | 통과 · e768a22c |
| 경계 설명 | 805eb058 | 클릭·키보드 조작과 구성 선택 호환 유지 | fork-boundary-note | e768a22c | 통과 · e768a22c |
| Facets | 89a4fa94 | 줄무늬·범례·Passport 유지 | fork-facets | e768a22c | 통과 · e768a22c |
| Variants | 46e8cef5, 93e0e0de, 886ef4f6, a2be90d7, a55d3038, b7c59024 | 고정 배치 보존, 자동 배치는 조합별 노드·선·경계·캔버스 함께 적용 | fork-variants 및 browser 회귀 | e768a22c | 통과 · e768a22c |
| 단축키 | a10b1c35, 63c4c334 | opt-out·shadow DOM 입력 보호 유지 | fork-shortcuts | e768a22c | 통과 · e768a22c |
| 이미지·아이콘 슬롯 | 45fde4ac, af5826c9, 1e3444f1 | 최신 카드·드릴다운·변경 배지와 결합 | fork-node-image | e768a22c | 통과 · e768a22c |
| 추가 sigils | 249b659d, 6eba5982, 3aeb9f6a, 921087bc, f980cb54, 4a996283 | 개인 glyph·선 굵기·라이선스 유지 | fork-node-image | e768a22c | 통과 · e768a22c |
| 글자 크기 | 53caba96 | 원본 맞춤 로직과 공통 측정 사용 | fork-text-size | e768a22c | 통과 · e768a22c |
| 철회한 notation toggle | 474c3817, 5607badc | 철회 상태 유지, 복구하지 않음 | 최종 기능 목록 정적 검토 | e768a22c | 철회 유지 확인 · e768a22c |
| 병합·배포 생성물 | 3bf7c30f, c6f74b09, adf2c094, ade07768, 3b2bff61 | 역사 보존, 최신 소스에서 생성물 재생성 | generated·ZIP 검사 | e768a22c | 통과 · e768a22c |

### 검증 및 설치

| 대상 | 환경 | 결과 | 근거 |
| --- | --- | --- | --- |
| 기존 개인 기준 `3b2bff61` | macOS, Node 24.21.0 | 47개 통과, 실패·skip 0 | 아래 기준 검사, `/tmp/archify-port-baseline.log` |
| 이식본 실제 Chrome | 공식 Node 22.23.5, pnpm 12.21.0 | 59 통과, 실패·skip 0 | `archify-port-browser-final.log` |
| Code Analysis 전체 | 위 Node + Go 1.27.4, Rust/Cargo 1.100.0 | 900 통과, 30 skip, 실패 0 | `archify-port-code-analysis-final.log` |
| 최종 소스 self-bootstrap | 공식 Node 22.23.5 | 1 통과, 실패·skip 0 | `archify-port-self-final.log` |
| 예제·갤러리·Viewer·validators·golden·release identity·ZIP | 공식 Node 22.23.5 / zlib 1.3.1-e00f703 | 통과 | `archify-port-build-final.log` |
| 비교·갤러리·guide/start·XML·offline 생성물 | 공식 Node 22.23.5 | 61 통과, 실패·skip 0 | `archify-port-generated-artifacts-final.log` |
| README showcase·offline | 위 Node + ffmpeg 9.0(격리 도구) | 20 통과, Windows 전용 1 skip, 실패 0 | `archify-port-readme-showcase-final.log` |
| 전체 root | 공식 Node 22.23.5 | 4,139 통과, 200 skip, 실패 0 (총 4,339) | `archify-port-root-complete.log` |
| Skill 검사 | agnix 0.61.0 | 오류 0, 경고 4, info 4 | `archify-port-agnix-final.log` |
| 원본 main 대비 전체 변경 비밀값 검사 | gitleaks (stdin, redact) | 발견 0 | `archify-port-secrets-full.log` |

기준 검사: `node --test test/fork-bidirectional.test.mjs test/fork-node-note.test.mjs test/fork-boundary-note.test.mjs test/fork-facets.test.mjs test/fork-variants.test.mjs test/fork-shortcuts.test.mjs test/fork-node-image.test.mjs test/fork-text-size.test.mjs test/workflow-spacing.test.mjs`.

검증 완료 당시 설치는 개인 기준 커밋을 유지했다. 검증 대상 코드는 위 통합 커밋과 동일하다. 이 문서의 후속 커밋은 SHA·검증 기록만 갱신하며 런타임·생성물을 바꾸지 않는다.

### 이식 과정의 판단과 회귀

- 병합과 개인 기능 이식을 같은 코드 커밋으로 기록한다. 소스·Viewer·ZIP이 서로 불일치하는 중간 상태를 배포 가능한 커밋으로 만들지 않기 위함이다. 기능별 이전 커밋 대응은 위 표로 추적한다. 검증 SHA 기록은 별도 문서 커밋으로 남긴다.
- 독립 검토에서 혼합 선 굵기의 시작 화살촉 공유, 조합별 범례 위치, 비기본 노드 목록·검색 누락을 재현하고 회귀로 고쳤다.
- 후속 변경에서 발견한 일반 문서 Finder의 이전 allowedIds 제한 잔류, 비확장 문서의 API 키 변경도 고쳤다. refresh/refreshLegend는 variants 문서에서만 노출한다.
- 원본이 이미 Workflow 여백을 정렬하는 동작은 유지한다. 과거 비대칭 artifact 검출은 별도 legacy 회귀 입력으로 보존한다.
- 병렬 실제 Chrome 검사에서 hosted iframe Tab 초점 1건이 실패했다. 단독 재현과 최종 단일 worker의 59개 전체에서는 통과했다. 확정되지 않은 원인을 코드 결함으로 단정하지 않는다.
- 최종 전 root 실행은 4,339개 중 4,137 통과·200 skip·2 실패였다. 실패는 비교 HTML과 README motion proof의 생성물 갱신 누락이다. 권위 입력에서 두 생성물을 재생성하고 관련 검사 후 전체를 다시 실행해 4,139 통과·200 skip·실패 0을 확인했다. 이 중간 실패 로그도 최종 결과와 구분해 보존한다.
- Code Analysis 전체 결과는 분석기 소스가 동일하여 재사용하고, Viewer 및 렌더러 변경 후 self-bootstrap을 최종 소스로 재검증했다. Windows 실행·미실행 브라우저 범위는 통과로 표기하지 않는다.

### 생성 순서와 별도 관리 산출물

1. Viewer를 생성하고 공식 render:examples(20개)를 실행한다.
2. `examples/web-app.html`의 SVG·스타일은 보존하고 실행 스크립트 두 블록만 최신 authoritative template에서 기계적으로 교체한다. 양쪽의 `<script>` 목록 중 `Sample Web App`/`[PROJECT NAME]` 및 JSON 데이터 블록을 제외한 개수가 정확히 2인지, 원래 블록이 각각 한 번만 존재하는지 검사한 뒤 교체했다.
3. 갤러리(16개 artifact, 144 checks)를 공식 builder로 생성한다. 아래 별도 비교 예제도 생성한다.
4. `node scripts/build-readme-showcase.mjs`로 실제 54프레임·5.4초 GIF와 receipt를 생성한다. 기존 해시만 편집하지 않는다.
5. generated/golden 검사 후 공식 Node 22/zlib로 `bash scripts/build-zip.sh`를 실행한다.

```sh
node archify/bin/archify.mjs compare architecture \
  archify/examples/checkout-platform.base.architecture.json \
  archify/examples/checkout-platform.head.architecture.json \
  examples/checkout-platform-delta.html \
  --receipt examples/checkout-platform-delta.receipt.json \
  --quality showcase --json
```

ZIP SHA256: `1257ef17edba429735d4090439ae61f9aa44b32dc1b002e650b3a57a8b7ec2ab`.
README GIF SHA256: `3b3a6d867fe0785238653dc518e453db6e18b96a8b61acfe2bed857a668a91b3`.

### 검토·환경·증거 보존

- 실제 Chrome 회귀와 별도로 좁은 화면·1440×900 캡처를 직접 확인했다. 접은 패널에서는 모든 노드·연결·범례가 보인다. 작은 화면에서 펼친 floating 패널이 노드를 가리는 기존 UI 제한은 유지했다.
- Go·Rust·ffmpeg는 임시 격리 도구로 준비했고 시스템 PATH·설치본 설정은 변경하지 않았다.
- 공백 검사의 main 대비 유일한 fork 진단은 이전 개인 기준에도 있던 `fork/sigils.mjs` EOF 빈 줄이다. 원본 vendor/fixture의 기존 공백 진단도 범위 밖으로 보존했다. 신규 공백 진단을 추가하지 않았다.
- 로컬 원문 로그·캡처는 `/Users/chanj/dev/personal/ai-config/.local/evidence/archify/upstream-main-port-20261127/`에 보관한다. 임시 워크트리 정리 시 19개 파일의 SHA256 동일성을 확인해 이동했다. 이 폴더는 원격 저장소에 포함하지 않는다. 영구 기록은 본 문서의 SHA·명령·결과다.


<details>
<summary>검증 명령과 특수 예제의 재생성 코드</summary>

아래 명령은 저장소 루트에서 실행한다. 공식 Node 22.23.5와 pnpm 12.21.0을 사용했고 Go/Rust/ffmpeg는 위에 기록한 격리 도구를 PATH에 추가했다.

```sh
node scripts/run-tests.mjs
pnpm --dir archify/modules/code-analysis test
(cd archify/modules/code-analysis && node --test test/extract-self.test.mjs)
pnpm run test:generated
node scripts/run-tests.mjs --require-files test/readme-showcase.test.mjs test/offline-self-containment.test.mjs
ARCHIFY_CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node scripts/run-browser-tests.mjs --concurrency=1 test/focus-browser.test.mjs test/finder-browser.test.mjs test/semantic-lens-browser.test.mjs test/bottom-node-index-browser.test.mjs test/node-index-route-browser.test.mjs test/fork-variants-browser.test.mjs test/graphic-quality-browser.test.mjs test/explainer-browser.test.mjs
```

Node 실행은 `npx -y -p node@22 -p pnpm@12.21.0 -c '<명령>'`으로 격리했다. Code Analysis의 추가 환경은 `PATH=/tmp/archify-port-tools/go/bin:/tmp/archify-port-tools/cargo/bin:$PATH`, `RUSTUP_HOME=/tmp/archify-port-tools/rustup`, `CARGO_HOME=/tmp/archify-port-tools/cargo`였다. 이 임시 경로가 없는 컴퓨터에서는 해당 버전 도구를 별도로 준비해야 한다.

다음은 web-app 특수 예제에서 실제 사용한 것과 같은 치환 조건이다. SVG·스타일·JSON 데이터는 교체하지 않는다. 최종 파일에서 실행 스크립트 2개가 template와 완전히 같음을 별도 실행해 확인했다.

```python
from pathlib import Path
import re

page = Path('examples/web-app.html')
template = Path('archify/assets/template.html')
original = page.read_text()

def runtime_blocks(text, project_token):
    return [block for block in re.findall(r'<script\b[^>]*>[\s\S]*?</script>', text)
            if project_token not in block and 'type="application/json"' not in block]

old = runtime_blocks(original, 'Sample Web App')
new = runtime_blocks(template.read_text(), '[PROJECT NAME]')
assert len(old) == len(new) == 2
assert all(original.count(block) == 1 for block in old)
result = original
for before, after in zip(old, new):
    result = result.replace(before, after, 1)
page.write_text(result)
```

</details>
