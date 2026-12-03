# The Lucia Hotel · Web

React + Vite + styled-components(.jsx). 백엔드 없이 프런트엔드만으로 동작한다.

```sh
npm ci
npm run dev
npm run build
```

Vercel Root Directory: `web`

## 구조
- `src/sections/` 화면 단위 (Reception, Lobby …)
- `src/components/` 공용 요소 (HandCursor)
- `src/hooks/` `src/lib/` `src/styles/`
- `public/images/` 피그마에서 내보낸 에셋

## 첫 화면 (Reception)
- 좌표는 피그마 프레임 `733:166`(1920×1080) 기준이며 `useCoverScale`이 화면에 꽉 차게 맞춘다.
- 손 커서: `hand.webp` 높이를 화면 높이와 같게 하고 손끝을 마우스 좌표에 맞춘다.
- 벨 클릭: 손이 눌림 → 벨소리 → 화면 흔들림 · 빛 번짐 · 파동 링 · 십자가 반짝임 → 레이스 베일 전환.
- 터치 기기에는 손 커서가 없고 벨을 탭하면 된다.
