---
title: "Hugo 정적 사이트에서 Git 커밋 기반 수정 이력 자동 생성하기"
date: 2026-11-22
author: "Eru"
summary: "로컬 빌드 시 git log를 파싱해 리비전 데이터와 문단 단위 diff를 정적 JSON으로 내장하는 구조입니다."
tags: ["Hugo"]
---

로컬 빌드 시 `git log`를 파싱해 리비전 데이터와 문단 단위 diff를 정적 JSON으로 내장하는 구조입니다.

## 빌드 파이프라인 구성

`scripts/sync_git_revisions.py`가 각 마크다운 파일의 커밋 히스토리를 읽어 `data/revisions.json`으로 내보내고, Hugo 템플릿이 이를 읽어 상단 수정 이력 팝오버에 렌더링합니다.
