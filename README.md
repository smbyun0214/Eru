# Eru — Hugo Editorial Blog Theme

차분한 오프화이트(`#FAF9F6`)와 딥 네이비(`#0B2543`), `Gowun Batang` + `Noto Sans KR` 하이브리드 타이포그래피를 기반으로 한 개인 아카이브·블로그용 Hugo 테마입니다.

---

## Quick Start

### 1. 사전 요구 사항
- **Hugo** `v0.146.0` 이상 (`hugo version`으로 확인)
- **Git** (테마 연결 및 수정 이력 자동 추출용)
- **Python 3** (로컬/CI Git 이력 동기화 스크립트 실행용, 표준 라이브러리만 사용)

### 2. 새 블로그 사이트 생성 및 테마 연결

```bash
# 1) 새 Hugo 사이트 생성
hugo new site my-blog
cd my-blog
git init -b main

# 2) Eru 테마 추가 (서브모듈 또는 로컬 복사)
git submodule add <Eru-저장소-URL> themes/Eru
# 또는 상위 폴더에 Eru가 있다면 hugo.toml에서 themesDir = '..' 사용
```

### 3. `hugo.toml` 설정

```toml
baseURL = 'https://example.org/'
title = 'Eru.log'
theme = 'Eru'

defaultContentLanguage = 'ko'
defaultContentLanguageInSubdir = false
enableGitInfo = true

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

### 4. 첫 번째 글 작성 및 커밋

```bash
# 섹션과 첫 글 생성
mkdir -p content/study
cat > content/study/hello-eru.md <<'EOF'
---
title: "첫 번째 공부 기록"
date: 2026-11-28
author: "Eru"
category: "공부기록"
tags: ["Hugo", "블로그"]
---

본문 내용을 작성합니다.
EOF

git add .
git commit -m "feat: add first study post"
```

### 5. Git 수정 이력 자동 동기화 연결 (1회 설정)

글을 커밋할 때마다 `data/revisions.json`이 자동 갱신되도록 `post-commit` 훅을 연결합니다.

```bash
cat > .git/hooks/post-commit <<'EOF'
#!/usr/bin/env sh
python3 themes/Eru/scripts/sync_git_revisions.py >/dev/null 2>&1 || true
EOF
chmod +x .git/hooks/post-commit

# 이미 커밋한 글이 있다면 최초 1회 실행
python3 themes/Eru/scripts/sync_git_revisions.py
```

*(상위 폴더의 `../Eru`를 쓰는 경우 경로를 `../Eru/scripts/sync_git_revisions.py`로 지정하세요.)*

### 6. 로컬 서버 실행 및 확인

```bash
hugo server
```

브라우저에서 `http://localhost:1313`에 접속합니다:
- **메인 화면(`/`)**: 정중앙에 8엽 꽃 트레이드마크 심볼이 표시됩니다.
- **메뉴(`Thoughts`, `Study`, `Projects`, `CV & Certs`)**: 상단 태그 필터로 관련 글을 바로 걸러 볼 수 있습니다.
- **수정 이력 비교**: 글을 2회 이상 커밋한 뒤 글 상단 `수정 이력 N건 ▾` 또는 하단 타임라인 항목을 클릭하면 **좌우/통합 Diff 비교 화면**이 열립니다.

### 7. 배포용 정적 사이트 빌드

```bash
hugo --minify
```

`public/` 폴더에 배포용 정적 파일이 생성됩니다. 배포 빌드에서는 과거 본문 데이터와 비교 모달이 자동으로 제외되고 **읽기 전용 리비전 히스토리**만 노출됩니다.

---

## 주요 기능

- **미니멀 메인 화면**: 8엽 꽃 트레이드마크 심볼(`logo-flower.svg` / `logo-mark.svg`) 중심의 정중앙 랜딩 화면
- **섹션별 실시간 태그 필터**: 메뉴(`Thoughts`, `Study`, `Projects`, `CV & Certs`) 진입 시 해당 섹션의 태그로 즉시 필터링
- **전용 섹션 레이아웃**: `Projects` 카드 그리드(`Active` / `Archived`, GitHub·Live 링크) 및 `CV & Certs` 타임라인·자격증·`PDF 저장` 지원
- **조건부 `KO | EN` 즉시 전환**: 국문/영문 번역본이 모두 있는 글에서만 버튼이 노출되며, 새로고침 없이 본문만 즉시 전환
- **작성자/독자 분리형 수정 이력 & 비교(Compare)**:
  - **로컬(`hugo server`)**: 상단 팝오버 또는 하단 타임라인 항목을 클릭하면 Git 커밋 간 본문 차이를 좌우/통합 보기로 비교
  - **배포(`hugo`)**: 일반 독자에게는 날짜·커밋 해시·요약이 담긴 읽기 전용 리비전 목록만 노출되고, 과거 본문과 비교 UI는 빌드에서 자동 제외

---

## 콘텐츠 구조 및 작성 가이드

```text
content/
├── thoughts/
│   ├── _index.md
│   └── 2026-retrospective.md
├── study/
│   ├── _index.md
│   ├── blog-typography-guide.md      # 국문
│   └── blog-typography-guide.en.md   # 영문 (있을 때만 KO|EN 버튼 노출)
├── projects/
│   ├── _index.md
│   └── eru-log.md
└── cv/
    ├── _index.md
    └── curriculum-vitae.md
```

- **다국어 글**: 같은 파일 이름에 `.en.md`를 추가하면 게시글 상단에 `KO | EN` 토글이 자동으로 나타납니다. 번역본이 없으면 버튼이 표시되지 않습니다.
- **Projects 글**: `status` (`Active` / `Archived`), `github`, `live`, `demo` 필드를 추가하면 프로젝트 카드 상단에 상태 배지와 링크가 표시됩니다.
- **CV & Certs (`content/cv/_index.md`)**: `experience`·`certifications` 배열을 넣으면 전용 타임라인·자격증 카드로 렌더링되며, 일반 마크다운 글(`.md`)을 넣어도 목록으로 표시됩니다.
- *(Git 대신 수동 이력을 적고 싶다면 Front Matter에 `history:` 배열(`date`, `version`, `summary`)을 fallback으로 사용할 수 있습니다.)*
