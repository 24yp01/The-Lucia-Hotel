# The Lucia Hotel · Prototype

React(JSX) + styled-components + Vite로 만든 프런트엔드 전용 인터랙티브 웹사이트입니다.

```sh
npm ci
npm run dev
npm run build
```

Vercel에서 이 폴더를 Root Directory로 지정하면 Vite 설정으로 빌드됩니다.

## 흐름

1. **Reception**: 블루 벨벳 위 은빛 벨(탑뷰). 레이스 장갑을 낀 손이 커서가 됩니다. 검지 끝이 클릭 지점이고, 팔은 늘 화면 왼쪽 아래 바깥에서 뻗어 들어옵니다. 벨을 누르면 손가락이 누르는 동작, 벨 소리, 빛 번짐이 이어지고, 벨의 돔 속으로 빨려 들어가며 빛으로 넘어갑니다.
2. **Sanctuary**: 하늘에서 레이스 베일이 내려와 천사 조각상에 씌워집니다. 베일이 내려앉는 순간 베일 없는 조각상에서 베일 쓴 조각상으로 바뀝니다. 벨 없이 스크롤해서 내려와도 재생되고, "베일 다시 내리기"로 다시 볼 수 있습니다.
3. **Concept** → **Walk**(스크롤 영상) → **The Blessed Lucia** → **Objects**(Veiled Key · 어메니티 · 아이콘) → **Films**(세계관 영상 3편) → **Vigil**
4. **Dark mode**(헤더의 Dark 버튼 또는 Vigil의 "소등하기"): 화면이 어두워지고 커서가 촛불이 되어 주변만 비춥니다.

## 빈칸 채우기

아직 없는 에셋은 점선 빈칸으로 표시됩니다. 파일을 `public/`에 넣고 `src/assets.js`에 경로만 적으면 바로 교체됩니다.

| 항목 | 키 | 비고 |
|---|---|---|
| 성당을 걷는 영상 | `walk` | 스크롤에 맞춰 재생. 모든 프레임을 키프레임으로 인코딩하면 부드럽습니다 (`ffmpeg -i walk.mp4 -an -g 1 -crf 22 public/walk.mp4`) |
| Veiled Key | `veiledKey` | |
| 어메니티 | `amenities` | |
| 아이콘 | `icons` | |
| 세계관 영상 3편 | `films` | mp4, 자동 재생(음소거·반복) |
| 유화풍 히든 스토리 | `paintings` | 다크모드에서 오일 페인팅 질감 필터가 적용됩니다 |

## 에셋 메모

- `arm.webp`: 받은 팔 컷아웃의 맨 아래(맨살 부분)를 팔 방향으로 늘여, 커서가 어디에 있든 팔 끝이 화면 밖으로 이어지도록 만든 버전입니다. 검지 끝 좌표는 `(610, 2)`입니다.
- `bell-desk.webp`의 벨 위치와 꼭지 좌표는 `src/Reception.jsx` 상단의 `BELL`, `PRESS`에 있습니다. 배경 이미지를 바꾸면 이 값만 맞추면 됩니다.
- `statue-unveiled.webp` / `statue-veiled.webp`: 베일이 씌워지는 위치는 `src/Unveil.jsx`의 `HEAD`입니다.
