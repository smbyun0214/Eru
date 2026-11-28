# Eru — Hugo Editorial Blog Theme

차분한 오프화이트(`#FAF9F6`)와 딥 네이비(`#0B2543`), `Gowun Batang` + `Noto Sans KR` 하이브리드 타이포그래피를 기반으로 한 개인 아카이브·블로그용 Hugo 테마입니다.

---

## 주요 기능

- **미니멀 메인 화면**: 8엽 꽃 트레이드마크 심볼 중심의 정중앙 랜딩 화면
- **섹션별 실시간 태그 필터**: 메뉴(`Thoughts`, `Study`, `Projects`, `CV & Certs`) 진입 시 해당 섹션의 태그로 즉시 필터링
- **조건부 `KO | EN` 즉시 전환**: 국문/영문 번역본이 모두 있는 글에서만 버튼이 노출되며, 새로고침 없이 본문만 즉시 전환
- **작성자/독자 분리형 수정 이력 & 비교(Compare)**:
  - **로컬(`hugo server`)**: 수정 이력 팝오버 또는 타임라인 항목을 클릭하면 Git 커밋 간 본문 차이를 좌우/통합 보기로 비교
  - **배포(`hugo`)**: 일반 독자에게는 날짜·커밋 해시·요약이 담긴 읽기 전용 리비전 목록만 노출되고, 과거 본문과 비교 UI는 빌드에서 자동 제외

---

## 1. 테마 적용 방법

콘텐츠 저장소(예: `Eru-test`)의 `hugo.toml`에 테마를 지정합니다.

```toml
baseURL = 'https://example.org/'
title = 'Eru.log'
themesDir = '..'   # Eru와 같은 상위 폴더에 둘 경우 (themes/Eru에 넣었다면 생략)
theme = 'Eru'

defaultContentLanguage = 'ko'
defaultContentLanguageInSubdir = false
enableGitInfo = true

[languages]
  [languages.ko]
    label = 'KO'
    locale = 'ko-KR'
    title = 'Eru.log'
    weight = 1
    [languages.ko.menus]
      [[languages.ko.menus.main]]
        name = 'Thoughts'
        pageRef = '/thoughts'
        weight = 10
      [[languages.ko.menus.main]]
        name = 'Study'
        pageRef = '/study'
        weight = 20
      [[languages.ko.menus.main]]
        name = 'Projects'
        pageRef = '/projects'
        weight = 30
      [[languages.ko.menus.main]]
        name = 'CV & Certs'
        pageRef = '/cv'
        weight = 40

  [languages.en]
    label = 'EN'
    locale = 'en-US'
    title = 'Eru.log'
    weight = 2
    [languages.en.menus]
      [[languages.en.menus.main]]
        name = 'Thoughts'
        pageRef = '/thoughts'
        weight = 10
      [[languages.en.menus.main]]
        name = 'Study'
        pageRef = '/study'
        weight = 20
      [[languages.en.menus.main]]
        name = 'Projects'
        pageRef = '/projects'
        weight = 30
      [[languages.en.menus.main]]
        name = 'CV & Certs'
        pageRef = '/cv'
        weight = 40
```

---

## 2. 콘텐츠 구조 및 글 작성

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

### Front Matter 예시

```yaml
---
title: "2026년 최신 블로그 가독성을 높이는 폰트 세팅 가이드"
date: 2026-11-26
author: "Eru"
category: "공부기록 · 디자인"
tags: ["타이포그래피", "디자인"]
cover:
  image: "/images/cover.png"
  caption: "이미지 설명"
---
```

- **다국어 글**: 같은 파일 이름에 `.en.md`를 추가하면 게시글 상단에 `KO | EN` 토글이 자동으로 나타납니다. 번역본이 없으면 버튼이 표시되지 않습니다.

---

## 3. Git 기반 수정 이력 & 로컬 비교 설정

콘텐츠 저장소에서 `git commit`할 때마다 자동으로 `data/revisions.json`이 갱신되도록 `post-commit` 훅을 1회 연결합니다.

```bash
# 콘텐츠 저장소 루트에서 실행
cat > .git/hooks/post-commit <<'EOF'
#!/usr/bin/env sh
python3 ../Eru/scripts/sync_git_revisions.py >/dev/null 2>&1 || true
EOF
chmod +x .git/hooks/post-commit
```

*(이미 커밋된 글의 이력을 지금 바로 뽑으려면 콘텐츠 저장소에서 `python3 ../Eru/scripts/sync_git_revisions.py`를 한 번 실행하세요.)*

### 동작 차이

| 환경 | 명령 | 동작 |
| :--- | :--- | :--- |
| **로컬 작성/검토** | `hugo server` | 수정 이력 항목 클릭 시 **좌우/통합 본문 비교(Compare)** 모달 실행 |
| **배포 빌드** | `hugo --minify` | **읽기 전용 리비전 히스토리**만 표시 (과거 본문 및 비교 UI 제외) |

*(Git 대신 Front Matter에 직접 이력을 적고 싶다면 `history:` 배열에 `date`, `version`, `summary`를 작성해 fallback으로 사용할 수 있습니다.)*
