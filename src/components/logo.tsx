import Link from 'next/link';

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="sf-logo">
      {/* รูปเดียวกับ src/app/icon.svg */}
      <svg className="sf-logo-mark" viewBox="0 0 64 64" aria-hidden>
        <rect width="64" height="64" rx="18" fill="var(--brand)"/>
        <rect x="13" y="17" width="38" height="34" rx="8" fill="#fff"/>
        <path d="M13 27v-2a8 8 0 0 1 8-8h22a8 8 0 0 1 8 8v2z" fill="var(--accent)"/>
        <path d="M23 12v8M41 12v8" stroke="#fff" strokeWidth={5} strokeLinecap="round"/>
        <path d="M24 39l6 5.5 11-11" fill="none" stroke="var(--brand)" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      StudyFlow
    </Link>
  );
}
