import Link from 'next/link';
import ForumFeed from '@/components/forum/ForumFeed';
export default function ForumSearchPage() { return <div className="community-page community-narrow"><header><h1>Cari diskusi</h1><p>Temukan penjelasan, pertanyaan, dan contoh kode dari ruang diskusi.</p></header><Link className="community-link" href="/forum">Kembali ke forum</Link><ForumFeed /></div>; }
