/** 설명하는 캐릭터 파미. 헤드램프를 쓴 아기 두더지로, 이 앱을 위해 새로 그렸다. 눈은 가끔 깜빡인다(globals.css) */
export function Pami({ size, className = "" }: { size: number; className?: string }) {
  return (
    <svg viewBox="8 6 80 87" width={size} height={(size * 87) / 80} aria-hidden className={`shrink-0 ${className}`}>
      <path d="M14 92V56C14 34 28 21 48 21s34 13 34 35v36z" fill="#6f5a68" />
      <path d="M28 92V72c0-13 8-21 20-21s20 8 20 21v20z" fill="#f3dccb" />
      <ellipse cx="25" cy="60" rx="5.5" ry="3.6" fill="#ee9a9a" opacity=".75" />
      <ellipse cx="71" cy="60" rx="5.5" ry="3.6" fill="#ee9a9a" opacity=".75" />
      <g className="pami-eyes">
        <ellipse cx="34" cy="49" rx="4" ry="5" fill="#231b22" />
        <ellipse cx="62" cy="49" rx="4" ry="5" fill="#231b22" />
        <circle cx="35.4" cy="47" r="1.5" fill="#fff" />
        <circle cx="63.4" cy="47" r="1.5" fill="#fff" />
      </g>
      <ellipse cx="48" cy="57" rx="6.5" ry="4.8" fill="#f08a86" />
      <ellipse cx="46" cy="55.4" rx="2" ry="1.2" fill="#fff" opacity=".7" />
      <path d="M42 65q6 6 12 0" fill="none" stroke="#231b22" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M17 38C18 19 31 9 48 9s30 10 31 29z" fill="#ffc53d" />
      <path d="M43 9.4Q48 8 53 9.4V38H43z" fill="#f0a91b" />
      <rect x="11" y="34" width="74" height="7.5" rx="3.75" fill="#f0a91b" />
      <circle cx="48" cy="25" r="9" fill="#4a3d47" />
      <circle cx="48" cy="25" r="6" fill="#fff6cf" />
      <g fill="#f3b8a6" stroke="#6f5a68" strokeWidth="2">
        <path d="M12 92c-3-9 1-16 8-16s11 7 9 16z" />
        <path d="M84 92c3-9-1-16-8-16s-11 7-9 16z" />
      </g>
    </svg>
  );
}
