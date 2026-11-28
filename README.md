# Eru — Hugo Editorial Blog Theme

`Starry Sea` 디자인 시스템(`#ECEFF8` 스태리 미스트 · `#161D36` 딥 미드나잇 · `#3747B8` 액센트, `Gowun Batang` + `Pretendard`)을 기반으로 한 개인 아카이브·블로그용 Hugo 테마입니다.

- 모든 화면이 `720px` 단일 컬럼 에디토리얼 레이아웃으로 정렬됩니다.
- 한/영 조건부 전환, 태그 필터, Git 기반 수정 이력 + Diff 비교, 프로젝트 카드, CV 페이지를 제공합니다.
- 디자인 원본은 [design-system.figcraft](design-system.figcraft)입니다.

---

## 목차

1. [Quick Start (테마를 받아서 사용하기)](#quick-start-테마를-받아서-사용하기)
2. [콘텐츠 작성 가이드](#콘텐츠-작성-가이드)
3. [수정 이력(history) 자동 생성](#수정-이력history-자동-생성)
4. [Tip: post-commit 훅](#tip-post-commit-훅)
5. [GitHub Actions로 배포하기](#github-actions로-배포하기)
6. [설정 옵션](#설정-옵션)
7. [테마 구조](#테마-구조)
8. [문제 해결](#문제-해결)

---

## Quick Start (테마를 받아서 사용하기)

### 1. 사전 요구 사항

| 도구 | 버전 | 용도 |
| --- | --- | --- |
| Hugo (extended 권장) | `v0.146.0` 이상 | 빌드 (CSS/JS 번들링 파이프라인 사용) |
| Git | 최신 | 테마 연결, 수정 이력 추출 |
| Python | 3.8+ | `sync_git_revisions.py` (표준 라이브러리만 사용) |

### 2. 새 사이트 만들고 테마 연결

```bash
hugo new site my-blog
cd my-blog
git init -b main

# 테마를 서브모듈로 추가 (URL은 실제 저장소로 교체)
git submodule add https://github.com/<your-id>/Eru.git themes/Eru
```

> 테마 저장소를 로컬에서 직접 개발 중이라면 `themesDir = '..'` 로 상위 폴더의 `Eru`를 참조할 수 있습니다.

### 3. `hugo.toml` 작성

기본 메뉴(`Thoughts`, `Study`, `Projects`, `CV & Certs`), `KO`/`EN` 언어 설정, `[taxonomies]`, `[outputs]`, `[imaging]`(WebP q82), `[minify]`, `[markup]`(코드 하이라이팅 `github-dark`), `enableGitInfo`, `ignoreFiles`는 테마의 [hugo.toml](hugo.toml)에 모두 포함되어 있으므로, 사이트에서는 아래 최소 설정만 작성하면 됩니다.

```toml
baseURL = 'https://<your-id>.github.io/<repo>/'
title = 'My Log'
theme = 'Eru'
defaultContentLanguage = 'ko'

[params]
  github = 'https://github.com/<your-id>'   # 푸터 GitHub 링크 (생략하면 숨김)
  # description = '사이트 기본 설명'          # <meta description> 기본값
  # disableRevisionCompare = true            # Diff 비교 모달 끄기 (읽기 전용 목록만)

# 본문에서 LaTeX 수식($...$, $$...$$)을 쓰는 경우에만 추가 (Hugo 구조상 테마에서 미상속)
[markup.goldmark.extensions.passthrough]
  enable = true
  [markup.goldmark.extensions.passthrough.delimiters]
    block = [['\[', '\]'], ['$$', '$$']]
    inline = [['\(', '\)'], ['$', '$']]
```

### 4. 콘텐츠 시작하기

가장 빠른 방법은 테마에 포함된 샘플 [exampleSite/](exampleSite)를 복사한 뒤 수정하는 것입니다.

```bash
cp -R themes/Eru/exampleSite/content/. content/
cp -R themes/Eru/exampleSite/static/. static/      # 샘플 이미지/PDF (필요 시)
```

처음부터 만든다면 archetype을 사용합니다.

```bash
hugo new study/my-first-post.md          # 글 (draft: true 로 생성)
hugo new projects/my-project.md          # 프로젝트 카드
```

### 5. 수정 이력 생성 & 실행

글을 커밋한 뒤 이력을 추출하고 서버를 실행합니다.

```bash
git add . && git commit -m "feat: add first post"

python3 themes/Eru/scripts/sync_git_revisions.py   # data/revisions.json 생성
hugo server                                        # http://localhost:1313
```

실질적인 본문 수정 이력이 **2건 이상**인 글에만 상단 `수정 이력 N건 ▾` 버튼이 표시되며, 커밋 항목을 클릭하면 Diff 비교 모달이 열립니다. (단일 이력 글은 비교 대상이 없으므로 버튼이 자동으로 숨겨집니다.)

### 6. 빌드

```bash
hugo --gc --minify        # 결과물: public/
```

---

## 콘텐츠 작성 가이드

```text
content/
├── _index.md / _index.en.md              # 홈 (본문이 중앙 문구로 표시)
├── thoughts/                             # 섹션: 글 목록 + 태그 필터
│   ├── _index.md / _index.en.md
│   └── some-post.md
├── study/
│   ├── _index.md / _index.en.md
│   ├── my-post.md                        # 국문
│   └── my-post.en.md                     # 영문 (있을 때만 KO|EN 토글 노출)
├── projects/
│   ├── _index.md / _index.en.md          # title 만 작성
│   └── my-project.md / my-project.en.md  # 프로젝트 1개 = 파일 1개
└── cv/
    ├── _index.md / _index.en.md          # 제목, 부제, PDF 경로
    ├── skills.md                         # 한/영 공통 (skills.en.md 불필요)
    ├── experience.md / .en.md
    ├── education.md / .en.md
    └── certification.md / .en.md
```

> 섹션 목록(`/study/` ↔ `/en/study/`)에서도 `KO | EN` 토글을 쓰려면 `_index.md`와 `_index.en.md`가 쌍으로 있어야 합니다 (Hugo가 번역본으로 인식).

### 글 (thoughts / study)

```yaml
---
title: "글 제목"
date: 2026-11-27
author: "Eru"            # 있으면 'by Eru' 표시
summary: "목록/메타 설명에 쓰이는 요약"
tags: ["Design", "Typography"]
cover:                   # 선택: 상단 히어로 이미지 (720×320)
  image: "/images/hero.png"
  alt: "대체 텍스트"
  caption: "▲ 캡션"
---
```

- 평면 글(`content/study/post.md`)뿐 아니라 중첩 하위 섹션 및 **Leaf Page Bundle**(`content/study/mcu/01-topic/index.md` + 번들 이미지)도 동일하게 지원합니다.
- 본문의 `H2` / `H3` / `H4` 제목은 좌측 액센트 바·구분선으로 시각적 위계가 강조되며, `> **DESIGN TIP**` 형태 인용문은 콜아웃 박스로 렌더링됩니다.
- **이미지 자동 최적화**: 페이지 번들의 래스터 이미지(`png`/`jpg`/`webp`) 중 폭 `1440px` 초과 이미지는 빌드 시 자동으로 `1440px` WebP(q82)로 리사이즈되며, 첫 이미지는 `fetchpriority="high"`, 나머지는 `loading="lazy"`와 `width`/`height`가 자동 부여됩니다. (`svg`, 애니메이션 `gif`는 원본 유지)
- ` ```mermaid ` 코드 블록은 Mermaid v12로, `$...$` / `$$...$$` 수식은 KaTeX(`<head>` 조건부 CSS + deferred JS)로 해당 페이지에서만 조건부 렌더링됩니다.
- `.en.md` 번역본이 있는 글에만 `KO | EN` 토글이 나타나고, 새로고침 없이 본문·헤더·푸터가 함께 전환됩니다.

### 프로젝트 (`content/projects/<name>.md`)

```yaml
---
title: "프로젝트 이름"
weight: 10               # 카드 순서 (작을수록 먼저)
status: "Active"         # Active | Archived
github: "https://github.com/..."
live: "https://..."      # 선택: Live ↗
demo: ""                 # 선택: Demo ↗
description: "카드 설명 (생략 시 본문 요약 사용)"
tags: ["Hugo", "Design"]
---
```

본문을 작성하면 카드에 `Case Study →` 링크가 자동으로 연결되고, 비워 두면 카드만 표시됩니다.

### CV (`content/cv/`)

- `_index.md`: `title`, `subtitle`, `pdf: "/files/eru-cv-ko.pdf"` (지정 시 `download` 링크, 없으면 브라우저 인쇄 fallback)
- `skills.md`: `items: [Go, Python, ...]`
- `experience.md`: `items: [{ period, role, company, description }]`
- `education.md`: `items: [{ period, degree, description }]`
- `certification.md`: `items: [{ name, date, url }]` (`url`이 있으면 `Credential ↗` 링크)
- 섹션 표시 순서는 Experience → Education → Certifications로 고정입니다.
- 하위 파일이 `/cv/skills/` 같은 독립 페이지로 생성되지 않도록 `_index.md`에 아래 `cascade`를 넣습니다.

```yaml
cascade:
  - target:
      kind: page
    build:
      render: never
      list: local
```

---

## 수정 이력(history) 자동 생성

Front Matter에 `history:`를 직접 쓰지 않아도, 스크립트가 Git 커밋 이력과 커밋 시점의 본문 스냅샷을 추출합니다.

- **모든 콘텐츠 구조 지원**: 평면 글(`content/study/*.md`), 중첩 하위 섹션, Leaf Page Bundle(`.../index.md`), YAML(`---`)·TOML(`+++`)·JSON(`{...}`) Front Matter, 커밋된 이동(`--follow`) 및 미커밋 작업 트리 이동까지 모두 추적합니다. (`_index*.md`, `content/cv/*` 데이터 파일 자동 제외)
- **사소한 변경 자동 무시**: 개행·빈 줄 변경, `CRLF`/`LF` 변환, 줄 끝 공백/들여쓰기, Front Matter만 수정된 커밋은 본문 변화가 없는 것으로 간주해 이력에서 자동으로 제외합니다.

```bash
# 사이트 루트에서 실행 (현재 디렉터리를 사이트 루트로 간주)
python3 themes/Eru/scripts/sync_git_revisions.py                 # data/revisions.json 생성 (권장)
python3 themes/Eru/scripts/sync_git_revisions.py --max-commits 20
python3 themes/Eru/scripts/sync_git_revisions.py --include-trivial
python3 themes/Eru/scripts/sync_git_revisions.py --install-hook  # post-commit 훅 설치
python3 themes/Eru/scripts/sync_git_revisions.py --front-matter content/study/my-post.md
```

| 옵션 | 설명 |
| --- | --- |
| *(없음)* | 실질적 본문 변경 커밋만 필터링해 `data/revisions.json`에 기록 |
| `--include-trivial` | 공백·개행·Front Matter 변경 커밋까지 필터링 없이 모두 포함 |
| `--max-commits N` | 필터링 후 글당 최근 N개 커밋만 유지 |
| `--install-hook` | `.git/hooks/post-commit`에 자동 실행 추가 (심볼릭 링크 경로 유지, 중복 방지) |
| `--front-matter [파일…]` | `data/revisions.json` 대신 해당 글 Front Matter(YAML/TOML)에 직접 갱신 |

테마의 이력 조회 우선순위: **`data/revisions.json` → Front Matter `history:`**.
수정 이력이 **2건 이상**인 글에만 버튼과 비교 모달이 표시됩니다.

> `paths` 인자는 `--front-matter`와 함께 쓰세요. 단독으로 지정하면 `revisions.json`이 해당 파일만 담도록 덮어써집니다.

---

## Tip: post-commit 훅

### 설치

```bash
python3 themes/Eru/scripts/sync_git_revisions.py --install-hook
```

생성되는 훅(`.git/hooks/post-commit`):

```sh
#!/usr/bin/env sh
python3 "themes/Eru/scripts/sync_git_revisions.py" >/dev/null 2>&1 || true
```

### 알아두면 좋은 점

1. **훅은 커밋 "후"에 실행됩니다.** 방금 만든 커밋은 `data/revisions.json`에 반영되지만, 그 파일 자체는 커밋에 포함되지 않아 항상 `modified` 상태가 됩니다.
   - **권장 ①**: `data/revisions.json`을 `.gitignore`에 추가하고, 배포는 [GitHub Actions](#github-actions로-배포하기)에서 생성합니다. (로컬 `hugo server`용으로만 훅 사용)
   - **권장 ②**: 파일을 커밋해서 배포하려면 `git add data/revisions.json && git commit -m "chore: sync revisions"`를 이어서 실행하세요. 이 커밋은 글 파일을 건드리지 않으므로 글의 수정 이력이 늘어나지 않습니다.
2. **사이트 루트에서 커밋하세요.** 스크립트는 현재 디렉터리를 사이트 루트로 사용합니다. Hugo 사이트가 Git 저장소의 하위 폴더라면 훅의 경로를 `cd <site> && python3 ...` 형태로 수정하세요.
3. **`git commit --amend`, `rebase`, `cherry-pick`도 훅을 트리거**합니다. 실패해도 `|| true`로 커밋은 막지 않습니다.
4. **훅을 끄려면** `.git/hooks/post-commit`에서 해당 줄을 지우세요. 훅은 저장소에 공유되지 않으므로 협업 시 각자 `--install-hook`을 실행하거나 CI에서 생성하세요.
5. **신규 글이나 본문 수정이 1회 이하인 글**은 비교 대상이 없으므로 `수정 이력` 버튼이 표시되지 않습니다. 본문을 수정해 2번째 커밋이 생기면 자동으로 나타납니다.

---

## GitHub Actions로 배포하기

핵심은 **전체 Git 이력을 가져오는 것**(`fetch-depth: 0`)입니다. shallow clone이면 모든 글이 `1 revision`으로만 보입니다.

### 1. 저장소 설정

`Settings → Pages → Build and deployment → Source` 를 **GitHub Actions**로 설정합니다.

### 2. 워크플로 파일: `.github/workflows/deploy.yml`

```yaml
name: Deploy Hugo site to Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

defaults:
  run:
    shell: bash

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout (full history + theme submodule)
        uses: actions/checkout@v4
        with:
          fetch-depth: 0          # 수정 이력/enableGitInfo에 필수
          submodules: recursive   # themes/Eru 서브모듈

      - name: Setup Hugo
        uses: peaceiris/actions-hugo@v3
        with:
          hugo-version: 'latest'
          extended: true

      - name: Setup Python
        uses: actions/setup-python@v5
        with:
          python-version: '3.x'

      - name: Generate revision history
        run: python3 themes/Eru/scripts/sync_git_revisions.py

      - name: Setup Pages
        id: pages
        uses: actions/configure-pages@v5

      - name: Build
        run: hugo --gc --minify --baseURL "${{ steps.pages.outputs.base_url }}/"

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: ./public

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

### 3. 체크리스트

- 서브모듈 대신 테마를 복사해 둔 경우 `submodules` 줄은 빼고, 스크립트 경로를 실제 위치에 맞추세요.
- CI에서 `data/revisions.json`을 생성하므로 `.gitignore`에 추가해도 됩니다.
- 커스텀 도메인이면 `--baseURL` 대신 `hugo.toml`의 `baseURL`을 그대로 사용하세요.
- **공개 범위 주의**: 비교 모달은 과거 본문 스냅샷을 페이지에 포함합니다. 지난 버전을 공개하고 싶지 않다면 `disableRevisionCompare = true`로 목록만 노출하세요.

---

## 설정 옵션

| 위치 | 키 | 설명 |
| --- | --- | --- |
| `hugo.toml` `[params]` | `github` | 푸터 GitHub 링크 |
| | `description` | 페이지 설명이 없을 때 쓰는 기본 `<meta description>` |
| | `disableRevisionCompare` | `true`면 Diff 비교 모달 비활성화 (목록은 읽기 전용) |
| 글 Front Matter | `cover.{image,alt,caption}` | 히어로 이미지 (`og:image`로도 사용) |
| | `author`, `summary`, `tags` | 메타 정보 / 목록 요약 / 태그 필터 |
| 프로젝트 | `status`, `github`, `live`, `demo`, `case_study`, `weight` | 카드 정보 |
| CV `_index` | `subtitle`, `pdf` | 부제 / PDF 다운로드 경로 |

i18n 문구(`i18n/ko.toml`, `i18n/en.toml`)에서 수정 이력 라벨과 빈 목록 문구를 바꿀 수 있습니다.

---

## 테마 구조

```text
Eru/
├── hugo.toml          테마 기본 설정 (메뉴, 언어, 이미지/미니파이, 코드 하이라이트 등)
├── archetypes/        default.md(글), projects.md(프로젝트)
├── assets/
│   ├── css/           tokens → base → layout → pages (main.css가 import)
│   └── js/            main.js + modules/{filter,lang,history,diff}.js
├── i18n/              ko.toml, en.toml
├── layouts/
│   ├── baseof.html, home.html, page.html, section.html, taxonomy.html, term.html
│   ├── cv/list.html, projects/list.html
│   ├── _markup/       render-image.html, render-codeblock-mermaid.html, render-passthrough.html
│   └── _partials/     head, header, footer, lang-toggle, filter-bar, post-row,
│                      project-card, tag-counts, revisions, history-popover, history-compare, logo
├── scripts/           sync_git_revisions.py
├── static/            favicon.ico
├── exampleSite/       샘플 콘텐츠(content/), 정적 파일(static/), 샘플 revisions.json(data/)
└── design-system.figcraft   디자인 원본
```

- **디자인 토큰**: [assets/css/tokens.css](assets/css/tokens.css)의 CSS 변수(`--color-*`, `--font-*`, `--w-content: 720px`)만 바꾸면 전체 테마 색상이 바뀝니다.
- **JS 동작**: 태그 필터(URL `?tag=` 동기화), 언어 전환(헤더·본문·푸터 교체 + 프리페치), 수정 이력 팝오버/비교 모달(ESC·포커스 복귀 지원).

---

## 문제 해결

| 증상 | 원인 / 해결 |
| --- | --- |
| 수정 이력 버튼이 안 보임 | 실질적 본문 커밋이 2회 미만이거나(개행·공백·메타 수정은 자동 제외), `revisions.json`을 생성하지 않았거나, CI에서 `fetch-depth: 0`이 빠짐 |
| 비교 모달이 안 열림 | `disableRevisionCompare = true`로 설정되어 있음 |
| 수식 내 밑줄(`_`)이 기울임으로 깨짐 | 사이트 `hugo.toml`에 `[markup.goldmark.extensions.passthrough]` 블록 추가 |
| `KO \| EN` 토글이 없음 | 번역본(`.en.md`)이 없거나, 섹션 목록이면 `_index.en.md`가 없음 |
| CV 하위 파일이 독립 페이지로 생성됨 | `cv/_index.md`에 `cascade`(위 참고) 누락 |
| 메뉴 링크가 비어 있음 | `hugo.toml`의 `pageRef` 경로에 해당 `_index.md`가 없음 |
| 푸터에 GitHub 링크가 없음 | `[params] github`를 설정하지 않음 |
