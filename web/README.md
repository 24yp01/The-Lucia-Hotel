# The Lucia Hotel · Web

React + Vite + styled-components(.jsx). 백엔드 없이 프런트엔드만으로 동작한다.

```sh
npm ci
npm run dev
npm run build
```

Vercel Root Directory: `web`

## 구조
- `src/sections/` 화면 단위 (Reception, ArchScene …)
- `src/components/` 공용 요소 (HandCursor)
- `src/hooks/` `src/lib/` `src/styles/`
- `public/images/` 피그마에서 내보낸 에셋

## 첫 화면 (Reception)
- 좌표는 피그마 프레임 `733:166`(1920×1080) 기준이며 `useCoverScale`이 화면에 꽉 차게 맞춘다.
- 손 커서: `hand.webp` 높이를 화면 높이와 같게 하고 손끝을 마우스 좌표에 맞춘다.
- 벨 클릭: 손이 눌림 → 벨소리 → 화면 흔들림 · 빛 번짐 · 파동 링 · 십자가 반짝임 → 레이스 베일 전환.
- 터치 기기에는 손 커서가 없고 벨을 탭하면 된다.

## 두 번째 장면 (ArchScene)
- 입장 타임라인(1단위 = 0.25초, `ArchScene.jsx`의 `UNIT`): 아치 001→005, 커튼 영상 003→007. 이후 영상은 모두 스크롤로 재생된다 (커튼 0~40%, 조각상 35~100%, 길이는 `SCROLL_VH`).
- 커튼 영상은 흰 배경을 투명으로 바꾼 `video/curtain.webm`(VP9 알파), 조각상은 `video/statue.mp4`. 스크롤 탐색이 부드럽도록 키프레임을 촘촘히 넣어 인코딩했다.
- 로고 워터마크(`components/Watermark.jsx`)는 온보딩 내내 상단 중앙에 고정, 기능 없음.

## 스크롤 시퀀스 (ArchScene)

| 구간 | 내용 |
| --- | --- |
| 0–20% | 커튼 영상 재생(열림) |
| 17–45% | 조각상 영상 |
| 45–55% | 커튼 영상 역재생(다시 닫힘) |
| 55–68% | 아치·커튼이 함께 위로 올라가며 시작 화면 노출 |
| 70–98% | 포즈 변화 영상(`pose.webm`) + 로고 확대 → 끝 화면 |
| 98%~ | 마지막 프레임은 영상이 아닌 고화질 이미지(`statue-kneel.webp`) |

로고(`wordmark.svg`, `sword.svg`)는 피그마 원본 벡터입니다.

## 컬렉션 (Collection)

시작 화면 메뉴의 "컬렉션"으로 들어가는 미술관 장면. 유화 벽에 레이스 액자 한 점이 걸려 있고, 릴스가 자동 재생(반복)된다. 소리는 메뉴 클릭으로 들어오면 함께 재생되고, 막히면 무음으로 시작해 첫 클릭에 켜진다(우하단 버튼으로 토글).

- 배경(`collection-bg.webp`)에는 조명을 굽지 않고, 핀 조명은 코드(Dim/Dark/Glow 레이어)로 얹는다. 마우스를 아주 살짝 따라간다.
- 영상(`reel.mp4`)은 배경 속 캔버스 자리(`CANVAS` 좌표, 1920×1080 기준)에 맞춰 올린다. 로딩 중에는 캔버스 색이 그대로 보여 썸네일이 필요 없다.
- 16:9가 아닌 화면은 통째로 맞추고, 남는 가장자리는 같은 벽을 흐리게 깔아 잇는다.
