import type { SVGProps } from 'react';
const paths={
  diagonal:'M6 18 18 6M6 6h12v12', right:'M3 12h17m-6-6 6 6-6 6', down:'M12 3v17m-6-6 6 6 6-6', left:'M21 12H4m6-6-6 6 6 6',
  rotate:'M4 10a8 8 0 1 1 2 7m-2-7V4m0 6h6', move:'M2 12h20m-16-4-4 4 4 4m12-8 4 4-4 4',
  close:'m5 5 14 14m0-14L5 19', menu:'M3 8h18M3 16h18', phone:'M8 3H4l-1 2c1 9 7 15 16 16l2-1v-4l-5-2-2 2c-3-1-5-3-6-6l2-2z',
  check:'m4 12 5 5L20 6', calendar:'M5 5h14a2 2 0 0 1 2 2v12H3V7a2 2 0 0 1 2-2zm2-2v4m10-4v4M3 10h18',
  layers:'m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5m-18 4 9 5 9-5', pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0zM12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5', plus:'M12 5v14M5 12h14', upload:'M4 16v4h16v-4M12 16V4M7 9l5-5 5 5'
} as const;
export function Icon({name,...props}:SVGProps<SVGSVGElement>&{name:keyof typeof paths}){
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]}/></svg>;
}
