import Link from 'next/link';

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="sf-logo">
      {/* รูปเดียวกับ src/app/icon.png */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="sf-logo-mark" src="/logo.png" alt="" width={28} height={28} />
      StudyFlow
    </Link>
  );
}
