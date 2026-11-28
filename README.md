# Eru — Hugo Editorial Blog Theme

`Theme: Starry Sea (Wallpaper 3)` 디자인 시스템(`#ECEFF8` 스태리 미스트 · `#161D36` 딥 미드나잇 · `#3747B8` 액센트, `Gowun Batang` + `Pretendard`)을 기반으로 한 개인 아카이브·블로그용 Hugo 테마입니다.

---

## Quick Start

### 1. 사전 요구 사항
- **Hugo** `v0.146.0` 이상 (`hugo version`)
- **Git** (수정 이력 자동 추출용)
- **Python 3** (표준 라이브러리만 사용)

### 2. 테마 연결 및 `hugo.toml` 설정

```toml
baseURL = 'https://example.org/'
title = 'Eru.log'
theme = 'Eru'

defaultContentLanguage = 'ko'
defaultContentLanguageInSubdir = false
enableGitInfo = true

[params]
  github = 'https://github.com/your-id'

[menus]
  [[menus.main]]
    name = 'Thoughts'
    pageRef = '/thoughts'
    weight = 10
  [[menus.main]]
    name = 'Study'
    pageRef = '/study'
    weight = 20
  [[menus.main]]
    name = 'Projects'
    pageRef = '/projects'
    weight = 30
  [[menus.main]]
    name = 'CV & Certs'
    pageRef = '/cv'
    weight = 40

[languages]
  [languages.ko]
    label = 'KO'
    locale = 'ko-KR'
    weight = 1
  [languages.en]
    label = 'EN'
    locale = 'en-US'
    weight = 2
```

### 3. 수정 이력(`history`) 자동 생성

Front Matter에 `history:`를 수동으로 작성할 필요 없이, 테마에 포함된 `sync_git_revisions.py`로 Git 커밋 이력을 자동 추출할 수 있습니다.

```bash
# 방법 1 (권장): data/revisions.json 자동 생성 (마크다운 본문을 깔끔하게 유지)
python3 themes/Eru/scripts/sync_git_revisions.py

# 커밋할 때마다 자동 갱신되도록 Git post-commit 훅 설치 (1회)
python3 themes/Eru/scripts/sync_git_revisions.py --install-hook

# 방법 2: 특정 글(또는 전체 글)의 Front Matter `history:` 섹션을 직접 생성/갱신
python3 themes/Eru/scripts/sync_git_revisions.py --front-matter content/study/my-post.md
```

*(상위 폴더의 `../Eru`를 쓰는 경우 경로를 `../Eru/scripts/sync_git_revisions.py`로 실행하세요.)*

- `Eru`는 `data/revisions.json`을 우선 읽고, 없을 때만 Front Matter의 `history:`를 fallback으로 사용합니다.
- 비교 모달을 끄고 읽기 전용 팝오버만 쓰고 싶다면 `hugo.toml`의 `[params]`에 `disableRevisionCompare = true`를 설정하세요.

### 4. 실행 및 빌드

```bash
hugo server
hugo --gc --minify
```

---

## 주요 기능

- **통일된 720px 에디토리얼 레이아웃**: Home, Thoughts, Study, Projects, Article, CV, Footer 모두 `720px` 기준으로 정렬
- **실시간 태그 필터 & 조건부 `KO | EN` 전환**: 번역본이 존재하는 페이지에서만 토글 노출, 헤더·본문·푸터 동시 전환
- **Revision History & Compare**: 상단 팝오버(`수정 이력 N건 ▾`)와 영문판 `Side-by-Side` / `Unified` Diff 비교 모달(`+N para` / `−M para` 색상 분리 및 `0 para` 자동 생략)
- **Projects**: `content/projects/<project>.md` 개별 파일로 카드 관리 (`weight`, `status`, `github`, `live`, `description`, `tags`; 본문 작성 시 `Case Study →` 자동 연결, `hugo new projects/<name>.md` 지원)
- **CV & Certs**: `content/cv/` 아래 `_index.md` + `skills.md`, `experience.md`(`role`, `company`), `education.md`, `certification.md`(`name`, `date`, `url`)로 섹션별 분리 관리 (`Save PDF` 전용 다운로드 지원)
- **샘플 사이트**: [exampleSite/](exampleSite/)에 전체 샘플 콘텐츠와 예시 PDF가 분리되어 있습니다.
