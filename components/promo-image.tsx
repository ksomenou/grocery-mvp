"use client"

import Image from "next/image"
import { useState } from "react"

type PromoImageProps = {
  fallback: string
  priority?: boolean
  sizes: string
  src: string
}

export function PromoImage(props: PromoImageProps) {
  return <PromoImageSource key={props.src} {...props} />
}

function PromoImageSource({ fallback, priority, sizes, src }: PromoImageProps) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return <span aria-hidden="true" className="promo-image-fallback">{fallback}</span>
  }

  return <Image alt="" fill onError={() => setFailed(true)} priority={priority} sizes={sizes} src={src} />
}
