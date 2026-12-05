import React from 'react'
import { ORNAMENT_OPTIONS, type OrnamentType } from '../types/christmas'

interface OrnamentIconProps {
  type: OrnamentType
  className?: string
}

export const OrnamentIcon: React.FC<OrnamentIconProps> = ({
  type,
  className = 'w-12 h-12',
}) => {
  const meta =
    ORNAMENT_OPTIONS.find((item) => item.type === type) ?? ORNAMENT_OPTIONS[0]

  return (
    <img
      src={meta.imageSrc}
      alt={meta.label}
      draggable={false}
      decoding="async"
      className={`${className} object-contain select-none`}
    />
  )
}
