import { useEffect } from 'react'

/**
 * 1920×1080 디자인 캔버스를 화면 안에 통째로(contain) 맞추는 배율을 --f 변수로 넣어준다.
 * 16:9가 아닌 화면(노트북 브라우저 창 등)에서도 메뉴·로고·조각상이 잘리지 않는다.
 */
export default function useFitScale(ref, width = 1920, height = 1080) {
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const apply = () => {
      const scale = Math.min(node.clientWidth / width, node.clientHeight / height)
      node.style.setProperty('--f', scale.toFixed(5))
    }
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref, width, height])
}
