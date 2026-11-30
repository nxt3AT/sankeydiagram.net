import {CSS3_NAMES_TO_HEX} from '@/lib/colors';
import {CopyButton} from '@/components/content/CopyButton';

const colors = Object.entries(CSS3_NAMES_TO_HEX);

export function ColorCount() {
  return colors.length;
}

function describeHex(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;
  let hue = 0;
  if (delta > 0) {
    if (max === r) hue = ((g - b) / delta + 6) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
  }
  const hslSaturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  const hsvSaturation = max === 0 ? 0 : delta / max;
  const round = Math.round;
  return [
    hex,
    `rgb(${round(r * 255)}, ${round(g * 255)}, ${round(b * 255)})`,
    `hsl(${round(hue * 60)}, ${round(hslSaturation * 100)}%, ${round(lightness * 100)}%)`,
    `hsv(${round(hue * 60)}, ${round(hsvSaturation * 100)}%, ${round(max * 100)}%)`,
  ];
}

export function ColorTable() {
  return (
    <div className='not-prose my-6 overflow-x-auto'>
      <table className='w-full border-collapse text-left text-sm'>
        <thead>
          <tr className='border-b'>
            <th scope='col' className='p-2 font-semibold whitespace-nowrap'>
              Swatch
            </th>
            <th scope='col' className='p-2 font-semibold whitespace-nowrap'>
              Color Name
            </th>
            <th scope='col' className='p-2 font-semibold whitespace-nowrap'>
              Color Code
            </th>
          </tr>
        </thead>
        <tbody>
          {colors.map(([name, hex]) => (
            <tr key={name} className='border-b align-top'>
              <td className='p-2'>
                <CopyButton
                  value={hex}
                  aria-label={`Copy ${hex}`}
                  className='block size-10 border border-foreground'
                  style={{backgroundColor: hex}}
                />
              </td>
              <td className='p-2'>
                <CopyButton value={name} className='font-medium'>
                  {name}
                </CopyButton>
              </td>
              <td className='p-2 font-mono text-xs whitespace-nowrap'>
                {describeHex(hex).map((code) => (
                  <div key={code}>
                    <CopyButton value={code}>{code}</CopyButton>
                  </div>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
