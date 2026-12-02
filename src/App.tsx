import { useEffect } from 'react';
import { NIKO_PHOTOS, photoNumber } from './data/photos';
import { useRoute } from './hooks/useRoute';
import { Header } from './ui/Header';
import { CursorTip } from './ui/CursorTip';
import { Search } from './ui/Search';
import { OrderBar } from './components/OrderBar';
import { HallPage } from './pages/HallPage';
import { IndexPage } from './pages/IndexPage';
import { PrintPage } from './pages/PrintPage';
import { InfoPage } from './pages/InfoPage';
import { NotFound } from './pages/NotFound';

export default function App() {
  const route = useRoute();
  const { path } = route;

  const printMatch = path.match(/^\/print\/(\d{1,3})$/);
  const print = printMatch ? NIKO_PHOTOS.find(p => photoNumber(p.file) === printMatch[1].padStart(2, '0')) : undefined;

  const page =
    path === '/' ? 'hall'
    : path === '/gallery' ? 'index'
    : path === '/info' ? 'info'
    : print ? 'print'
    : 'missing';

  useEffect(() => {
    const titles: Record<string, string> = {
      hall: 'Niko — Photographer',
      index: 'Index — Niko',
      info: 'Info — Niko',
      missing: 'Nothing hangs here — Niko',
    };
    if (titles[page]) document.title = titles[page];
  }, [page]);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <CursorTip />
      <Header path={path} solid={page !== 'hall'} />
      <main id="main" className={`room room--${page}`}>
        {page === 'hall' && <HallPage />}
        {page === 'index' && <IndexPage search={route.search} />}
        {page === 'print' && print && <PrintPage photo={print} key={print.file} />}
        {page === 'info' && <InfoPage />}
        {page === 'missing' && <NotFound />}
      </main>
      <Search />
      <OrderBar />
    </>
  );
}
