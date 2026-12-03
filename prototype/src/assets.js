// 아직 준비되지 않은 에셋은 null 그대로 두면 화면에 "빈칸"으로 표시됩니다.
// 파일을 public/ 폴더에 넣고 경로만 적어 주면 바로 교체됩니다. 예: '/veiled-key.webp'
export const assets = {
  // 성당을 걷는 스크롤 영상. 스크롤에 맞춰 재생되며, 모든 프레임을 키프레임으로 인코딩하면 부드럽습니다.
  // ffmpeg -i walk.mp4 -an -vcodec libx264 -g 1 -crf 22 -vf scale=1600:-2 public/walk.mp4
  walk: null,

  veiledKey: null,
  amenities: [
    { src: null, name: '어메니티 01' },
    { src: null, name: '어메니티 02' },
    { src: null, name: '어메니티 03' },
    { src: null, name: '어메니티 04' },
  ],
  icons: Array.from({ length: 8 }, () => null),

  // 세계관 영상 3편 (mp4 권장)
  films: [
    { src: null, title: '세계관 영상 01' },
    { src: null, title: '세계관 영상 02' },
    { src: null, title: '세계관 영상 03' },
  ],

  // 다크모드(Vigil)에서 촛불로 비춰 보는 유화풍 그림
  paintings: [null, null, null],
}
