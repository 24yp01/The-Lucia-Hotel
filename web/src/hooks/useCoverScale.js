import { useEffect } from 'react'

/**
 * 1920×1080 디자인 캔버스를 화면에 꽉 차게(cover) 맞추는 배율을 --s 변수로 넣어준다.
 * 캔버스 안의 좌표는 피그마 프레임 좌표와 동일하게 쓸 수 있다.
 */
export default function useCoverScale(ref, width = 1920, height = 1080) {
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const apply = () => {
      const scale = Math.max(node.clientWidth / width, node.clientHeight / height)
      node.style.setProperty('--s', scale.toFixed(5))
    }
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref, width, height])
}
