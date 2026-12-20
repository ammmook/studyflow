import { Body, Button, Container, Head, Heading, Html, Link, Preview, Section, Text } from '@react-email/components';

export type ReminderItem = { title: string; course: string; due: string; overdue: boolean; url: string };

const font = '"IBM Plex Sans Thai", "Noto Sans Thai", "Leelawadee UI", sans-serif';

export function ReminderEmail({ name, items, siteUrl }: { name: string; items: ReminderItem[]; siteUrl: string }) {
  const heading = `คุณมีงานที่ต้องดู ${items.length} งาน`;
  return (
    <Html lang="th">
      <Head />
      <Preview>{items.map((i) => i.title).join(', ')}</Preview>
      <Body style={{ background: '#ffffff', fontFamily: font, color: '#14181f' }}>
        <Container style={{ maxWidth: 520, padding: '24px 16px' }}>
          <Text style={{ fontWeight: 600, color: '#0d7a63', margin: 0 }}>StudyFlow</Text>
          <Heading style={{ fontSize: 22, lineHeight: '30px', margin: '16px 0 4px' }}>{heading}</Heading>
          <Text style={{ margin: '0 0 16px', color: '#566070' }}>สวัสดี {name || 'คุณ'} นี่คืองานที่ใกล้ครบกำหนดหรือเลยกำหนดแล้ว</Text>
          {items.map((i) => (
            <Section key={i.url} style={{ border: '1px solid #e3e6ea', borderRadius: 10, padding: '12px 16px', marginBottom: 8 }}>
              <Link href={i.url} style={{ color: '#14181f', fontSize: 16, fontWeight: 600 }}>{i.title}</Link>
              <Text style={{ margin: '4px 0 0', fontSize: 14, color: i.overdue ? '#c03a21' : '#975700' }}>
                {i.overdue ? 'เลยกำหนด' : 'กำหนดส่ง'} {i.due}
              </Text>
              {i.course && <Text style={{ margin: 0, fontSize: 14, color: '#566070' }}>{i.course}</Text>}
            </Section>
          ))}
          <Button href={`${siteUrl}/tasks`} style={{ background: '#0d7a63', color: '#ffffff', padding: '12px 20px', borderRadius: 10, marginTop: 12 }}>
            ดูงานทั้งหมด
          </Button>
          <Text style={{ fontSize: 13, color: '#6b7482', marginTop: 24 }}>
            ไม่อยากรับอีเมลนี้แล้ว? <Link href={`${siteUrl}/settings#reminders`} style={{ color: '#0d7a63' }}>ปรับการแจ้งเตือน</Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
