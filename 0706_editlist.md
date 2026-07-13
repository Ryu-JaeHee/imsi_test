# 2026-07-06 변경 사항 정리

담당: C (reading_group 모듈)

---

## 1. 모임홈 — 도서 커버 매핑

**목적**: 모임 개설 시 선택한 책의 표지를 모임홈 헤더에 표시

### 백엔드

| 파일 | 변경 내용 |
|------|-----------|
| `backend/app/modules/reading_group/schemas/group.py` | `GroupResponse`에 `book_cover_url: Optional[str] = None` 추가 |
| `backend/app/modules/reading_group/services/group_service.py` | `Book` 모델 import, `get_book_cover_url(db, book_id)` 헬퍼 추가 |
| `backend/app/modules/reading_group/routers/groups.py` | list / create / get / update 4개 엔드포인트에서 `r.book_cover_url` 주입 |

### 프론트엔드

| 파일 | 변경 내용 |
|------|-----------|
| `frontend/src/types/reading-group/index.ts` | `ReadingGroup` 인터페이스에 `book_cover_url: string \| null` 추가 |
| `frontend/src/screens/reading-group/GroupHomeScreen.tsx` | `Image` import, 빈 `<View>` → `book_cover_url` 조건부 `<Image>` / `<View>` 렌더링 |

---

## 2. 모임 참가 — 서재 자동 추가 + 팝업

**목적**: 모임 참가 시 해당 모임의 도서를 내 서재에 자동 추가하고 알림 팝업 표시

### 백엔드

| 파일 | 변경 내용 |
|------|-----------|
| `backend/app/modules/reading_group/schemas/group.py` | `JoinGroupResponse(MemberResponse)` 추가 — `book_added: bool`, `book_title: Optional[str]` |
| `backend/app/modules/reading_group/services/invite_service.py` | `UserLibrary`, `LibraryStatus`, `Book` import; `join_by_code`에서 서재 중복 체크 후 자동 추가, 반환 타입 `tuple[GroupMember, bool, Optional[str]]` 변경 |
| `backend/app/modules/reading_group/routers/invites.py` | 응답 모델 `MemberResponse` → `JoinGroupResponse`, 튜플 언패킹 후 필드 주입 |

### 프론트엔드

| 파일 | 변경 내용 |
|------|-----------|
| `frontend/src/types/reading-group/index.ts` | `JoinGroupResponse extends GroupMember` 인터페이스 추가 (`book_added`, `book_title`) |
| `frontend/src/api/reading-group/index.ts` | `joinGroup` 반환 타입 `GroupMember` → `JoinGroupResponse` |
| `frontend/src/screens/reading-group/JoinGroupScreen.tsx` | 참가 성공 시 `bookAdded: result.book_added` 파라미터를 `GroupHome`으로 전달 |
| `frontend/src/screens/reading-group/GroupHomeScreen.tsx` | `bookAdded` 파라미터 수신, `useEffect`에서 1회 Alert("내 서재에 모임 도서가 추가되었습니다.") 표시 |

---

## 3. 모임 개설 — 최대 인원 UI 개선

**목적**: 고정 칩(4·6·8·10·12) → 가로 스크롤(2~20) + 직접 입력 TextInput으로 교체

### 백엔드

| 파일 | 변경 내용 |
|------|-----------|
| `backend/app/modules/reading_group/schemas/group.py` | `GroupCreate.max_member` 및 `GroupUpdate.max_member` 상한 `le=50` → `le=20` |

### 프론트엔드

| 파일 | 변경 내용 |
|------|-----------|
| `frontend/src/screens/reading-group/CreateGroupScreen.tsx` | `MAX_MEMBERS` 상수 제거, `MIN_MEMBER=2` / `MAX_MEMBER=20` / `MEMBER_OPTIONS` 추가; 칩 → 가로 `FlatList` + `TextInput` 교체; `selectMember`, `onMemberTextChange`, `onMemberTextBlur` 핸들러 추가 |

---

## 4. 모임 설정 — 최대 인원 동일 적용

**목적**: `GroupSettingsScreen` OWNER 뷰에도 동일한 스크롤+입력 UI 추가, 저장 시 `max_member` 반영

### 프론트엔드

| 파일 | 변경 내용 |
|------|-----------|
| `frontend/src/screens/reading-group/GroupSettingsScreen.tsx` | `FlatList`, `useRef` import; `MIN_MEMBER` / `MAX_MEMBER` / `MEMBER_OPTIONS` 상수 추가; `maxMember`, `maxMemberText` 상태를 `group.max_member` 초깃값으로 초기화; 스크롤+입력 UI 섹션 추가; `handleSave`에 `max_member: maxMember` 포함 |

---

## 5. 진도 공유 — 도서 커버 표시 및 진도율 정확도 수정

**목적**: 진도 공유 화면에 모임 도서 커버 표시, 하드코딩된 247p 제거 후 실제 `page_count` 기반 진도율 계산

### 백엔드

| 파일 | 변경 내용 |
|------|-----------|
| `backend/app/modules/reading_group/schemas/group.py` | `GroupResponse`에 `book_page_count: Optional[int] = None` 추가 |
| `backend/app/modules/reading_group/services/group_service.py` | `get_book_cover_url` → `get_book_meta` 로 통합 — 단일 쿼리로 `(cover_url, page_count)` 반환 |
| `backend/app/modules/reading_group/routers/groups.py` | 4개 엔드포인트 모두 `r.book_cover_url, r.book_page_count = get_book_meta(...)` 로 교체 |

### 프론트엔드

| 파일 | 변경 내용 |
|------|-----------|
| `frontend/src/types/reading-group/index.ts` | `ReadingGroup`에 `book_page_count: number \| null` 추가 |
| `frontend/src/screens/reading-group/ProgressShareScreen.tsx` | `Image`, `useGroupStore` import; `bookCoverUrl`, `totalPages` 참조; 도서 커버 헤더 UI 추가; 하드코딩 `247` → `totalPages` 치환; 페이지 입력 아래 `/ N 페이지` 힌트 표시 |

---

---

## 수정예정사항

### 1. schemas/group.py — JoinGroupResponse 선언 순서 오류
- **문제**: `JoinGroupResponse(MemberResponse)` 가 `MemberResponse` 클래스 선언보다 위에 위치해 `NameError` 발생
- **수정**: `MemberResponse` 클래스를 `JoinGroupResponse` 앞으로 이동

### 2. ProgressShareScreen.tsx — 초기 진도율 NaN% 표기
- **문제**: 페이지 입력 전 `parseInt('', 10)` 이 `NaN` 을 반환하고, `NaN != null` 이 `true` 라 조건을 통과해 진도율이 `NaN%` 로 표시됨
- **수정**: `pageValue != null` 조건에 `Number.isFinite(pageValue)` 추가 → 빈 입력 시 `0%` 표시

---

## 변경 파일 목록 (전체)

```
backend/app/modules/reading_group/
  schemas/group.py
  services/group_service.py
  services/invite_service.py
  routers/groups.py
  routers/invites.py

frontend/src/
  types/reading-group/index.ts
  api/reading-group/index.ts
  screens/reading-group/GroupHomeScreen.tsx
  screens/reading-group/GroupSettingsScreen.tsx
  screens/reading-group/CreateGroupScreen.tsx
  screens/reading-group/JoinGroupScreen.tsx
  screens/reading-group/ProgressShareScreen.tsx
```
