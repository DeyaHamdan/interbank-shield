import { BrandMark } from './Brand'
type Point3 = [number, number, number]
const project = ([x, y, z]: Point3) => [(x - y) * 0.89, (x + y) * 0.42 - z]
function Surface({ vertices, fill }: { vertices: Point3[]; fill: string }) {
  return <polygon points={vertices.map((p) => project(p).join(',')).join(' ')} fill={fill} />
}
type Stone = readonly [string, string, string]
const marble: Stone = ['#f2eee0', '#d8d4c4', '#a3b2ad']
const limestone: Stone = ['#fff8e7', '#e2ddc9', '#a9b9b3']
const steel: Stone = ['#9cb8b8', '#587879', '#3c595d']
const platform: Stone = ['#456b70', '#304e55', '#25414b']
const accent: Stone = ['#53c9ae', '#299a88', '#277a74']
function Box({
  x,
  y,
  z,
  w,
  d,
  h,
  colors = marble,
}: {
  x: number
  y: number
  z: number
  w: number
  d: number
  h: number
  colors?: Stone
}) {
  const X = x + w,
    Y = y + d,
    Z = z + h
  return (
    <g>
      <Surface
        vertices={[
          [x, Y, z],
          [X, Y, z],
          [X, Y, Z],
          [x, Y, Z],
        ]}
        fill={colors[1]}
      />
      <Surface
        vertices={[
          [X, y, z],
          [X, Y, z],
          [X, Y, Z],
          [X, y, Z],
        ]}
        fill={colors[2]}
      />
      <Surface
        vertices={[
          [x, y, Z],
          [X, y, Z],
          [X, Y, Z],
          [x, Y, Z],
        ]}
        fill={colors[0]}
      />
    </g>
  )
}
function Plinth({ active }: { active: boolean }) {
  return (
    <>
      <ellipse cx="5" cy="19" rx="79" ry="19" fill="#081a24" opacity=".4" />
      <Box x={-48} y={-40} z={-6} w={96} d={80} h={6} colors={platform} />
      <Box x={-46} y={-38} z={0} w={92} d={76} h={2} colors={active ? accent : steel} />
      <Box x={-44} y={-36} z={2} w={88} d={72} h={3} colors={platform} />
    </>
  )
}
function Facade({
  x,
  y,
  w,
  d,
  z,
  floors,
  bays,
}: {
  x: number
  y: number
  w: number
  d: number
  z: number
  floors: number
  bays: number
}) {
  const windows = []
  for (let row = 0; row < floors; row++) {
    const bottom = z + row * 14,
      top = bottom + 8
    for (let col = 0; col < bays; col++) {
      const left = x + 4 + (col * (w - 6)) / bays,
        right = left + (w - 6) / bays - 3
      windows.push(
        <Surface
          key={'front' + row + '-' + col}
          vertices={[
            [left, y + d, bottom],
            [right, y + d, bottom],
            [right, y + d, top],
            [left, y + d, top],
          ]}
          fill={row % 2 ? '#70968f' : '#628780'}
        />,
      )
    }
    for (let col = 0; col < 3; col++) {
      const left = y + 4 + (col * (d - 6)) / 3,
        right = left + (d - 6) / 3 - 3
      windows.push(
        <Surface
          key={'side' + row + '-' + col}
          vertices={[
            [x + w, left, bottom],
            [x + w, right, bottom],
            [x + w, right, top],
            [x + w, left, top],
          ]}
          fill="#426767"
        />,
      )
    }
  }
  return <>{windows}</>
}
function Branch({ variant }: { variant: number }) {
  if (variant === 1)
    return (
      <>
        <Box x={-38} y={-27} z={5} w={76} d={57} h={4} />
        <Box x={-36} y={-25} z={9} w={72} d={53} h={3} colors={limestone} />
        <Box x={-31} y={-22} z={12} w={62} d={39} h={39} />
        <Surface
          vertices={[
            [-8, 17, 12],
            [8, 17, 12],
            [8, 17, 40],
            [-8, 17, 40],
          ]}
          fill="#315c5b"
        />
        {[-28, -10, 9, 26].map((x) => (
          <g key={x}>
            <Box x={x - 3} y={20} z={12} w={8} d={7} h={3} />
            <Box x={x - 2} y={21} z={15} w={6} d={5} h={33} colors={limestone} />
            <Box x={x - 3} y={20} z={48} w={8} d={7} h={3} />
          </g>
        ))}
        <Box x={-36} y={-25} z={51} w={72} d={55} h={4} colors={limestone} />
        <Surface
          vertices={[
            [-38, 31, 55],
            [38, 31, 55],
            [0, 31, 74],
          ]}
          fill="#e3dfcd"
        />
        <Surface
          vertices={[
            [0, 31, 74],
            [38, 31, 55],
            [38, -27, 55],
            [0, -27, 74],
          ]}
          fill="#5b9185"
        />
        <Surface
          vertices={[
            [-38, 31, 55],
            [0, 31, 74],
            [0, -27, 74],
            [-38, -27, 55],
          ]}
          fill="#9db8a6"
        />
        <Surface
          vertices={[
            [-28, 31, 57],
            [28, 31, 57],
            [0, 31, 70],
          ]}
          fill="#b1b6a7"
        />
        <Surface
          vertices={[
            [-21, 31, 58],
            [21, 31, 58],
            [0, 31, 67],
          ]}
          fill="#ddd9c7"
        />
      </>
    )
  const tall = variant === 0 ? 3 : 2,
    top = 12 + tall * 14
  return (
    <>
      <Box x={-33} y={-25} z={5} w={66} d={50} h={4} />
      <Box x={-30} y={-22} z={9} w={60} d={44} h={top - 9} />
      <Facade x={-30} y={-22} w={60} d={44} z={12} floors={tall} bays={5} />
      <Box x={-32} y={-24} z={top} w={64} d={48} h={3} colors={limestone} />
      <Box
        x={-24}
        y={-17}
        z={top + 3}
        w={48}
        d={34}
        h={variant === 0 ? 5 : 15}
        colors={variant === 0 ? steel : marble}
      />
      {variant === 2 && <Facade x={-24} y={-17} w={48} d={34} z={top + 6} floors={1} bays={4} />}
      <Box
        x={-25}
        y={-18}
        z={top + (variant === 0 ? 8 : 18)}
        w={50}
        d={36}
        h={2}
        colors={variant === 0 ? accent : steel}
      />
    </>
  )
}
export function BankModel({ variant = 0, active = true }: { variant?: number; active?: boolean }) {
  return (
    <g>
      <Plinth active={active} />
      <Branch variant={variant} />
    </g>
  )
}
export function GatewayModel() {
  return (
    <g>
      <Plinth active />
      <Box x={-34} y={-29} z={5} w={68} d={58} h={7} colors={steel} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Box x={-30} y={-25} z={14 + i * 13} w={60} d={50} h={10} colors={accent} />
          <Box x={-25} y={-20} z={24 + i * 13} w={50} d={40} h={3} colors={platform} />
          {[0, 1, 2].map((n) => (
            <circle
              key={n}
              cx={-32 + n * 5.2}
              cy={-17 - i * 13 + n * 2.45}
              r="1.25"
              fill="#d3ffe5"
            />
          ))}
        </g>
      ))}
      <BrandMark
        x={-17}
        y={-58}
        width={34}
        height={16}
        transform="matrix(.94 .43 -.94 .43 -48 -36)"
      />
    </g>
  )
}
export function EvidenceModel() {
  return (
    <g>
      <Plinth active />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Box
            x={-28 + i * 3}
            y={-23 - i * 2}
            z={8 + i * 8}
            w={53}
            d={43}
            h={4}
            colors={limestone}
          />
          {[0, 1, 2].map((n) => (
            <Box
              key={n}
              x={-20 + i * 3}
              y={-16 - i * 2 + n * 6}
              z={12 + i * 8}
              w={n === 2 ? 20 : 34}
              d={1.7}
              h={0.5}
              colors={steel}
            />
          ))}
        </g>
      ))}
    </g>
  )
}
export function PolicyModel({ open = false }: { open?: boolean }) {
  const amber: Stone = ['#f6d89a', '#daa45a', '#946e40']
  return (
    <g>
      <Plinth active />
      <Box x={-27} y={-4} z={5} w={10} d={12} h={30} colors={steel} />
      <Box x={22} y={-4} z={5} w={7} d={10} h={13} colors={steel} />
      <g transform={open ? 'rotate(-62 -19 -42)' : undefined}>
        <Box x={-25} y={-3} z={31} w={57} d={6} h={5} colors={amber} />
        {[0, 1, 2, 3].map((n) => (
          <Box key={n} x={-20 + n * 12} y={-3} z={36} w={5} d={6} h={0.6} colors={limestone} />
        ))}
      </g>
    </g>
  )
}
