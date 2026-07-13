# 키보드 입력창 가림 방지 세팅 가이드

## 배경

Android(특히 MIUI)에서 `KeyboardProvider`(`react-native-keyboard-controller`)가 런타임에
`windowSoftInputMode`를 `adjustNothing`으로 오버라이드한다.
OS가 창을 직접 움직이지 않으므로 일반 `View`나 React Native 내장 `KeyboardAvoidingView`로는
키보드가 입력창을 가리는 문제가 해결되지 않는다.

---

## 필수 전제

### App.tsx — KeyboardProvider 래핑 (공용 파일)

```tsx
import { KeyboardProvider } from 'react-native-keyboard-controller';

<SafeAreaProvider>
  <KeyboardProvider>
    <AuthProvider>
      <Navigation />
    </AuthProvider>
  </KeyboardProvider>
</SafeAreaProvider>
```

---

## 입력창이 있는 화면 세팅

### import

```tsx
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'; // react-native 아님 주의
```

### JSX 구조

```tsx
const insets = useSafeAreaInsets();

<View style={styles.screen}>
  <NavBar ... />
  <KeyboardAvoidingView
    style={styles.container}
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    keyboardVerticalOffset={Platform.OS === 'ios' ? insets.bottom : 0}
  >
    <FlatList style={{ flex: 1 }} ... />
    <View style={[styles.inputArea, { paddingBottom: 12 + insets.bottom }]}>
      {/* 입력창 내용 */}
    </View>
  </KeyboardAvoidingView>
</View>
```

### 핵심 규칙

| 항목 | 값 | 이유 |
|---|---|---|
| import 경로 | `react-native-keyboard-controller` | 라이브러리 KAV가 WindowInsetsAnimationCompat 기반으로 정확한 키보드 높이를 수신 |
| Android behavior | `"height"` | adjustNothing 환경에서 KAV가 자체 높이를 줄여 입력창을 키보드 위로 올림 |
| iOS behavior | `"padding"` | iOS 표준 방식 |
| keyboardVerticalOffset | Android: `0` / iOS: `insets.bottom` | Android는 NavBar가 KAV 밖에 있으므로 추가 오프셋 불필요 |
| inputArea paddingBottom | `12 + insets.bottom` | 키보드 닫힘 시 하단 safeArea(네비게이션 바) 확보 |
| NavBar 위치 | KAV **밖** (위) | KAV 안에 넣으면 높이 계산이 달라져 오프셋 추가 필요 |
| FlatList | KAV **안**, `flex: 1` | 키보드 열릴 때 FlatList가 축소되어 입력창이 드러남 |

---

## 시도했으나 실패한 방법

### Plain View + adjustResize
- MIUI에서 `KeyboardProvider`가 adjustNothing으로 오버라이드 → OS가 창을 움직이지 않아 키보드가 입력창을 가림

### KeyboardStickyView
- 렌더링 위치 문제로 입력창이 화면에서 사라지는 현상 발생
- `react-native-keyboard-controller` v1.18.5 기준

### React Native 내장 KeyboardAvoidingView
- WindowInsetsAnimationCompat을 사용하지 않아 MIUI에서 불안정

### behavior="padding" (Android)
- adjustNothing + padding → 이중 보정 없이 동작하나 AVD에서 빈칸 발생 가능
- `"height"` 사용 권장

---

## 검증 환경

- 기기: Redmi Note 7+ (MIUI)
- Expo SDK 54 / react-native-keyboard-controller 1.18.5
- Android `softwareKeyboardLayoutMode: "resize"` (app.json) — KeyboardProvider가 런타임 오버라이드
