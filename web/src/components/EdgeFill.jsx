import React from 'react'
import styled from 'styled-components'

/**
 * 16:9가 아닌 화면에서 무대 바깥에 남는 가장자리를 채운다.
 * 그림 가장자리 한 줄을 늘려서 깔기 때문에 액자·열쇠판이 두 번 보이지 않는다.
 * 부모에 --f(무대 배율, useFitScale)가 있어야 한다.
 */
const Edge = styled.div`position: absolute; pointer-events: none; background-repeat: no-repeat; background-image: url(${p => p.$src});`

export default function EdgeFill({ src, strip = 0.05 }) {
  const wide = `${100 / strip}% 100%`
  const tall = `100% ${100 / strip}%`
  const half = size => `calc(50% + ${size}px * var(--f, 1))`
  return <>
    <Edge $src={src} style={{ left: 0, top: 0, bottom: 0, right: half(960), backgroundPosition: 'left center', backgroundSize: wide }} />
    <Edge $src={src} style={{ right: 0, top: 0, bottom: 0, left: half(960), backgroundPosition: 'right center', backgroundSize: wide }} />
    <Edge $src={src} style={{ top: 0, left: 0, right: 0, bottom: half(540), backgroundPosition: 'center top', backgroundSize: tall }} />
    <Edge $src={src} style={{ bottom: 0, left: 0, right: 0, top: half(540), backgroundPosition: 'center bottom', backgroundSize: tall }} />
  </>
}
