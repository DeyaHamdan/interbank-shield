import { useId } from 'react'

// The two viewports select the supplied light and dark marks from the identity sheet.
export function BrandMark({
  light = false,
  ...props
}: React.SVGProps<SVGSVGElement> & { light?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <svg
      viewBox={light ? '144 262 718 300' : '1095 313 355 145'}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {
        <defs>
          <filter id={id} colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values={
                light
                  ? '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1.38 0 0 0 1.25'
                  : '0 0 0 0 0.98  0 0 0 0 0.97  0 0 0 0 0.93  1.15 0 0 0 -0.09'
              }
            />
          </filter>
        </defs>
      }
      <image
        href="./interbank-identity.jpeg"
        x="0"
        y="0"
        width="1536"
        height="1024"
        filter={'url(#' + id + ')'}
      />
    </svg>
  )
}
export function BrandLockup({ light = false }: { light?: boolean }) {
  return (
    <span className={'brand-lockup ' + (light ? 'on-paper' : '')}>
      <BrandMark light={light} />
      <span dir="ltr">
        <strong>InterBank Shield</strong>
        <small lang="ar" dir="rtl">
          الدرع المشترك بين البنوك
        </small>
      </span>
    </span>
  )
}
