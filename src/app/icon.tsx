import { ImageResponse } from 'next/og'

export const size = {
  width: 512,
  height: 512,
}
export const contentType = 'image/png'

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          background: '#202630',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '96px',
          border: '16px solid #E87524',
        }}
      >
        <div
          style={{
            fontSize: 180,
            fontWeight: 900,
            color: '#E87524',
            lineHeight: 1,
          }}
        >
          ID
        </div>
        <div
          style={{
            fontSize: 48,
            fontWeight: 700,
            color: '#FFFFFF',
            letterSpacing: '4px',
            marginTop: '12px',
          }}
        >
          IDEMAR
        </div>
      </div>
    ),
    { ...size }
  )
}
